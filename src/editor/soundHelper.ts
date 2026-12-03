// Helpers for a store's own typing sounds: write the manifest.json from a set of audio files, and
// check a sound folder (does it have a manifest, and are all the files in it there?).
// Format of the manifest: see src/audio/types.ts and the README.

import type { SoundManifest } from '../audio/types'

type Group = 'normal' | 'space' | 'stab'
type Phase = 'down' | 'up'

const AUDIO = /\.(ogg|mp3|wav|m4a|webm|flac)$/i

/** The group and phase a file name says: `space_down_1.ogg`, `stab_up_2.wav`, `up_3.ogg`, `down_1.ogg`. */
export function classify(fileName: string): { group: Group; phase: Phase } {
  const name = fileName.toLowerCase().replace(AUDIO, '')
  const group: Group = /(^|[^a-z])space/.test(name) ? 'space' : /(^|[^a-z])stab/.test(name) ? 'stab' : 'normal'
  const phase: Phase = /(^|[^a-z])(up|release)([^a-z]|$)/.test(name) ? 'up' : 'down'
  return { group, phase }
}

const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })

export interface ManifestResult {
  manifest: SoundManifest | null
  /** Plain-language notes: what was found, and what is missing. */
  notes: string[]
}

/** Build a manifest from file names. It needs at least one normal key-down clip. */
export function buildManifest(fileNames: string[]): ManifestResult {
  const audio = fileNames.filter((f) => AUDIO.test(f))
  const skipped = fileNames.length - audio.length
  const lists: Record<Group, Record<Phase, string[]>> = {
    normal: { down: [], up: [] },
    space: { down: [], up: [] },
    stab: { down: [], up: [] },
  }
  for (const file of audio) {
    const { group, phase } = classify(file)
    lists[group][phase].push(file)
  }
  const notes: string[] = []
  if (skipped > 0) notes.push(`${skipped} file${skipped === 1 ? ' was' : 's were'} skipped because ${skipped === 1 ? 'it is' : 'they are'} not audio.`)
  if (lists.normal.down.length === 0) {
    notes.push('No normal key-down clips found. Name them like down_1.ogg, down_2.ogg.')
    return { manifest: null, notes }
  }

  const sorted = (group: Group) => ({ down: lists[group].down.sort(natural), up: lists[group].up.sort(natural) })
  const normal = sorted('normal')
  const manifest: SoundManifest = { normal }
  if (lists.space.down.length > 0) manifest.space = sorted('space')
  if (lists.stab.down.length > 0) manifest.stab = sorted('stab')
  notes.push(`Normal keys: ${normal.down.length} press and ${normal.up.length} release clips.`)
  notes.push(manifest.space ? `Space bar: ${manifest.space.down?.length ?? 0} press clips.` : 'No space bar clips, so it uses the normal ones.')
  notes.push(manifest.stab ? `Enter, Shift and Backspace: ${manifest.stab.down?.length ?? 0} press clips.` : 'No Enter/Shift clips, so they use the normal ones.')
  if (normal.up.length === 0) notes.push('No release clips, so letting go of a key is silent.')
  return { manifest, notes }
}

/** Every clip file a manifest lists. */
export function manifestFiles(manifest: SoundManifest): string[] {
  const files: string[] = []
  for (const group of ['normal', 'space', 'stab'] as const) {
    const g = manifest[group]
    if (g) files.push(...(g.down ?? []), ...(g.up ?? []))
  }
  return [...new Set(files)]
}

export interface FolderCheck {
  ok: boolean
  notes: string[]
}

/** Look in a sound folder: is there a manifest, and are all the files it names there? */
export async function checkFolder(folder: string): Promise<FolderCheck> {
  const base = folder.endsWith('/') ? folder : `${folder}/`
  let manifest: SoundManifest
  try {
    const res = await fetch(`${base}manifest.json`)
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) {
      return { ok: false, notes: [`No manifest.json found at ${base}. Put the clips and a manifest.json in that folder.`] }
    }
    manifest = await res.json()
  } catch (err) {
    const reason =
      err instanceof TypeError
        ? "It couldn't be reached. Check the address, and that the host allows other sites to read it."
        : "manifest.json isn't valid JSON."
    return { ok: false, notes: [`Couldn't read ${base}manifest.json. ${reason}`] }
  }
  if (!manifest.normal?.down?.length) {
    return { ok: false, notes: ['manifest.json has no "normal" "down" clips, which every pack needs.'] }
  }

  const files = manifestFiles(manifest)
  const missing: string[] = []
  let unreachable = false
  await Promise.all(
    files.map(async (file) => {
      try {
        const res = await fetch(base + file, { method: 'HEAD' })
        if (!res.ok) missing.push(file)
      } catch {
        unreachable = true
      }
    }),
  )
  if (unreachable) {
    return { ok: false, notes: [`Found the manifest (${files.length} clips) but couldn't check the clip files. The host may not allow other sites to read them.`] }
  }
  if (missing.length > 0) {
    return { ok: false, notes: [`The manifest names ${files.length} clips, but ${missing.length} are missing: ${missing.sort(natural).join(', ')}.`] }
  }
  return { ok: true, notes: [`All ${files.length} clips are there. These sounds will play instead of the placeholders.`] }
}
