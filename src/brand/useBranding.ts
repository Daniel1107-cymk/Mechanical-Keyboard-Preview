import { useEffect } from 'react'
import { useBuildStore } from '../store/useBuildStore'

/** Sets the page title to the showcase's name. */
export function useBranding() {
  const name = useBuildStore((s) => s.brand.name)
  useEffect(() => {
    if (name !== 'Keyboard Preview') document.title = name
  }, [name])
}
