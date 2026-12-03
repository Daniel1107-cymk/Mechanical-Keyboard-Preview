import { useEffect } from 'react'
import { buildToUrl } from './buildUrl'
import { useBuildStore } from './useBuildStore'

/** Wait this long after the last change, so dragging the colour picker doesn't flood the history API. */
const DEBOUNCE_MS = 250

/** The link that opens the current build. The product only appears when the store has several keyboards. */
export function currentBuildUrl(): string {
  const s = useBuildStore.getState()
  const build = { switchId: s.switchId, keycapSetId: s.keycapSetId, caseColor: s.caseColor }
  return buildToUrl(s.product.id, build, s.products.length > 1)
}

/** Updates the page link whenever the build changes, without adding browser history entries. */
export function useUrlSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = useBuildStore.subscribe((s, prev) => {
      const changed =
        s.product !== prev.product ||
        s.switchId !== prev.switchId ||
        s.keycapSetId !== prev.keycapSetId ||
        s.caseColor !== prev.caseColor
      if (!changed) return
      clearTimeout(timer)
      timer = setTimeout(() => window.history.replaceState(window.history.state, '', currentBuildUrl()), DEBOUNCE_MS)
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [])
}
