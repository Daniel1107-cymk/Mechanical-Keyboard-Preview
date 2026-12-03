import { create } from 'zustand'
import { DEMO_STORE } from '../config/loadStore'
import type { BrandSettings, BuildChoice, ResolvedProduct, ResolvedStore } from '../config/schema'
import type { CustomPartId, PartSelection } from '../data/partChoices'
import { reconcileBuild, readSelectionFromUrl } from './buildUrl'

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
  // The store's settings and the keyboard being shown
  brand: BrandSettings
  soundsBaseUrl?: string
  products: ResolvedProduct[]
  product: ResolvedProduct

  // The build: always one of the choices the current product offers
  switchId: string
  caseColor: string
  keycapSetId: string
  /** The chosen version of each part the keyboard offers several versions of. */
  parts: PartSelection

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
  /** Changes when the 3D keyboard must be rebuilt from scratch (see refreshStore). */
  sceneVersion: number

  /** Replace the store's settings (and the build, from the page link). */
  loadStore: (store: ResolvedStore) => void
  /**
   * Swap in edited settings (from the editor's live preview), keeping the current keyboard and choices
   * wherever they still exist. The 3D keyboard is only rebuilt when its shape or finish changed.
   */
  refreshStore: (store: ResolvedStore, productId?: string) => void
  /** Show another of the store's keyboards, keeping the choices it also offers. */
  selectProduct: (id: string) => void
  setSwitch: (id: string) => void
  setCaseColor: (color: string) => void
  setKeycapSet: (id: string) => void
  setPartChoice: (part: CustomPartId, choiceId: string) => void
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

/** The build as a plain object, for links, buy addresses and messages to the host page. */
export const currentBuild = (s: Pick<BuildState, 'switchId' | 'keycapSetId' | 'caseColor' | 'parts'>): BuildChoice => ({
  switchId: s.switchId,
  keycapSetId: s.keycapSetId,
  caseColor: s.caseColor,
  parts: s.parts,
})

/** The parts of the state that come from a store's settings and the page link. */
function stateForStore(store: ResolvedStore) {
  const { product, build } = readSelectionFromUrl(store.products)
  return {
    brand: store.brand,
    soundsBaseUrl: store.sounds.baseUrl,
    products: store.products,
    product,
    ...build,
  }
}

export const useBuildStore = create<BuildState>((set) => ({
  ...stateForStore(DEMO_STORE), // starts as the demo; main.tsx loads another store when the link asks for one
  explode: 0,
  selectedPart: null,
  hoveredPart: null,
  pressedKeys: new Set(),
  muted: false,
  volume: 0.8,
  cutawayOpen: false,
  sceneReady: false,
  sceneVersion: 0,

  loadStore: (store) => set({ ...stateForStore(store), selectedPart: null, hoveredPart: null, pressedKeys: new Set() }),
  refreshStore: (store, productId) =>
    set((s) => {
      const product =
        store.products.find((p) => p.id === productId) ??
        store.products.find((p) => p.id === s.product.id) ??
        store.products[0]
      const old = s.product
      const rebuild =
        old.id !== product.id ||
        old.layoutId !== product.layoutId ||
        old.isoEnter !== product.isoEnter ||
        old.tiltDeg !== product.tiltDeg ||
        old.caseFinish.metalness !== product.caseFinish.metalness ||
        old.caseFinish.roughness !== product.caseFinish.roughness
      return {
        brand: store.brand,
        soundsBaseUrl: store.sounds.baseUrl,
        products: store.products,
        product,
        ...reconcileBuild(product, currentBuild(s)),
        selectedPart: null,
        hoveredPart: null,
        pressedKeys: new Set(),
        sceneVersion: rebuild ? s.sceneVersion + 1 : s.sceneVersion,
      }
    }),
  selectProduct: (id) =>
    set((s) => {
      const product = s.products.find((p) => p.id === id)
      if (!product || product === s.product) return s
      return {
        product,
        ...reconcileBuild(product, currentBuild(s)),
        selectedPart: null,
        hoveredPart: null,
        pressedKeys: new Set(),
        cutawayOpen: false,
      }
    }),
  setSwitch: (switchId) => set({ switchId }),
  setCaseColor: (caseColor) => set({ caseColor }),
  setKeycapSet: (keycapSetId) => set({ keycapSetId }),
  setPartChoice: (part, choiceId) =>
    set((s) => (s.product.partChoices[part]?.some((c) => c.id === choiceId) ? { parts: { ...s.parts, [part]: choiceId } } : s)),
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
