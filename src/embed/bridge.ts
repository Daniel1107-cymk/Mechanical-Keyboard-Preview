// Talking to the store's page when the viewer is embedded in it (an iframe).
//
// Messages go to the page that embeds the viewer, but only to the origins the store lists in
// `brand.allowedHosts`, and never to "*": browsers drop a message whose target origin doesn't match,
// so a page on any other site receives nothing. Message shapes are documented in docs/embedding.md.

import { useEffect } from 'react'
import type { BuildChoice } from '../config/schema'
import { buildToUrlParams } from '../store/buildUrl'
import { currentBuild as storeBuild, useBuildStore } from '../store/useBuildStore'

/** Marks every message as coming from this viewer, so hosts can ignore unrelated ones. */
const SOURCE = 'keyboard-preview'

export type HostMessageType = 'kbp:ready' | 'kbp:build-changed' | 'kbp:buy'

/** True when the page is inside another page, or opened with ?embed=1 (for previewing). */
export function isEmbedded(): boolean {
  try {
    return window.self !== window.top || new URLSearchParams(window.location.search).get('embed') === '1'
  } catch {
    return true // reading window.top can throw across origins, which also means we are embedded
  }
}

let warned = false

/** Send a message to the embedding page. Does nothing when not embedded or no host is allowed. */
export function postToHost(type: HostMessageType, payload: Record<string, unknown> = {}) {
  if (window.parent === window) return
  const hosts = useBuildStore.getState().brand.allowedHosts
  if (hosts.length === 0) {
    if (!warned) {
      warned = true
      console.info('[keyboard-preview] No brand.allowedHosts are set, so no messages are sent to the embedding page.')
    }
    return
  }
  for (const host of hosts) window.parent.postMessage({ source: SOURCE, type, ...payload }, host)
}

/** A build in the form the host page receives. `parts` lists the chosen version of each part the keyboard offers. */
export function hostBuild(productId: string, build: BuildChoice) {
  return {
    product: productId,
    switch: build.switchId,
    caps: build.keycapSetId,
    case: build.caseColor,
    parts: build.parts,
    params: buildToUrlParams(productId, build),
  }
}

/** The current build in the form the host page receives. */
export function currentBuild() {
  const s = useBuildStore.getState()
  return hostBuild(s.product.id, storeBuild(s))
}

/** Tells the embedding page when the viewer is ready and whenever the shopper changes the build. */
export function useEmbedBridge() {
  useEffect(() => {
    if (window.parent === window) return
    const s = useBuildStore.getState()
    postToHost('kbp:ready', { products: s.products.map((p) => ({ id: p.id, name: p.name })), build: currentBuild() })
    return useBuildStore.subscribe((now, prev) => {
      if (
        now.product !== prev.product ||
        now.switchId !== prev.switchId ||
        now.keycapSetId !== prev.keycapSetId ||
        now.caseColor !== prev.caseColor ||
        now.parts !== prev.parts
      ) {
        postToHost('kbp:build-changed', { build: currentBuild() })
      }
    })
  }, [])
}
