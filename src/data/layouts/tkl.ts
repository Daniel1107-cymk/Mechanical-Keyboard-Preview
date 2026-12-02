// ANSI tenkeyless (87 keys) layout.
// Positions and sizes are in key units (1u = 19.05 mm), measured from the top-left corner.
// `code` matches KeyboardEvent.code, so physical key presses map straight to 3D keys.

export type KeyRole = 'alpha' | 'mod' | 'accent'

export interface KeyDef {
  code: string
  legend: string
  x: number
  y: number
  w: number
  h: number
  role: KeyRole
}

type RowItem = [code: string, legend: string, w?: number, role?: KeyRole] | { gap: number }

const row = (y: number, startX: number, items: RowItem[]): KeyDef[] => {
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

const letters = (s: string): RowItem[] => [...s].map((c) => [`Key${c}`, c])

export const TKL_LAYOUT: KeyDef[] = [
  // Function row
  ...row(0, 0, [
    ['Escape', 'Esc', 1, 'accent'],
    { gap: 1 },
    ['F1', 'F1', 1, 'mod'], ['F2', 'F2', 1, 'mod'], ['F3', 'F3', 1, 'mod'], ['F4', 'F4', 1, 'mod'],
    { gap: 0.5 },
    ['F5', 'F5', 1, 'mod'], ['F6', 'F6', 1, 'mod'], ['F7', 'F7', 1, 'mod'], ['F8', 'F8', 1, 'mod'],
    { gap: 0.5 },
    ['F9', 'F9', 1, 'mod'], ['F10', 'F10', 1, 'mod'], ['F11', 'F11', 1, 'mod'], ['F12', 'F12', 1, 'mod'],
    { gap: 0.25 },
    ['PrintScreen', 'PrtSc', 1, 'mod'], ['ScrollLock', 'ScrLk', 1, 'mod'], ['Pause', 'Pause', 1, 'mod'],
  ]),
  // Number row
  ...row(1.25, 0, [
    ['Backquote', '`'],
    ...[...'1234567890'].map((d): RowItem => [`Digit${d}`, d]),
    ['Minus', '-'], ['Equal', '='],
    ['Backspace', 'Backspace', 2, 'mod'],
    { gap: 0.25 },
    ['Insert', 'Ins', 1, 'mod'], ['Home', 'Home', 1, 'mod'], ['PageUp', 'PgUp', 1, 'mod'],
  ]),
  ...row(2.25, 0, [
    ['Tab', 'Tab', 1.5, 'mod'],
    ...letters('QWERTYUIOP'),
    ['BracketLeft', '['], ['BracketRight', ']'],
    ['Backslash', '\\', 1.5],
    { gap: 0.25 },
    ['Delete', 'Del', 1, 'mod'], ['End', 'End', 1, 'mod'], ['PageDown', 'PgDn', 1, 'mod'],
  ]),
  ...row(3.25, 0, [
    ['CapsLock', 'Caps', 1.75, 'mod'],
    ...letters('ASDFGHJKL'),
    ['Semicolon', ';'], ['Quote', "'"],
    ['Enter', 'Enter', 2.25, 'accent'],
  ]),
  ...row(4.25, 0, [
    ['ShiftLeft', 'Shift', 2.25, 'mod'],
    ...letters('ZXCVBNM'),
    ['Comma', ','], ['Period', '.'], ['Slash', '/'],
    ['ShiftRight', 'Shift', 2.75, 'mod'],
    { gap: 1.25 },
    ['ArrowUp', '↑', 1, 'mod'],
  ]),
  ...row(5.25, 0, [
    ['ControlLeft', 'Ctrl', 1.25, 'mod'], ['MetaLeft', 'Win', 1.25, 'mod'], ['AltLeft', 'Alt', 1.25, 'mod'],
    ['Space', '', 6.25],
    ['AltRight', 'Alt', 1.25, 'mod'], ['MetaRight', 'Win', 1.25, 'mod'], ['ContextMenu', 'Menu', 1.25, 'mod'],
    ['ControlRight', 'Ctrl', 1.25, 'mod'],
    { gap: 0.25 },
    ['ArrowLeft', '←', 1, 'mod'], ['ArrowDown', '↓', 1, 'mod'], ['ArrowRight', '→', 1, 'mod'],
  ]),
]

/** Overall size of the key area in key units. */
export const layoutBounds = (keys: KeyDef[]) => ({
  width: Math.max(...keys.map((k) => k.x + k.w)),
  depth: Math.max(...keys.map((k) => k.y + k.h)),
})
