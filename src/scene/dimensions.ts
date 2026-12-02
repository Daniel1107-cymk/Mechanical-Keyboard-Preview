import { TKL_LAYOUT, layoutBounds, type KeyDef } from '../data/layouts/tkl'

// All 3D sizes are in millimetres. The root group scales the model down to scene units.
export const MM_TO_SCENE = 0.01

/** One key unit in mm. */
export const U = 19.05

export const LAYOUT = TKL_LAYOUT
const bounds = layoutBounds(LAYOUT)

/** Size of the area covered by keys. */
export const KEY_AREA = { width: bounds.width * U, depth: bounds.depth * U }

export const PLATE_SIZE = { width: KEY_AREA.width + 6, depth: KEY_AREA.depth + 6 }
export const CASE_INNER = { width: PLATE_SIZE.width + 2, depth: PLATE_SIZE.depth + 2 }
export const CASE_OUTER = { width: CASE_INNER.width + 24, depth: CASE_INNER.depth + 24 }
export const CASE_RADIUS = 9

/** Cutout size for a switch in the plate (MX standard). */
export const SWITCH_CUTOUT = 14

// Vertical stack (bottom of each part, then its thickness), measured from the case floor's underside.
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

/** Centre of a key on the X/Z plane, with the key area centred on the origin. */
export const keyCenter = (k: KeyDef): [x: number, z: number] => [
  (k.x + k.w / 2) * U - KEY_AREA.width / 2,
  (k.y + k.h / 2) * U - KEY_AREA.depth / 2,
]
