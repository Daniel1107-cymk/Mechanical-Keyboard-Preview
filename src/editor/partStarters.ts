// One-click starting points for a store's own part versions. A store edits them afterwards.

import type { CustomPartId } from '../data/partChoices'
import type { Raw } from './draft'

export const PART_STARTERS: Record<CustomPartId, Raw[]> = {
  plate: [
    {
      id: 'brass',
      name: 'Brass',
      description: 'A heavy, firm plate with a crisp, bright sound.',
      color: '#c9a55c',
      metalness: 0.95,
      roughness: 0.3,
      pitch: 1.06,
      materials: ['Brass'],
    },
    {
      id: 'aluminium',
      name: 'Aluminium',
      description: 'A balanced plate that is slightly softer than brass.',
      color: '#b9bcc2',
      metalness: 0.9,
      roughness: 0.32,
      materials: ['Aluminium'],
    },
    {
      id: 'polycarbonate',
      name: 'Polycarbonate',
      description: 'A flexible plate with a soft, bouncy feel and a deeper, muted sound.',
      color: '#d7dbe0',
      metalness: 0.1,
      roughness: 0.15,
      pitch: 0.94,
      materials: ['Polycarbonate'],
    },
  ],
  plateFoam: [
    { id: 'poron', name: 'Poron', description: 'A soft foam that removes metallic ping.', color: '#eeeae2' },
    { id: 'eva-black', name: 'Black EVA', description: 'A firmer foam for a deeper, more muted sound.', color: '#2b2b2e', pitch: 0.97 },
  ],
  bottomFoam: [
    { id: 'pe', name: 'PE foam', description: 'Fills the hollow case to cut echo.', color: '#55565c' },
    { id: 'none', name: 'No foam', description: 'An empty case: louder and more hollow.', color: '#2a2a2e', pitch: 1.03 },
  ],
  pcb: [
    { id: 'green', name: 'Green', description: 'The classic green board.', color: '#14321f' },
    { id: 'black', name: 'Matte black', description: 'A black board with a sleek, modern look.', color: '#15161a' },
    { id: 'white', name: 'White', description: 'A white board that suits light cases.', color: '#e9e7e1' },
  ],
  caseFinish: [
    { id: 'anodised', name: 'Anodised', description: 'A smooth, slightly shiny finish.', metalness: 0.75, roughness: 0.25 },
    { id: 'bead-blasted', name: 'Bead-blasted', description: 'A fine matte texture that hides fingerprints.', metalness: 0.45, roughness: 0.6 },
    { id: 'polished', name: 'Polished', description: 'A mirror-like finish.', metalness: 0.9, roughness: 0.1 },
  ],
}
