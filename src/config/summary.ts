import type { ResolvedStore } from './schema'

/** What a gallery card shows about a showcase; saved beside it so the list never loads whole files. */
export interface ShowcaseSummary {
  keyboards: { name: string; layout: string; caseColor: string }[]
}

export const summarize = (store: ResolvedStore): ShowcaseSummary => ({
  keyboards: store.products.slice(0, 6).map((p) => ({ name: p.name, layout: p.layoutId, caseColor: p.defaults.caseColor })),
})
