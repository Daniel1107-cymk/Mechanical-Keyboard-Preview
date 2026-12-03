// Shared types for keyboard layouts.
// Positions and sizes are in key units (1u = 19.05 mm), measured from the top-left corner.
// `code` matches KeyboardEvent.code, so physical key presses map straight to 3D keys.

export type KeyRole = 'alpha' | 'mod' | 'accent'

/** Keys that aren't plain rectangles. */
export type KeyShape = 'iso-enter'

export interface KeyDef {
  code: string
  legend: string
  /** Top-left corner of the key's bounding box. */
  x: number
  y: number
  /** Size of the key's bounding box (an ISO Enter is 1.5 wide and 2 tall). */
  w: number
  h: number
  role: KeyRole
  /** Omitted for ordinary rectangular keys. */
  shape?: KeyShape
}

/** Overall size of the key area in key units. */
export const layoutBounds = (keys: KeyDef[]) => ({
  width: Math.max(...keys.map((k) => k.x + k.w)),
  depth: Math.max(...keys.map((k) => k.y + k.h)),
})

/**
 * The switch (and so the keycap's stem) sits at the middle of a key. For an ISO Enter that is the
 * middle of its 1.25-wide lower part, 0.125u right of the middle of its bounding box.
 */
export const stemOffsetU = (key: KeyDef): [x: number, y: number] => (key.shape === 'iso-enter' ? [0.125, 0] : [0, 0])
