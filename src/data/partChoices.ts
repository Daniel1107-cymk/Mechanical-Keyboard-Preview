// Parts a store can offer several versions of (e.g. a brass or an aluminium plate). The choices are
// written by the store in its settings file; the viewer shows a picker for each part with two or more.

import type { PartId } from '../store/useBuildStore'

export const CUSTOM_PART_IDS = ['plate', 'plateFoam', 'bottomFoam', 'pcb', 'caseFinish'] as const
export type CustomPartId = (typeof CUSTOM_PART_IDS)[number]

export const isCustomPartId = (v: unknown): v is CustomPartId => CUSTOM_PART_IDS.includes(v as CustomPartId)

/** What the store's choices for one part are chosen between. */
export interface PartChoice {
  id: string
  name: string
  description: string
  /** Replaces the part card's "common materials" while this choice is selected. */
  materials?: string[]
  /** Replaces the part card's "effect on sound and feel". */
  soundFeel?: string
  /** Colour in the 3D view (not for the case finish: the case colour has its own picker). */
  color?: string
  metalness?: number
  roughness?: number
  /** Typing sound pitch multiplier, 0.8 to 1.2. A brass plate might be 1.05, polycarbonate 0.95. */
  pitch: number
}

/** Names shown in the shopper's customizer and in the editor. */
export const CUSTOM_PART_LABELS: Record<CustomPartId, string> = {
  plate: 'Plate',
  plateFoam: 'Plate foam',
  bottomFoam: 'Case foam',
  pcb: 'PCB',
  caseFinish: 'Case finish',
}

/** Page-link parameter for each part's choice (`?plate=brass&finish=anodised`). */
export const CUSTOM_PART_PARAMS: Record<CustomPartId, string> = {
  plate: 'plate',
  plateFoam: 'plateFoam',
  bottomFoam: 'bottomFoam',
  pcb: 'pcb',
  caseFinish: 'finish',
}

/** Which info cards a choice's wording replaces. */
export const CUSTOM_PART_CARDS: Record<CustomPartId, PartId[]> = {
  plate: ['plate'],
  plateFoam: ['plateFoam'],
  bottomFoam: ['bottomFoam'],
  pcb: ['pcb'],
  caseFinish: ['caseTop', 'caseBottom'],
}

/** How each part looks when the store offers no choice for it. */
export const PART_LOOK_DEFAULTS = {
  plate: { color: '#b9bcc2', metalness: 0.9, roughness: 0.32 },
  plateFoam: { color: '#eeeae2', metalness: 0, roughness: 1 },
  bottomFoam: { color: '#55565c', metalness: 0, roughness: 1 },
  pcb: { color: '#14321f' },
} as const

/** The choices a keyboard offers, per part. A part is missing when the keyboard offers none. */
export type PartChoiceLists = Partial<Record<CustomPartId, PartChoice[]>>

/** The selected choice id for each part the keyboard offers. */
export type PartSelection = Partial<Record<CustomPartId, string>>
