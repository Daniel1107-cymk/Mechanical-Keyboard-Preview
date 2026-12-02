import { soundEngine } from '../audio/SoundEngine'
import type { SoundGroup } from '../audio/types'
import { useBuildStore } from '../store/useBuildStore'
import { KEY_AREA, LAYOUT, keyCenter } from '../scene/dimensions'

/** How far left/right the outermost keys are panned in stereo. */
const MAX_PAN = 0.4

const KEY_SOUND = new Map<string, { group: SoundGroup; pan: number }>(
  LAYOUT.map((k) => [
    k.code,
    {
      group: k.code === 'Space' ? 'space' : k.w >= 2 ? 'stab' : 'normal',
      pan: (keyCenter(k)[0] / (KEY_AREA.width / 2)) * MAX_PAN,
    },
  ]),
)

export const isLayoutKey = (code: string) => KEY_SOUND.has(code)

/** Press a key: moves it down and plays its sound. Ignores keys that are already down. */
export function pressKey(code: string) {
  const info = KEY_SOUND.get(code)
  const state = useBuildStore.getState()
  if (!info || state.pressedKeys.has(code)) return
  soundEngine.unlock() // presses always come from a user gesture, so audio is allowed to start here
  state.pressKey(code)
  soundEngine.play(info.group, 'down', info.pan)
}

export function releaseKey(code: string) {
  const info = KEY_SOUND.get(code)
  const state = useBuildStore.getState()
  if (!info || !state.pressedKeys.has(code)) return
  state.releaseKey(code)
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
