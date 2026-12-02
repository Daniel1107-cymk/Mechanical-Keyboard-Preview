/** Keys sound different depending on their size: plain keys, the spacebar, and other stabilized keys (2u+). */
export type SoundGroup = 'normal' | 'space' | 'stab'
export type KeyPhase = 'down' | 'up'

/** A switch's sound clips: several variations per group and phase. */
export type SoundPack = Record<SoundGroup, Record<KeyPhase, AudioBuffer[]>>

/**
 * Format of public/sounds/<pack>/manifest.json. Only `normal.down` is required:
 * missing groups fall back to `normal`, and a missing `up` list means releases are silent.
 */
export type SoundManifest = Partial<Record<SoundGroup, Partial<Record<KeyPhase, string[]>>>>
