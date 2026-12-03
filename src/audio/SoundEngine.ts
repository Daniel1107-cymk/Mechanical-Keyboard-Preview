import type { SwitchDef } from '../data/switches'
import { createPlaceholderPack } from './placeholderSounds'
import type { KeyPhase, SoundGroup, SoundManifest, SoundPack } from './types'

export interface SoundStatus {
  /** Browsers keep audio off until the first click or key press. */
  unlocked: boolean
  /** Where the current switch's sounds come from. */
  source: 'loading' | 'recorded' | 'placeholder'
}

const PITCH_JITTER = 0.04
const GAIN_JITTER = 0.1

// Used only to decode files before the real AudioContext exists (it can't start before a user gesture).
let decoder: OfflineAudioContext | null = null
const getDecoder = () => (decoder ??= new OfflineAudioContext(1, 1, 48000))

/** Where sound packs are found unless a store sets its own location. */
const DEFAULT_BASE_URL = `${import.meta.env.BASE_URL}sounds/`

/** Where a switch's recordings are: its own folder address if it has one, else <baseUrl>/<pack>/. */
export const soundFolderFor = (baseUrl: string, sw: Pick<SwitchDef, 'soundPack' | 'soundUrl'>) =>
  sw.soundUrl ?? `${baseUrl}${sw.soundPack}/`

/** Load recordings from a folder with a manifest.json. Returns null when there is no manifest. */
async function loadRecordedPack(base: string): Promise<SoundPack | null> {
  let manifest: SoundManifest
  try {
    const res = await fetch(`${base}manifest.json`)
    // The dev server answers missing files with index.html, so check the type too.
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) return null
    manifest = await res.json()
  } catch {
    return null
  }
  if (!manifest.normal?.down?.length) {
    console.warn(`[sound] ${base}manifest.json has no "normal.down" clips; using placeholder sounds.`)
    return null
  }

  const decode = async (files: string[] = []) =>
    Promise.all(
      files.map(async (file) => {
        const res = await fetch(base + file)
        if (!res.ok) throw new Error(`Missing sound file ${base + file}`)
        return getDecoder().decodeAudioData(await res.arrayBuffer())
      }),
    )

  try {
    const normal = { down: await decode(manifest.normal.down), up: await decode(manifest.normal.up) }
    const group = async (g: Exclude<SoundGroup, 'normal'>) =>
      manifest[g]?.down?.length ? { down: await decode(manifest[g]!.down), up: await decode(manifest[g]!.up) } : normal
    return { normal, stab: await group('stab'), space: await group('space') }
  } catch (err) {
    console.warn(`[sound] Could not load the sounds in ${base}, using placeholder sounds.`, err)
    return null
  }
}

/** Plays key sounds through the Web Audio API with small random variation. */
class SoundEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private pack: SoundPack | null = null
  private packRequest = 0
  private lastIndex = new Map<string, number>()
  private volume = 0.8
  private muted = false
  /** Pitch multiplier from the chosen part versions (a brass plate rings higher). */
  private pitch = 1

  private status: SoundStatus = { unlocked: false, source: 'loading' }
  private listeners = new Set<() => void>()

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  getStatus = () => this.status

  private setStatus(patch: Partial<SoundStatus>) {
    this.status = { ...this.status, ...patch }
    this.listeners.forEach((l) => l())
  }

  /** Create or resume the audio context. Call from a click or key handler. */
  unlock() {
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' })
      this.master = ctx.createGain()
      this.master.connect(ctx.destination)
      ctx.onstatechange = () => this.setStatus({ unlocked: ctx.state === 'running' })
      this.ctx = ctx
      this.applyGain()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  private baseUrl = DEFAULT_BASE_URL

  /** Where sound packs are loaded from (must end with a slash); undefined restores the default. */
  setBaseUrl(baseUrl: string | undefined) {
    this.baseUrl = baseUrl ?? DEFAULT_BASE_URL
  }

  async setSwitch(sw: SwitchDef) {
    const request = ++this.packRequest
    this.setStatus({ source: 'loading' })
    const recorded = await loadRecordedPack(soundFolderFor(this.baseUrl, sw))
    if (request !== this.packRequest) return // a newer switch was picked meanwhile
    this.pack = recorded ?? createPlaceholderPack(sw)
    this.lastIndex.clear()
    this.setStatus({ source: recorded ? 'recorded' : 'placeholder' })
  }

  setPitch(pitch: number) {
    this.pitch = pitch
  }

  setVolume(volume: number) {
    this.volume = volume
    this.applyGain()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.applyGain()
  }

  private applyGain() {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.01)
    }
  }

  /** @param pan -1 (left) to 1 (right) */
  play(group: SoundGroup, phase: KeyPhase, pan = 0) {
    const { ctx, master, pack } = this
    if (!ctx || !master || !pack || ctx.state === 'closed' || this.muted) return
    const clips = pack[group][phase]
    if (!clips.length) return

    // Pick a random variation, never the same one twice in a row.
    const key = `${group}:${phase}`
    const last = this.lastIndex.get(key) ?? -1
    let index = Math.floor(Math.random() * clips.length)
    if (clips.length > 1 && index === last) index = (index + 1) % clips.length
    this.lastIndex.set(key, index)

    const source = ctx.createBufferSource()
    source.buffer = clips[index]
    source.playbackRate.value = this.pitch * (1 + (Math.random() * 2 - 1) * PITCH_JITTER)

    const gain = ctx.createGain()
    gain.gain.value = 1 + (Math.random() * 2 - 1) * GAIN_JITTER

    const panner = ctx.createStereoPanner()
    panner.pan.value = pan

    source.connect(gain).connect(panner).connect(master)
    source.start()
  }
}

export const soundEngine = new SoundEngine()
