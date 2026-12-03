import type { KeyDef, KeyRole } from './types'

/** One item in a keyboard row: a key `[code, legend, width?, role?]`, or a gap in key units. */
export type RowItem = [code: string, legend: string, w?: number, role?: KeyRole] | { gap: number }

/** Lay a row of keys out left to right, starting at `startX`, at row position `y`. */
export const row = (y: number, startX: number, items: RowItem[]): KeyDef[] => {
  const keys: KeyDef[] = []
  let x = startX
  for (const item of items) {
    if (!Array.isArray(item)) {
      x += item.gap
      continue
    }
    const [code, legend, w = 1, role = 'alpha'] = item
    keys.push({ code, legend, x, y, w, h: 1, role })
    x += w
  }
  return keys
}

/** One key at an exact position and size, for keys that don't fit in a row (tall numpad keys). */
export const keyAt = (
  code: string,
  legend: string,
  x: number,
  y: number,
  w = 1,
  h = 1,
  role: KeyRole = 'alpha',
): KeyDef => ({ code, legend, x, y, w, h, role })

/** Letter keys from a string, e.g. `letters('QWERTY')`. */
export const letters = (s: string): RowItem[] => [...s].map((c) => [`Key${c}`, c])

/** Digit keys from a string, e.g. `digits('1234567890')`. */
export const digits = (s: string): RowItem[] => [...s].map((d) => [`Digit${d}`, d])
