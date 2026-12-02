// The chosen build is kept in the page link (?switch=blue&caps=olive&case=27324a) so it can be shared.

import { SWITCHES } from '../data/switches'
import { KEYCAP_SETS } from '../data/keycapSets'

export interface BuildChoice {
  switchId: string
  keycapSetId: string
  caseColor: string
}

const HEX = /^[0-9a-f]{6}$/i

/** Read a build from the current link, ignoring anything missing or invalid. */
export function readBuildFromUrl(): Partial<BuildChoice> {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  const build: Partial<BuildChoice> = {}

  const sw = params.get('switch')
  if (sw && SWITCHES.some((s) => s.id === sw)) build.switchId = sw

  const caps = params.get('caps')
  if (caps && KEYCAP_SETS.some((k) => k.id === caps)) build.keycapSetId = caps

  const caseColor = params.get('case')
  if (caseColor && HEX.test(caseColor)) build.caseColor = `#${caseColor.toLowerCase()}`

  return build
}

/** The full link for a build, keeping any other query parameters. */
export function buildToUrl(build: BuildChoice): string {
  const url = new URL(window.location.href)
  url.searchParams.set('switch', build.switchId)
  url.searchParams.set('caps', build.keycapSetId)
  url.searchParams.set('case', build.caseColor.replace('#', ''))
  return url.toString()
}
