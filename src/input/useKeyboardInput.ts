import { useEffect } from 'react'
import { soundEngine } from '../audio/SoundEngine'
import { cutaway } from '../scene/cutawayMotion'
import { useBuildStore } from '../store/useBuildStore'
import { isLayoutKey, markPhysicalKey, pressKey, releaseAllKeys, releaseKey } from './keyActions'

// Keys whose browser default (scrolling, find-in-page, focus change) would get in the way of typing.
const BLOCKED_DEFAULTS = new Set([
  'Space', 'Tab', 'Backspace', 'Enter', 'Quote', 'Slash',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End',
])

/** True when the key press should go to a form control instead (text box, button, slider). */
function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)
}

/** Maps the physical keyboard onto the 3D keyboard. */
export function useKeyboardInput() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlock()
      const { cutawayOpen, setCutawayOpen, selectPart } = useBuildStore.getState()
      if (e.code === 'Escape') {
        if (cutawayOpen) setCutawayOpen(false)
        else selectPart(null)
      }
      if (!isLayoutKey(e.code)) return
      markPhysicalKey()
      const hasShortcutModifier = e.ctrlKey || e.metaKey || e.altKey
      if (!hasShortcutModifier && BLOCKED_DEFAULTS.has(e.code) && !isInteractiveTarget(e.target)) {
        e.preventDefault()
      }
      if (e.repeat) return
      // In the switch close-up, any key presses that one switch instead of the keyboard.
      if (cutawayOpen) {
        if (e.code !== 'Escape' && e.code !== 'Tab') cutaway.press(e.code)
        return
      }
      pressKey(e.code)
    }

    const onKeyUp = (e: KeyboardEvent) => {
      cutaway.release(e.code)
      // On macOS, other keys never fire key-up while Cmd is held, so release everything with it.
      if (e.code === 'MetaLeft' || e.code === 'MetaRight') {
        cutaway.releaseAll()
        releaseAllKeys()
      } else releaseKey(e.code)
    }

    const onBlur = () => {
      cutaway.releaseAll()
      releaseAllKeys({ silent: true })
    }
    const onVisibility = () => document.hidden && onBlur()
    const onPointerDown = () => soundEngine.unlock()

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])
}
