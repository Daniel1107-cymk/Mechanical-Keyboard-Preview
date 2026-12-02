// Stand-in sounds generated in code, used until real recordings are added under public/sounds/.
// They're rough approximations; recorded samples will sound much more realistic.

import type { SwitchDef } from '../data/switches'
import type { KeyPhase, SoundGroup, SoundPack } from './types'

const SAMPLE_RATE = 48000
const VARIATIONS = 4

interface Voice {
  /** Resonant "thock" of the keycap and case. */
  bodyFreq: number
  bodyDecay: number
  bodyLevel: number
  /** Noisy impact when the stem bottoms out (or returns to the top). */
  clackLevel: number
  /** 0–1: higher is brighter. */
  clackTone: number
  /** Sharp click from a click jacket (clicky) or tactile leaf. */
  clickLevel: number
  /** Second, quieter impact from stabilizer wires. */
  rattleLevel: number
  length: number
}

type Profile = Record<KeyPhase, Voice>

const BASE: Profile = {
  down: { bodyFreq: 320, bodyDecay: 0.018, bodyLevel: 0.5, clackLevel: 0.9, clackTone: 0.35, clickLevel: 0, rattleLevel: 0, length: 0.09 },
  up: { bodyFreq: 540, bodyDecay: 0.01, bodyLevel: 0.25, clackLevel: 0.4, clackTone: 0.5, clickLevel: 0, rattleLevel: 0, length: 0.06 },
}

const PROFILES: Record<string, (p: Profile) => Profile> = {
  red: (p) => p,
  brown: (p) => ({ ...p, down: { ...p.down, clickLevel: 0.12 } }),
  blue: (p) => ({
    down: { ...p.down, clickLevel: 0.9, clackTone: 0.45 },
    up: { ...p.up, clickLevel: 0.45 },
  }),
  cream: (p) => ({
    down: { ...p.down, bodyFreq: 210, bodyDecay: 0.026, bodyLevel: 0.75, clackLevel: 0.6, clackTone: 0.22 },
    up: { ...p.up, bodyFreq: 380, clackTone: 0.35 },
  }),
}

const GROUP_ADJUST: Record<SoundGroup, (v: Voice) => Voice> = {
  normal: (v) => v,
  stab: (v) => ({ ...v, bodyFreq: v.bodyFreq * 0.8, bodyDecay: v.bodyDecay * 1.25, rattleLevel: 0.22, length: v.length * 1.2 }),
  space: (v) => ({ ...v, bodyFreq: v.bodyFreq * 0.6, bodyDecay: v.bodyDecay * 1.6, bodyLevel: v.bodyLevel * 1.2, rattleLevel: 0.35, length: v.length * 1.5 }),
}

/** Small seeded random generator so placeholder sounds are the same on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Render one clip, normalised so its loudest sample equals `level`. */
function synthesize(v: Voice, seed: number, level: number): AudioBuffer {
  const rand = mulberry32(seed)
  const jitter = (amount: number) => 1 + (rand() * 2 - 1) * amount
  const bodyFreq = v.bodyFreq * jitter(0.08)
  const bodyLevel = v.bodyLevel * jitter(0.12)
  const clackLevel = v.clackLevel * jitter(0.12)
  const rattleDelay = 0.01 + rand() * 0.006

  const length = Math.round(v.length * SAMPLE_RATE)
  const buffer = new AudioBuffer({ length, sampleRate: SAMPLE_RATE, numberOfChannels: 1 })
  const data = buffer.getChannelData(0)

  let lowpass = 0
  let clickLowpass = 0
  let peak = 0
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE
    const noise = rand() * 2 - 1

    lowpass += v.clackTone * (noise - lowpass)
    clickLowpass += 0.5 * (noise - clickLowpass)
    const highpassed = noise - clickLowpass

    let s = lowpass * Math.exp(-t / 0.006) * clackLevel
    s += Math.sin(2 * Math.PI * bodyFreq * t) * Math.exp(-t / v.bodyDecay) * bodyLevel
    s += Math.sin(2 * Math.PI * bodyFreq * 2.3 * t) * Math.exp(-t / (v.bodyDecay * 0.5)) * bodyLevel * 0.3
    if (v.clickLevel > 0) s += highpassed * Math.exp(-t / 0.0015) * v.clickLevel
    if (v.rattleLevel > 0 && t > rattleDelay) {
      s += lowpass * Math.exp(-(t - rattleDelay) / 0.004) * v.rattleLevel
    }

    s *= Math.min(1, t / 0.0004) // soften the very first sample
    data[i] = s
    peak = Math.max(peak, Math.abs(s))
  }

  for (let i = 0; i < length; i++) data[i] = (data[i] / peak) * level
  return buffer
}

export function createPlaceholderPack(sw: SwitchDef): SoundPack {
  const profile = (PROFILES[sw.id] ?? PROFILES.red)(BASE)
  const groups: SoundGroup[] = ['normal', 'stab', 'space']
  const phases: KeyPhase[] = ['down', 'up']
  const pack = {} as SoundPack
  let seed = [...sw.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)

  for (const group of groups) {
    pack[group] = { down: [], up: [] }
    for (const phase of phases) {
      const voice = GROUP_ADJUST[group](profile[phase])
      const level = phase === 'up' ? 0.45 : 0.8
      for (let i = 0; i < VARIATIONS; i++) {
        pack[group][phase].push(synthesize(voice, seed++, level))
      }
    }
  }
  return pack
}
