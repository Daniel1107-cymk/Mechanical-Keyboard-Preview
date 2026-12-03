export interface CaseColor {
  name: string
  hex: string
}

/** Preset case finishes, used when a product doesn't list its own. Any colour can still be picked with the custom swatch. */
export const CASE_COLORS: CaseColor[] = [
  { name: 'Chalk', hex: '#d9d6cf' },
  { name: 'Silver', hex: '#b9bcc2' },
  { name: 'Graphite', hex: '#3b3d42' },
  { name: 'Navy', hex: '#27324a' },
  { name: 'Sage', hex: '#8e9c85' },
  { name: 'Terracotta', hex: '#b5654a' },
]
