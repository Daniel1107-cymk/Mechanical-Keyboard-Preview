import type { SwitchDef } from '../data/switches'

/** Where sound packs are found unless a store sets its own location. */
export const DEFAULT_SOUNDS_URL = `${import.meta.env.BASE_URL}sounds/`

/** Where a switch's recordings are: its own folder address if it has one, else <baseUrl>/<pack>/. */
export const soundFolderFor = (baseUrl: string, sw: Pick<SwitchDef, 'soundPack' | 'soundUrl'>) =>
  sw.soundUrl ?? `${baseUrl}${sw.soundPack}/`
