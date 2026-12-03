/** The {placeholders} a store can use in a buy address. */
export const PLACEHOLDER_NAMES = [
  'product',
  'switch',
  'caps',
  'case',
  'build',
  'plate',
  'plateFoam',
  'bottomFoam',
  'pcb',
  'finish',
] as const

export const PLACEHOLDER = new RegExp(`\\{(${PLACEHOLDER_NAMES.join('|')})\\}`, 'g')
