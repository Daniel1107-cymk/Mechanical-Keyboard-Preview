import type { BuildChoice, BuySettings } from '../config/schema'
import { PLACEHOLDER } from '../config/placeholders'
import { hostBuild, isEmbedded, postToHost } from './bridge'

/**
 * Fill in a store's buy-link template. Placeholders (each value is URL-encoded):
 *   {product}  the keyboard's id     {switch}  the switch's id     {caps}  the keycap set's id
 *   {case}     case colour, no #     {build}   switch.caps.case in one piece
 *   {plate} {plateFoam} {bottomFoam} {pcb} {finish}   the chosen version of that part (empty if the keyboard offers none)
 */
export function buildBuyUrl(buy: BuySettings, productId: string, build: BuildChoice): string {
  const caseHex = build.caseColor.replace('#', '')
  const values: Record<string, string> = {
    product: productId,
    switch: build.switchId,
    caps: build.keycapSetId,
    case: caseHex,
    build: `${build.switchId}.${build.keycapSetId}.${caseHex}`,
    plate: build.parts.plate ?? '',
    plateFoam: build.parts.plateFoam ?? '',
    bottomFoam: build.parts.bottomFoam ?? '',
    pcb: build.parts.pcb ?? '',
    finish: build.parts.caseFinish ?? '',
  }
  return buy.urlTemplate.replace(PLACEHOLDER, (_, key: string) => encodeURIComponent(values[key]))
}

/** Tell the host page, then open the store's page for this build. */
export function goToBuy(buy: BuySettings, productId: string, build: BuildChoice) {
  const url = buildBuyUrl(buy, productId, build)
  postToHost('kbp:buy', { url, build: hostBuild(productId, build) })
  // Inside a store's page, "top" takes the whole tab to the product; otherwise a new tab keeps the viewer open.
  if (buy.openIn === 'top' && isEmbedded()) window.open(url, '_top')
  else window.open(url, '_blank', 'noopener')
}
