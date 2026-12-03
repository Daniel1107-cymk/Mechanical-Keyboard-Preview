import { digits, keyAt, letters, row, type RowItem } from './builder'
import type { KeyDef } from './types'

/** Layout names a product can pick. */
export const LAYOUT_IDS = ['60', '65', '75', 'tkl', 'full'] as const
export type LayoutId = (typeof LAYOUT_IDS)[number]

export const LAYOUT_NAMES: Record<LayoutId, string> = {
  '60': '60%',
  '65': '65%',
  '75': '75%',
  tkl: 'Tenkeyless (87 keys)',
  full: 'Full size (104 keys)',
}

export const isLayoutId = (value: unknown): value is LayoutId =>
  typeof value === 'string' && (LAYOUT_IDS as readonly string[]).includes(value)

// ---- Pieces shared by every layout ------------------------------------------------------------

type Side = 'number' | 'tab' | 'caps' | 'shift' | 'bottom'

interface MainBlock {
  /** Row position of the number row. */
  startY: number
  /** ISO layouts have an L-shaped Enter, a shorter left Shift and an extra key beside it. */
  iso: boolean
  /** 60% and 65% boards put Esc where the ` key would be. */
  escapeInNumberRow: boolean
  rightShiftWidth: number
  /** The bottom row, from the left. */
  bottom: RowItem[]
  /** Extra items at the right end of each row (navigation keys, arrows). */
  right?: Partial<Record<Side, RowItem[]>>
}

/** Space bar row used by every layout: Ctrl, Win, Alt, space, Alt, Win, Menu, Ctrl. */
const FULL_BOTTOM_ROW: RowItem[] = [
  ['ControlLeft', 'Ctrl', 1.25, 'mod'], ['MetaLeft', 'Win', 1.25, 'mod'], ['AltLeft', 'Alt', 1.25, 'mod'],
  ['Space', '', 6.25],
  ['AltRight', 'Alt', 1.25, 'mod'], ['MetaRight', 'Win', 1.25, 'mod'], ['ContextMenu', 'Menu', 1.25, 'mod'],
  ['ControlRight', 'Ctrl', 1.25, 'mod'],
]

/** Compact bottom row of 65% and 75% boards: it stops short to make room for the arrow keys. */
const COMPACT_BOTTOM_ROW: RowItem[] = [
  ['ControlLeft', 'Ctrl', 1.25, 'mod'], ['MetaLeft', 'Win', 1.25, 'mod'], ['AltLeft', 'Alt', 1.25, 'mod'],
  ['Space', '', 6.25],
  ['AltRight', 'Alt', 1.25, 'mod'], ['ControlRight', 'Ctrl', 1.25, 'mod'],
  { gap: 0.5 },
]

const ARROWS: RowItem[] = [['ArrowLeft', '←', 1, 'mod'], ['ArrowDown', '↓', 1, 'mod'], ['ArrowRight', '→', 1, 'mod']]

/** The five rows every keyboard has: number, tab, caps, shift and space bar rows. */
function mainBlock(b: MainBlock): KeyDef[] {
  const y = (r: number) => b.startY + r
  const right = (side: Side): RowItem[] => b.right?.[side] ?? []

  const keys: KeyDef[] = [
    ...row(y(0), 0, [
      b.escapeInNumberRow ? ['Escape', 'Esc', 1, 'accent'] : ['Backquote', '`'],
      ...digits('1234567890'),
      ['Minus', '-'], ['Equal', '='],
      ['Backspace', 'Backspace', 2, 'mod'],
      ...right('number'),
    ]),
    ...row(y(1), 0, [
      ['Tab', 'Tab', 1.5, 'mod'],
      ...letters('QWERTYUIOP'),
      ['BracketLeft', '['], ['BracketRight', ']'],
      // ISO: this space is taken by the top of the Enter key.
      ...(b.iso ? [{ gap: 1.5 }] : ([['Backslash', '\\', 1.5]] as RowItem[])),
      ...right('tab'),
    ]),
    ...row(y(2), 0, [
      ['CapsLock', 'Caps', 1.75, 'mod'],
      ...letters('ASDFGHJKL'),
      ['Semicolon', ';'], ['Quote', "'"],
      // ISO: the extra # key, then room for the bottom of the Enter key.
      ...(b.iso
        ? ([['Backslash', '#'], { gap: 1.25 }] as RowItem[])
        : ([['Enter', 'Enter', 2.25, 'accent']] as RowItem[])),
      ...right('caps'),
    ]),
    ...row(y(3), 0, [
      ...(b.iso
        ? ([['ShiftLeft', 'Shift', 1.25, 'mod'], ['IntlBackslash', '\\']] as RowItem[])
        : ([['ShiftLeft', 'Shift', 2.25, 'mod']] as RowItem[])),
      ...letters('ZXCVBNM'),
      ['Comma', ','], ['Period', '.'], ['Slash', '/'],
      ['ShiftRight', 'Shift', b.rightShiftWidth, 'mod'],
      ...right('shift'),
    ]),
    ...row(y(4), 0, [...b.bottom, ...right('bottom')]),
  ]

  // The ISO Enter spans the tab and caps rows: 1.5 wide at the top, 1.25 wide below, right-aligned.
  if (b.iso) keys.push({ ...keyAt('Enter', 'Enter', 13.5, y(1), 1.5, 2, 'accent'), shape: 'iso-enter' })
  return keys
}

/** Esc, F1 to F12 and the three keys after them, in the tenkeyless arrangement (with gaps). */
const tenkeylessFunctionRow = (): KeyDef[] =>
  row(0, 0, [
    ['Escape', 'Esc', 1, 'accent'],
    { gap: 1 },
    ['F1', 'F1', 1, 'mod'], ['F2', 'F2', 1, 'mod'], ['F3', 'F3', 1, 'mod'], ['F4', 'F4', 1, 'mod'],
    { gap: 0.5 },
    ['F5', 'F5', 1, 'mod'], ['F6', 'F6', 1, 'mod'], ['F7', 'F7', 1, 'mod'], ['F8', 'F8', 1, 'mod'],
    { gap: 0.5 },
    ['F9', 'F9', 1, 'mod'], ['F10', 'F10', 1, 'mod'], ['F11', 'F11', 1, 'mod'], ['F12', 'F12', 1, 'mod'],
    { gap: 0.25 },
    ['PrintScreen', 'PrtSc', 1, 'mod'], ['ScrollLock', 'ScrLk', 1, 'mod'], ['Pause', 'Pause', 1, 'mod'],
  ])

// ---- The layouts ------------------------------------------------------------------------------

/** 61 keys: no function row, no navigation keys, no arrows. */
function build60(iso: boolean): KeyDef[] {
  return mainBlock({ startY: 0, iso, escapeInNumberRow: true, rightShiftWidth: 2.75, bottom: FULL_BOTTOM_ROW })
}

/** 67 keys: a 60% plus a column of navigation keys and arrows. */
function build65(iso: boolean): KeyDef[] {
  return mainBlock({
    startY: 0,
    iso,
    escapeInNumberRow: true,
    rightShiftWidth: 1.75,
    bottom: COMPACT_BOTTOM_ROW,
    right: {
      number: [['Delete', 'Del', 1, 'mod']],
      tab: [['PageUp', 'PgUp', 1, 'mod']],
      caps: [['PageDown', 'PgDn', 1, 'mod']],
      shift: [['ArrowUp', '↑', 1, 'mod'], ['End', 'End', 1, 'mod']],
      bottom: ARROWS,
    },
  })
}

/** 82 keys: a 65% with a full row of function keys. */
function build75(iso: boolean): KeyDef[] {
  return [
    ...row(0, 0, [
      ['Escape', 'Esc', 1, 'accent'],
      ...(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'].map(
        (f): RowItem => [f, f, 1, 'mod'],
      )),
      ['Insert', 'Ins', 1, 'mod'], ['Delete', 'Del', 1, 'mod'], ['Home', 'Home', 1, 'mod'],
    ]),
    ...mainBlock({
      startY: 1,
      iso,
      escapeInNumberRow: false,
      rightShiftWidth: 1.75,
      bottom: COMPACT_BOTTOM_ROW,
      right: {
        number: [['PageUp', 'PgUp', 1, 'mod']],
        tab: [['PageDown', 'PgDn', 1, 'mod']],
        caps: [['End', 'End', 1, 'mod']],
        shift: [['ArrowUp', '↑', 1, 'mod']],
        bottom: ARROWS,
      },
    }),
  ]
}

/** 87 keys: a full keyboard without the number pad. */
function buildTkl(iso: boolean): KeyDef[] {
  return [
    ...tenkeylessFunctionRow(),
    ...mainBlock({
      startY: 1.25,
      iso,
      escapeInNumberRow: false,
      rightShiftWidth: 2.75,
      bottom: FULL_BOTTOM_ROW,
      right: {
        number: [{ gap: 0.25 }, ['Insert', 'Ins', 1, 'mod'], ['Home', 'Home', 1, 'mod'], ['PageUp', 'PgUp', 1, 'mod']],
        tab: [{ gap: 0.25 }, ['Delete', 'Del', 1, 'mod'], ['End', 'End', 1, 'mod'], ['PageDown', 'PgDn', 1, 'mod']],
        shift: [{ gap: 1.25 }, ['ArrowUp', '↑', 1, 'mod']],
        bottom: [{ gap: 0.25 }, ...ARROWS],
      },
    }),
  ]
}

/** 104 keys: tenkeyless plus the number pad, which has two tall keys (+ and Enter) and a wide 0. */
function buildFull(iso: boolean): KeyDef[] {
  const x = 18.5 // after the navigation keys, with a gap
  const pad = (code: string, legend: string, col: number, r: number, w = 1, h = 1, role: KeyDef['role'] = 'alpha') =>
    keyAt(code, legend, x + col, 1.25 + r, w, h, role)
  return [
    ...buildTkl(iso),
    pad('NumLock', 'Num', 0, 0, 1, 1, 'mod'), pad('NumpadDivide', '/', 1, 0, 1, 1, 'mod'),
    pad('NumpadMultiply', '*', 2, 0, 1, 1, 'mod'), pad('NumpadSubtract', '-', 3, 0, 1, 1, 'mod'),
    pad('Numpad7', '7', 0, 1), pad('Numpad8', '8', 1, 1), pad('Numpad9', '9', 2, 1),
    pad('NumpadAdd', '+', 3, 1, 1, 2, 'mod'),
    pad('Numpad4', '4', 0, 2), pad('Numpad5', '5', 1, 2), pad('Numpad6', '6', 2, 2),
    pad('Numpad1', '1', 0, 3), pad('Numpad2', '2', 1, 3), pad('Numpad3', '3', 2, 3),
    pad('NumpadEnter', 'Enter', 3, 3, 1, 2, 'accent'),
    pad('Numpad0', '0', 0, 4, 2), pad('NumpadDecimal', '.', 2, 4),
  ]
}

const BUILDERS: Record<LayoutId, (iso: boolean) => KeyDef[]> = {
  '60': build60,
  '65': build65,
  '75': build75,
  tkl: buildTkl,
  full: buildFull,
}

const cache = new Map<string, KeyDef[]>()

/**
 * The keys of a layout, with an ISO or ANSI Enter. The same array is returned every time for the
 * same arguments, so it is safe to use as a dependency.
 */
export function getLayout(id: LayoutId, iso = false): KeyDef[] {
  const name = `${id}${iso ? '-iso' : ''}`
  let keys = cache.get(name)
  if (!keys) {
    keys = BUILDERS[id](iso)
    cache.set(name, keys)
  }
  return keys
}
