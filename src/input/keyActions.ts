import { soundEngine } from '../audio/SoundEngine'
import type { SoundGroup } from '../audio/types'
import type { ResolvedProduct } from '../config/schema'
import { useBuildStore } from '../store/useBuildStore'

/** How far left/right the outermost keys are panned in stereo. */
const MAX_PAN = 0.4

interface KeySound {
  group: SoundGroup
  pan: number
}

/** Sound group and stereo position of every key, built once per product. */
const soundMaps = new WeakMap<ResolvedProduct, Map<string, KeySound>>()

function soundMap(product: ResolvedProduct): Map<string, KeySound> {
  let map = soundMaps.get(product)
  if (!map) {
    const { keyArea, keyCenter } = product.dims
    map = new Map(
      product.layout.map((k) => [
        k.code,
        {
          // Wide or tall keys sit on stabilizers and sound different from plain keys.
          group: k.code === 'Space' ? 'space' : k.w >= 2 || k.h >= 2 ? 'stab' : 'normal',
          pan: (keyCenter(k)[0] / (keyArea.width / 2)) * MAX_PAN,
        },
      ]),
    )
    soundMaps.set(product, map)
  }
  return map
}

/**
 * When your own keyboard has a key the 3D one doesn't, press the key in its place. Tried in order.
 * (Keys that have no stand-in, like F-keys on a 60%, simply do nothing.)
 */
const KEY_STAND_INS: Record<string, string[]> = {
  Backquote: ['Escape'], // 60% and 65% boards have Esc where the ` key is
  IntlBackslash: ['Backslash'], // the extra key beside left Shift on ISO boards, when the 3D board is ANSI
  // Boards without a number pad: the pad keys type the same characters as these.
  Numpad0: ['Digit0'], Numpad1: ['Digit1'], Numpad2: ['Digit2'], Numpad3: ['Digit3'], Numpad4: ['Digit4'],
  Numpad5: ['Digit5'], Numpad6: ['Digit6'], Numpad7: ['Digit7'], Numpad8: ['Digit8'], Numpad9: ['Digit9'],
  NumpadEnter: ['Enter'],
  NumpadDecimal: ['Period'],
  NumpadDivide: ['Slash'],
  NumpadSubtract: ['Minus'],
  NumpadAdd: ['Equal'],
}

/** The key code on the current 3D keyboard that `code` presses: itself, a stand-in, or null. */
function resolveCode(code: string): string | null {
  const map = soundMap(useBuildStore.getState().product)
  if (map.has(code)) return code
  return (KEY_STAND_INS[code] ?? []).find((alt) => map.has(alt)) ?? null
}

/** Whether the current 3D keyboard has a key that this key code presses. */
export const isLayoutKey = (code: string) => resolveCode(code) !== null

/** Press a key: moves it down and plays its sound. Ignores keys that are already down. */
export function pressKey(code: string) {
  const key = resolveCode(code)
  const state = useBuildStore.getState()
  if (key === null || state.pressedKeys.has(key)) return
  const info = soundMap(state.product).get(key)!
  soundEngine.unlock() // presses always come from a user gesture, so audio is allowed to start here
  state.pressKey(key)
  soundEngine.play(info.group, 'down', info.pan)
}

export function releaseKey(code: string) {
  const key = resolveCode(code)
  const state = useBuildStore.getState()
  if (key === null || !state.pressedKeys.has(key)) return
  const info = soundMap(state.product).get(key)!
  state.releaseKey(key)
  soundEngine.play(info.group, 'up', info.pan)
}

// --- On-screen (phone) keyboards ---------------------------------------------------------------
// They usually don't report which key was pressed (KeyboardEvent.code is empty), so the typing box
// works out the key from the character that was typed instead.

let lastPhysicalKeyAt = -Infinity

/** Called for every key event that did identify a key, so typed text isn't played twice. */
export function markPhysicalKey() {
  lastPhysicalKeyAt = performance.now()
}

const PUNCTUATION: Record<string, string> = {
  '`': 'Backquote', '~': 'Backquote', '-': 'Minus', _: 'Minus', '=': 'Equal', '+': 'Equal',
  '[': 'BracketLeft', '{': 'BracketLeft', ']': 'BracketRight', '}': 'BracketRight',
  '\\': 'Backslash', '|': 'Backslash', ';': 'Semicolon', ':': 'Semicolon', "'": 'Quote', '"': 'Quote',
  ',': 'Comma', '<': 'Comma', '.': 'Period', '>': 'Period', '/': 'Slash', '?': 'Slash', ' ': 'Space',
  '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', $: 'Digit4', '%': 'Digit5',
  '^': 'Digit6', '&': 'Digit7', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0',
}

function codeForCharacter(char: string): string | null {
  if (/^[a-z]$/i.test(char)) return `Key${char.toUpperCase()}`
  if (/^[0-9]$/.test(char)) return `Digit${char}`
  return PUNCTUATION[char] ?? null
}

/**
 * Animate and play a quick tap of the key that types `char` (or Backspace when null), unless a real
 * key event already did so a moment ago.
 */
export function tapForText(char: string | null) {
  if (performance.now() - lastPhysicalKeyAt < 150) return
  const code = char === null ? 'Backspace' : codeForCharacter(char)
  if (!code) return
  pressKey(code)
  setTimeout(() => releaseKey(code), 90)
}

/** Release every key, e.g. when the window loses focus and key-up events would be missed. */
export function releaseAllKeys({ silent = false } = {}) {
  const state = useBuildStore.getState()
  if (silent) state.releaseAllKeys()
  else state.pressedKeys.forEach(releaseKey)
}
