// Live preview for the store editor: the editor embeds the viewer with ?preview=1 and sends it the
// settings being edited. Only messages from this same site, and only from the page that embeds the
// viewer, are accepted, so another site can't change what a shopper sees this way.

import { useEffect } from 'react'
import { parseStore } from '../config/schema'
import { useBuildStore } from '../store/useBuildStore'

export const isPreview = () => new URLSearchParams(window.location.search).get('preview') === '1' && window.parent !== window

export function usePreviewChannel() {
  useEffect(() => {
    if (!isPreview()) return
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return
      const data = event.data
      if (data?.source !== 'keyboard-preview-editor' || data.type !== 'kbp:set-config') return
      const result = parseStore(data.config)
      if (result.ok) useBuildStore.getState().refreshStore(result.store, typeof data.productId === 'string' ? data.productId : undefined)
    }
    window.addEventListener('message', onMessage)
    window.parent.postMessage({ source: 'keyboard-preview', type: 'kbp:preview-ready' }, window.location.origin)
    return () => window.removeEventListener('message', onMessage)
  }, [])
}
