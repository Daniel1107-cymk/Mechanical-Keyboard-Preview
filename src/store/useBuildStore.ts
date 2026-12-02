import { create } from 'zustand'
import { DEFAULT_CASE_COLOR } from '../data/caseColors'
import { readBuildFromUrl } from './buildUrl'

/** Above this explode amount, the keyboard counts as "apart": parts are clickable and labelled. */
export const EXPLODED_THRESHOLD = 0.25

export type PartId =
  | 'caseBottom'
  | 'bottomFoam'
  | 'pcb'
  | 'plateFoam'
  | 'plate'
  | 'switches'
  | 'keycaps'
  | 'caseTop'

interface BuildState {
  switchId: string
  caseColor: string
  keycapSetId: string
  /** 0 = assembled, 1 = fully exploded. */
  explode: number
  selectedPart: PartId | null
  hoveredPart: PartId | null
  pressedKeys: Set<string>
  muted: boolean
  volume: number
  /** The single-switch close-up is open. */
  cutawayOpen: boolean
  /** The keyboard has finished loading and has been drawn. */
  sceneReady: boolean

  setSwitch: (id: string) => void
  setCaseColor: (color: string) => void
  setKeycapSet: (id: string) => void
  setExplode: (value: number) => void
  selectPart: (part: PartId | null) => void
  hoverPart: (part: PartId | null) => void
  pressKey: (code: string) => void
  releaseKey: (code: string) => void
  releaseAllKeys: () => void
  setMuted: (muted: boolean) => void
  setVolume: (volume: number) => void
  setCutawayOpen: (open: boolean) => void
  setSceneReady: () => void
}

export const useBuildStore = create<BuildState>((set) => ({
  switchId: 'brown',
  caseColor: DEFAULT_CASE_COLOR,
  keycapSetId: 'classic',
  ...readBuildFromUrl(), // a shared link overrides the defaults
  explode: 0,
  selectedPart: null,
  hoveredPart: null,
  pressedKeys: new Set(),
  muted: false,
  volume: 0.8,
  cutawayOpen: false,
  sceneReady: false,

  setSwitch: (switchId) => set({ switchId }),
  setCaseColor: (caseColor) => set({ caseColor }),
  setKeycapSet: (keycapSetId) => set({ keycapSetId }),
  setExplode: (value) => {
    const explode = Math.min(1, Math.max(0, value))
    // Parts can only be picked while the keyboard is apart.
    set(explode > EXPLODED_THRESHOLD ? { explode } : { explode, selectedPart: null, hoveredPart: null })
  },
  selectPart: (selectedPart) => set({ selectedPart }),
  hoverPart: (hoveredPart) => set((s) => (s.hoveredPart === hoveredPart ? s : { hoveredPart })),
  pressKey: (code) =>
    set((s) => (s.pressedKeys.has(code) ? s : { pressedKeys: new Set(s.pressedKeys).add(code) })),
  releaseKey: (code) =>
    set((s) => {
      if (!s.pressedKeys.has(code)) return s
      const next = new Set(s.pressedKeys)
      next.delete(code)
      return { pressedKeys: next }
    }),
  releaseAllKeys: () => set((s) => (s.pressedKeys.size ? { pressedKeys: new Set() } : s)),
  setMuted: (muted) => set({ muted }),
  setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),
  // Opening the close-up lets go of any keys held on the main keyboard.
  setCutawayOpen: (cutawayOpen) => set(cutawayOpen ? { cutawayOpen, pressedKeys: new Set() } : { cutawayOpen }),
  setSceneReady: () => set({ sceneReady: true }),
}))
