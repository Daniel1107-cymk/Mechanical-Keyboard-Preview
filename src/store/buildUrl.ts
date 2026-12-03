// The chosen build is kept in the page link so it can be shared:
//   ?switch=blue&caps=olive&case=27324a            one keyboard
//   ?product=65-iso&switch=blue&caps=olive&case=…  a store with several keyboards
// Everything read from a link is checked against what the product actually offers.

import type { BuildChoice, ResolvedProduct } from '../config/schema'

const HEX = /^[0-9a-f]{6}$/i

export const isCaseColorAllowed = (product: ResolvedProduct, color: string) =>
  product.allowCustomCaseColor || product.caseColors.some((c) => c.hex === color)

/**
 * The build to show for `product`: each choice in `wanted` if this product offers it, otherwise the
 * product's own default. Used for shared links and when switching between products.
 */
export function reconcileBuild(product: ResolvedProduct, wanted: Partial<BuildChoice> = {}): BuildChoice {
  const { defaults } = product
  return {
    switchId: product.switches.some((s) => s.id === wanted.switchId) ? wanted.switchId! : defaults.switchId,
    keycapSetId: product.keycapSets.some((k) => k.id === wanted.keycapSetId) ? wanted.keycapSetId! : defaults.keycapSetId,
    caseColor: wanted.caseColor && isCaseColorAllowed(product, wanted.caseColor) ? wanted.caseColor : defaults.caseColor,
  }
}

export interface Selection {
  product: ResolvedProduct
  build: BuildChoice
}

/** The product and build a link asks for, falling back to the first product and its defaults. */
export function readSelectionFromUrl(products: ResolvedProduct[], search = window.location.search): Selection {
  const params = new URLSearchParams(search)
  const product = products.find((p) => p.id === params.get('product')) ?? products[0]

  const caseParam = params.get('case')
  return {
    product,
    build: reconcileBuild(product, {
      switchId: params.get('switch') ?? undefined,
      keycapSetId: params.get('caps') ?? undefined,
      caseColor: caseParam && HEX.test(caseParam) ? `#${caseParam.toLowerCase()}` : undefined,
    }),
  }
}

/** The build as a query string (`product=…&switch=…&caps=…&case=…`), for the host page and buy links. */
export function buildToUrlParams(productId: string, build: BuildChoice): string {
  return new URLSearchParams({
    product: productId,
    switch: build.switchId,
    caps: build.keycapSetId,
    case: build.caseColor.replace('#', ''),
  }).toString()
}

/** The full link for a build, keeping any other query parameters. */
export function buildToUrl(productId: string, build: BuildChoice, includeProduct: boolean): string {
  const url = new URL(window.location.href)
  if (includeProduct) url.searchParams.set('product', productId)
  else url.searchParams.delete('product')
  url.searchParams.set('switch', build.switchId)
  url.searchParams.set('caps', build.keycapSetId)
  url.searchParams.set('case', build.caseColor.replace('#', ''))
  return url.toString()
}
