export type SwitchType = 'linear' | 'tactile' | 'clicky'

export interface SwitchDef {
  id: string
  name: string
  type: SwitchType
  stemColor: string
  topHousingColor: string
  bottomHousingColor: string
  /** Force needed to register a press, in grams. */
  actuationForce: number
  /** Folder under public/sounds/ that holds this switch's recordings. */
  soundPack: string
  description: string
}

export const SWITCHES: SwitchDef[] = [
  {
    id: 'red',
    name: 'Linear Red',
    type: 'linear',
    stemColor: '#d63a3a',
    topHousingColor: '#2b2b2e',
    bottomHousingColor: '#2b2b2e',
    actuationForce: 45,
    soundPack: 'red',
    description: 'Smooth, straight keypress with no bump. Quiet and fast.',
  },
  {
    id: 'brown',
    name: 'Tactile Brown',
    type: 'tactile',
    stemColor: '#7a4a2a',
    topHousingColor: '#2b2b2e',
    bottomHousingColor: '#2b2b2e',
    actuationForce: 55,
    soundPack: 'brown',
    description: 'A small bump you can feel when the key registers.',
  },
  {
    id: 'blue',
    name: 'Clicky Blue',
    type: 'clicky',
    stemColor: '#2f6fd6',
    topHousingColor: '#e9e9ec',
    bottomHousingColor: '#e9e9ec',
    actuationForce: 60,
    soundPack: 'blue',
    description: 'A bump plus a sharp click sound on every press.',
  },
  {
    id: 'cream',
    name: 'Creamy Linear',
    type: 'linear',
    stemColor: '#efe2c4',
    topHousingColor: '#efe2c4',
    bottomHousingColor: '#efe2c4',
    actuationForce: 55,
    soundPack: 'cream',
    description: 'Self-lubricating POM housing for a deep, smooth "creamy" sound.',
  },
]

export const getSwitch = (id: string) => SWITCHES.find((s) => s.id === id) ?? SWITCHES[0]
