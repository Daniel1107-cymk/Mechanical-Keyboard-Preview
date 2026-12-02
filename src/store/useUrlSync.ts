import { useEffect } from 'react'
import { buildToUrl } from './buildUrl'
import { useBuildStore } from './useBuildStore'

/** Wait this long after the last change, so dragging the colour picker doesn't flood the history API. */
const DEBOUNCE_MS = 250

/** Updates the page link whenever the build changes, without adding browser history entries. */
export function useUrlSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = useBuildStore.subscribe((s, prev) => {
      if (s.switchId === prev.switchId && s.keycapSetId === prev.keycapSetId && s.caseColor === prev.caseColor) {
        return
      }
      clearTimeout(timer)
      timer = setTimeout(() => {
        window.history.replaceState(window.history.state, '', buildToUrl(useBuildStore.getState()))
      }, DEBOUNCE_MS)
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [])
}
