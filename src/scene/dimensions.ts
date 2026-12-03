import { layoutBounds, stemOffsetU, type KeyDef } from '../data/layouts/types'

// All 3D sizes are in millimetres. The root group scales the model down to scene units.
export const MM_TO_SCENE = 0.01

/** One key unit in mm. */
export const U = 19.05

export const CASE_RADIUS = 9

/** Cutout size for a switch in the plate (MX standard). */
export const SWITCH_CUTOUT = 14

// Vertical stack (bottom of each part, then its thickness), measured from the case floor's underside.
// The same for every layout.
export const STACK = {
  caseFloor: { y: 0, h: 3 },
  caseWalls: { y: 0, h: 18 },
  bottomFoam: { y: 3, h: 3.5 },
  pcb: { y: 6.5, h: 1.6 },
  plateFoam: { y: 8.1, h: 3.5 },
  plate: { y: 11.6, h: 1.5 },
  switchBottom: { y: 8.1, h: 5 },
  switchTop: { y: 13.1, h: 6.6 },
  stem: { y: 19.7, h: 3.6 },
  keycap: { y: 17.5, h: 9 },
  caseTop: { y: 18, h: 3 },
} as const

/**
 * Outer width of the 87-key tenkeyless case, mm. The camera views were tuned for this size,
 * so other sizes scale them relative to it.
 */
const REFERENCE_CASE_WIDTH = 379.6625

interface Size {
  width: number
  depth: number
}

/** Everything about a layout's physical size. Computed once per product. */
export interface Dimensions {
  /** The area covered by keys. */
  keyArea: Size
  plateSize: Size
  caseInner: Size
  caseOuter: Size
  /** Case width relative to the tenkeyless case: 1 = the size the camera was tuned for. */
  viewScale: number
  /** Where a key's switch sits on the X/Z plane, with the key area centred on the origin. */
  keyCenter: (key: KeyDef) => [x: number, z: number]
}

export function computeDimensions(layout: KeyDef[]): Dimensions {
  const bounds = layoutBounds(layout)
  const keyArea = { width: bounds.width * U, depth: bounds.depth * U }
  const plateSize = { width: keyArea.width + 6, depth: keyArea.depth + 6 }
  const caseInner = { width: plateSize.width + 2, depth: plateSize.depth + 2 }
  const caseOuter = { width: caseInner.width + 24, depth: caseInner.depth + 24 }

  return {
    keyArea,
    plateSize,
    caseInner,
    caseOuter,
    viewScale: caseOuter.width / REFERENCE_CASE_WIDTH,
    keyCenter: (k) => {
      const [dx, dy] = stemOffsetU(k)
      return [(k.x + k.w / 2 + dx) * U - keyArea.width / 2, (k.y + k.h / 2 + dy) * U - keyArea.depth / 2]
    },
  }
}
