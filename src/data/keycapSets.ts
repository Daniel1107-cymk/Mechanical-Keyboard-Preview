import type { KeyRole } from './layouts/tkl'

export interface KeycapColors {
  cap: string
  legend: string
}

export interface KeycapSet {
  id: string
  name: string
  colors: Record<KeyRole, KeycapColors>
}

export const KEYCAP_SETS: KeycapSet[] = [
  {
    id: 'classic',
    name: 'Classic',
    colors: {
      alpha: { cap: '#ece6d8', legend: '#3a3a3a' },
      mod: { cap: '#a9a497', legend: '#2a2a2a' },
      accent: { cap: '#c8553d', legend: '#f6f1e7' },
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    colors: {
      alpha: { cap: '#2a2d34', legend: '#d9dde4' },
      mod: { cap: '#1b1d22', legend: '#9aa3b2' },
      accent: { cap: '#4fb3bf', legend: '#10242a' },
    },
  },
  {
    id: 'olive',
    name: 'Olive',
    colors: {
      alpha: { cap: '#e8e4d6', legend: '#4b5a32' },
      mod: { cap: '#6f7d4b', legend: '#ecead9' },
      accent: { cap: '#3d4a26', legend: '#ecead9' },
    },
  },
  {
    id: 'sakura',
    name: 'Sakura',
    colors: {
      alpha: { cap: '#f5eeea', legend: '#a8506f' },
      mod: { cap: '#e9b9c6', legend: '#6a2b44' },
      accent: { cap: '#c64c74', legend: '#fbf3f5' },
    },
  },
]

export const getKeycapSet = (id: string) => KEYCAP_SETS.find((s) => s.id === id) ?? KEYCAP_SETS[0]
