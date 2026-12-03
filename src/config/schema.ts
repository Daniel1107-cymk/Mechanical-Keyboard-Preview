// Store settings: what a store's config file can contain, how it is checked, and how it becomes the
// ready-to-render products the rest of the app uses.
//
// A config is plain JSON (see docs/store-setup.md and src/config/demo.json). `parseStore` checks every
// field and collects readable messages (with the path of the bad field) instead of throwing, so a
// mistake in a store's file produces a clear notice rather than a blank page.

import { CASE_COLORS, type CaseColor } from '../data/caseColors'
import { KEYCAP_SETS, type KeycapSet } from '../data/keycapSets'
import { LAYOUT_IDS, getLayout, isLayoutId, type LayoutId } from '../data/layouts/presets'
import type { KeyDef, KeyRole } from '../data/layouts/types'
import { PARTS, type PartInfo } from '../data/parts'
import { PLACEHOLDER } from './placeholders'
import {
  CUSTOM_PART_IDS,
  CUSTOM_PART_LABELS,
  type CustomPartId,
  type PartChoice,
  type PartChoiceLists,
  type PartSelection,
} from '../data/partChoices'
import { SWITCHES, type SwitchDef, type SwitchType } from '../data/switches'
import { computeDimensions, type Dimensions } from '../scene/dimensions'
import type { PartId } from '../store/useBuildStore'

export const CONFIG_VERSION = 1

// ---- What the app uses (after checking) -------------------------------------------------------

/** The choices that make up one build. */
export interface BuildChoice {
  switchId: string
  keycapSetId: string
  caseColor: string
  /** The chosen version of each part the keyboard offers several versions of. */
  parts: PartSelection
}

export interface BrandSettings {
  name: string
  logoUrl?: string
  /** Accent colour for buttons and highlights. */
  accent?: string
  /** Browser tab title. */
  title?: string
  showWelcome: boolean
  /** Show a small "powered by" credit. */
  poweredBy: boolean
  /** Origins allowed to embed the viewer and receive its messages (e.g. https://shop.example.com). */
  allowedHosts: string[]
}

export interface BuySettings {
  /** Absolute http(s) URL with {product} {switch} {caps} {case} {build} placeholders. */
  urlTemplate: string
  openIn: 'top' | 'blank'
}

export interface ResolvedProduct {
  id: string
  name: string
  layoutId: LayoutId
  /** ISO layouts have an L-shaped Enter key and an extra key beside the left Shift. */
  isoEnter: boolean
  layout: KeyDef[]
  dims: Dimensions
  /** Typing angle of the case, degrees. */
  tiltDeg: number
  caseFinish: { metalness: number; roughness: number }
  caseColors: CaseColor[]
  /** Whether shoppers may pick any case colour, not just the listed ones. */
  allowCustomCaseColor: boolean
  switches: SwitchDef[]
  keycapSets: KeycapSet[]
  /** Versions of the plate, foams, PCB and case finish the store offers on this keyboard. */
  partChoices: PartChoiceLists
  defaults: BuildChoice
  buy?: BuySettings
  /** Text for the part info cards, with the store's wording merged over the defaults. */
  parts: Record<PartId, PartInfo>
}

export interface ResolvedStore {
  brand: BrandSettings
  sounds: { baseUrl?: string }
  products: ResolvedProduct[]
}

export type ParseResult = { ok: true; store: ResolvedStore } | { ok: false; errors: string[] }

// ---- Checking ---------------------------------------------------------------------------------

const MAX_PRODUCTS = 50
const MAX_CHOICES = 24
const MAX_LIBRARY = 100
const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/i
const HEX_PATTERN = /^#[0-9a-f]{6}$/i
const SWITCH_TYPES: SwitchType[] = ['linear', 'tactile', 'clicky']
const KEY_ROLES: KeyRole[] = ['alpha', 'mod', 'accent']
const PART_IDS = Object.keys(PARTS) as PartId[]
const PLACEHOLDERS = PLACEHOLDER

type Rec = Record<string, unknown>
type Report = (path: string, message: string) => void

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)

/** The value if it is an object, otherwise reports and returns null. `undefined` is allowed when optional. */
function rec(v: unknown, path: string, report: Report, optional = false): Rec | null {
  if (v === undefined && optional) return null
  if (!isRec(v)) {
    report(path, 'should be an object (in curly braces)')
    return null
  }
  return v
}

function text(v: unknown, path: string, report: Report, opts: { required?: boolean; max?: number } = {}): string | undefined {
  if (v === undefined || v === '') {
    if (opts.required) report(path, 'is required')
    return undefined
  }
  if (typeof v !== 'string') {
    report(path, 'should be text')
    return undefined
  }
  const s = v.trim()
  if (opts.max && s.length > opts.max) {
    report(path, `is too long (${s.length} characters, the limit is ${opts.max})`)
    return undefined
  }
  return s
}

function hex(v: unknown, path: string, report: Report, opts: { required?: boolean } = {}): string | undefined {
  const s = text(v, path, report, opts)
  if (s === undefined) return undefined
  if (!HEX_PATTERN.test(s)) {
    report(path, `"${s}" is not a colour. Use six digits like #d9d6cf`)
    return undefined
  }
  return s.toLowerCase()
}

function id(v: unknown, path: string, report: Report, opts: { required?: boolean } = {}): string | undefined {
  const s = text(v, path, report, opts)
  if (s === undefined) return undefined
  if (!ID_PATTERN.test(s)) {
    report(path, `"${s}" can only use letters, numbers, - and _ (up to 32 characters)`)
    return undefined
  }
  return s
}

function bool(v: unknown, path: string, report: Report, fallback: boolean): boolean {
  if (v === undefined) return fallback
  if (typeof v !== 'boolean') {
    report(path, 'should be true or false')
    return fallback
  }
  return v
}

function num(v: unknown, path: string, report: Report, min: number, max: number, fallback: number): number {
  if (v === undefined) return fallback
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
    report(path, `should be a number from ${min} to ${max}`)
    return fallback
  }
  return v
}

function list(v: unknown, path: string, report: Report, max: number): unknown[] | null {
  if (v === undefined) return null
  if (!Array.isArray(v)) {
    report(path, 'should be a list (in square brackets)')
    return null
  }
  if (v.length === 0) {
    report(path, 'should have at least one entry')
    return null
  }
  if (v.length > max) {
    report(path, `has ${v.length} entries, the limit is ${max}`)
    return null
  }
  return v
}

/** http(s) URL, allowing {placeholders} (they are replaced by a word first so the address can be checked). */
function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.replace(PLACEHOLDERS, 'x'))
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function httpUrl(v: unknown, path: string, report: Report, opts: { required?: boolean } = {}): string | undefined {
  const s = text(v, path, report, { ...opts, max: 1000 })
  if (s === undefined) return undefined
  if (!isHttpUrl(s)) {
    report(path, `"${s}" should be a full web address starting with https://`)
    return undefined
  }
  return s
}

function origin(v: unknown, path: string, report: Report): string | undefined {
  const s = text(v, path, report, { required: true, max: 200 })
  if (s === undefined) return undefined
  try {
    const url = new URL(s)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && url.origin === s.replace(/\/$/, '')) return url.origin
  } catch {
    // reported below
  }
  report(path, `"${s}" should be a site address without a path, like https://shop.example.com`)
  return undefined
}

// ---- Pieces -----------------------------------------------------------------------------------

function parseBrand(v: unknown, report: Report): BrandSettings {
  const r = rec(v, 'brand', report, true) ?? {}
  const allowed = r.allowedHosts === undefined ? [] : Array.isArray(r.allowedHosts) ? r.allowedHosts : null
  if (allowed === null) report('brand.allowedHosts', 'should be a list of site addresses')
  return {
    name: text(r.name, 'brand.name', report, { max: 60 }) ?? 'Keyboard Preview',
    logoUrl: httpUrl(r.logoUrl, 'brand.logoUrl', report),
    accent: hex(r.accent, 'brand.accent', report),
    title: text(r.title, 'brand.title', report, { max: 120 }),
    showWelcome: bool(r.showWelcome, 'brand.showWelcome', report, true),
    poweredBy: bool(r.poweredBy, 'brand.poweredBy', report, true),
    allowedHosts: (allowed ?? [])
      .map((h, i) => origin(h, `brand.allowedHosts[${i}]`, report))
      .filter((h): h is string => !!h),
  }
}

function parseSounds(v: unknown, report: Report): { baseUrl?: string } {
  const r = rec(v, 'sounds', report, true)
  if (!r) return {}
  let baseUrl = text(r.baseUrl, 'sounds.baseUrl', report, { max: 500 })
  if (baseUrl !== undefined && !baseUrl.startsWith('/') && !isHttpUrl(baseUrl)) {
    report('sounds.baseUrl', `"${baseUrl}" should start with / or https://`)
    baseUrl = undefined
  }
  if (baseUrl !== undefined && !baseUrl.endsWith('/')) baseUrl += '/'
  return { baseUrl }
}

/** A folder address for recordings: a full web address or a path on this site, ending with a slash. */
function soundFolder(v: unknown, path: string, report: Report): string | undefined {
  let s = text(v, path, report, { max: 500 })
  if (s === undefined) return undefined
  if (!s.startsWith('/') && !isHttpUrl(s)) {
    report(path, `"${s}" should start with / or https://`)
    return undefined
  }
  if (!s.endsWith('/')) s += '/'
  return s
}

/** A store-made switch, written out in full. */
function parseSwitchObject(r: Rec, p: string, report: Report): SwitchDef | null {
  const switchId = id(r.id, `${p}.id`, report, { required: true })
  const type = r.type
  if (!SWITCH_TYPES.includes(type as SwitchType)) report(`${p}.type`, `should be one of ${SWITCH_TYPES.join(', ')}`)
  const stem = hex(r.stemColor, `${p}.stemColor`, report, { required: true })
  const top = hex(r.topHousingColor, `${p}.topHousingColor`, report) ?? '#2b2b2e'
  const bottom = hex(r.bottomHousingColor, `${p}.bottomHousingColor`, report) ?? top
  const name = text(r.name, `${p}.name`, report, { required: true, max: 60 })
  const actuationForce = num(r.actuationForce, `${p}.actuationForce`, report, 20, 120, 50)
  const bottomOutForce =
    r.bottomOutForce === undefined ? undefined : num(r.bottomOutForce, `${p}.bottomOutForce`, report, 20, 200, actuationForce)
  if (bottomOutForce !== undefined && bottomOutForce < actuationForce) {
    report(`${p}.bottomOutForce`, `(${bottomOutForce} g) should not be lighter than the actuation force (${actuationForce} g)`)
  }
  const maker = text(r.maker, `${p}.maker`, report, { max: 60 })
  const soundUrl = soundFolder(r.soundUrl, `${p}.soundUrl`, report)
  const soundPack = id(r.soundPack, `${p}.soundPack`, report)
  const description = text(r.description, `${p}.description`, report, { max: 400 }) ?? ''
  if (!switchId || !name || !stem || !SWITCH_TYPES.includes(type as SwitchType)) return null
  return {
    id: switchId,
    name,
    type: type as SwitchType,
    stemColor: stem,
    topHousingColor: top,
    bottomHousingColor: bottom,
    actuationForce,
    ...(bottomOutForce !== undefined && bottomOutForce >= actuationForce ? { bottomOutForce } : {}),
    ...(maker ? { maker } : {}),
    soundPack: soundPack ?? switchId,
    ...(soundUrl ? { soundUrl } : {}),
    description,
  }
}

/** A store-made keycap set, written out in full. */
function parseKeycapSetObject(r: Rec, p: string, report: Report): KeycapSet | null {
  const setId = id(r.id, `${p}.id`, report, { required: true })
  const name = text(r.name, `${p}.name`, report, { required: true, max: 40 })
  const colors = rec(r.colors, `${p}.colors`, report)
  if (!setId || !name || !colors) return null
  const parsed = {} as KeycapSet['colors']
  let valid = true
  for (const role of KEY_ROLES) {
    const c = rec(colors[role], `${p}.colors.${role}`, report)
    const cap = c && hex(c.cap, `${p}.colors.${role}.cap`, report, { required: true })
    const legend = c && hex(c.legend, `${p}.colors.${role}.legend`, report, { required: true })
    if (cap && legend) parsed[role] = { cap, legend }
    else valid = false
  }
  return valid ? { id: setId, name, colors: parsed } : null
}

/** A store-made version of a part (a brass plate, a black PCB, ...). */
function parsePartChoiceObject(r: Rec, p: string, part: CustomPartId, report: Report): PartChoice | null {
  const choiceId = id(r.id, `${p}.id`, report, { required: true })
  const name = text(r.name, `${p}.name`, report, { required: true, max: 60 })
  const description = text(r.description, `${p}.description`, report, { max: 1200 }) ?? ''
  const soundFeel = text(r.soundFeel, `${p}.soundFeel`, report, { max: 600 })
  let materials: string[] | undefined
  if (r.materials !== undefined) {
    if (Array.isArray(r.materials) && r.materials.every((m) => typeof m === 'string' && m.trim())) {
      materials = (r.materials as string[]).map((m) => m.trim())
    } else report(`${p}.materials`, 'should be a list of text')
  }
  const color = hex(r.color, `${p}.color`, report)
  if (part === 'caseFinish' && r.color !== undefined) {
    report(`${p}.color`, 'is not used for the case finish: the case colour has its own picker')
  }
  // Only metal-like parts have a shine setting; foam and the circuit board only change colour.
  const shiny = part === 'plate' || part === 'caseFinish'
  const metalness = r.metalness === undefined ? undefined : num(r.metalness, `${p}.metalness`, report, 0, 1, 0)
  const roughness = r.roughness === undefined ? undefined : num(r.roughness, `${p}.roughness`, report, 0, 1, 0.5)
  if (!shiny && (r.metalness !== undefined || r.roughness !== undefined)) {
    report(p, `${CUSTOM_PART_LABELS[part]} choices only take a colour, not metalness or roughness`)
  }
  const pitch = num(r.pitch, `${p}.pitch`, report, 0.8, 1.2, 1)
  if (!choiceId || !name) return null
  return {
    id: choiceId,
    name,
    description,
    ...(materials ? { materials } : {}),
    ...(soundFeel ? { soundFeel } : {}),
    ...(color && part !== 'caseFinish' ? { color } : {}),
    ...(metalness !== undefined && shiny ? { metalness } : {}),
    ...(roughness !== undefined && shiny ? { roughness } : {}),
    pitch,
  }
}

/** The store's shared definitions: switches, keycap sets and part versions that keyboards pick from. */
interface Library {
  switches: SwitchDef[]
  keycapSets: KeycapSet[]
  partChoices: PartChoiceLists
}

const EMPTY_LIBRARY: Library = { switches: [], keycapSets: [], partChoices: {} }

function parseLibrary(v: unknown, report: Report): Library {
  const r = rec(v, 'library', report, true)
  if (!r) return EMPTY_LIBRARY

  const objects = (value: unknown, path: string) => {
    if (value === undefined) return []
    if (!Array.isArray(value)) {
      report(path, 'should be a list (in square brackets)')
      return []
    }
    if (value.length > MAX_LIBRARY) report(path, `has ${value.length} entries, the limit is ${MAX_LIBRARY}`)
    return value.slice(0, MAX_LIBRARY)
  }

  const switches: SwitchDef[] = []
  objects(r.switches, 'library.switches').forEach((entry, i) => {
    const p = `library.switches[${i}]`
    const o = rec(entry, p, report)
    const sw = o && parseSwitchObject(o, p, report)
    if (!sw) return
    if (SWITCHES.some((b) => b.id === sw.id)) report(`${p}.id`, `"${sw.id}" is the id of a built-in switch; choose another`)
    else switches.push(sw)
  })

  const keycapSets: KeycapSet[] = []
  objects(r.keycapSets, 'library.keycapSets').forEach((entry, i) => {
    const p = `library.keycapSets[${i}]`
    const o = rec(entry, p, report)
    const set = o && parseKeycapSetObject(o, p, report)
    if (!set) return
    if (KEYCAP_SETS.some((b) => b.id === set.id)) report(`${p}.id`, `"${set.id}" is the id of a built-in keycap set; choose another`)
    else keycapSets.push(set)
  })

  const partChoices: PartChoiceLists = {}
  const pc = rec(r.partChoices, 'library.partChoices', report, true)
  if (pc) {
    for (const [key, value] of Object.entries(pc)) {
      if (!CUSTOM_PART_IDS.includes(key as CustomPartId)) {
        report(`library.partChoices.${key}`, `is not a part with choices. Parts: ${CUSTOM_PART_IDS.join(', ')}`)
        continue
      }
      const part = key as CustomPartId
      const parsed: PartChoice[] = []
      objects(value, `library.partChoices.${key}`).forEach((entry, i) => {
        const p = `library.partChoices.${key}[${i}]`
        const o = rec(entry, p, report)
        const choice = o && parsePartChoiceObject(o, p, part, report)
        if (choice) parsed.push(choice)
      })
      partChoices[part] = parsed
    }
  }

  return {
    switches: unique(switches, 'library.switches', report),
    keycapSets: unique(keycapSets, 'library.keycapSets', report),
    partChoices: Object.fromEntries(
      Object.entries(partChoices).map(([k, list]) => [k, unique(list!, `library.partChoices.${k}`, report)]),
    ) as PartChoiceLists,
  }
}

function parseSwitches(v: unknown, path: string, report: Report, library: Library): SwitchDef[] {
  const entries = list(v, path, report, MAX_CHOICES) ?? SWITCHES.slice()
  const out: SwitchDef[] = []
  entries.forEach((entry, i) => {
    const p = `${path}[${i}]`
    if (typeof entry === 'string') {
      const found = library.switches.find((s) => s.id === entry) ?? SWITCHES.find((s) => s.id === entry)
      if (found) out.push(found)
      else {
        const known = [...library.switches, ...SWITCHES].map((s) => s.id)
        report(p, `"${entry}" is not a switch in the library or a built-in. Available: ${known.join(', ')}`)
      }
      return
    }
    const r = rec(entry, p, report)
    const sw = r && parseSwitchObject(r, p, report)
    if (sw) out.push(sw)
  })
  return out
}

function parseKeycapSets(v: unknown, path: string, report: Report, library: Library): KeycapSet[] {
  const entries = list(v, path, report, MAX_CHOICES) ?? KEYCAP_SETS.slice()
  const out: KeycapSet[] = []
  entries.forEach((entry, i) => {
    const p = `${path}[${i}]`
    if (typeof entry === 'string') {
      const found = library.keycapSets.find((s) => s.id === entry) ?? KEYCAP_SETS.find((s) => s.id === entry)
      if (found) out.push(found)
      else {
        const known = [...library.keycapSets, ...KEYCAP_SETS].map((s) => s.id)
        report(p, `"${entry}" is not a keycap set in the library or a built-in. Available: ${known.join(', ')}`)
      }
      return
    }
    const r = rec(entry, p, report)
    const set = r && parseKeycapSetObject(r, p, report)
    if (set) out.push(set)
  })
  return out
}

/** The versions of each part a keyboard offers: ids from the library, or full definitions written in place. */
function parseProductPartChoices(v: unknown, path: string, report: Report, library: Library): PartChoiceLists {
  const r = rec(v, path, report, true)
  if (!r) return {}
  const out: PartChoiceLists = {}
  for (const [key, value] of Object.entries(r)) {
    if (!CUSTOM_PART_IDS.includes(key as CustomPartId)) {
      report(`${path}.${key}`, `is not a part with choices. Parts: ${CUSTOM_PART_IDS.join(', ')}`)
      continue
    }
    const part = key as CustomPartId
    const entries = list(value, `${path}.${key}`, report, MAX_CHOICES)
    if (!entries) continue
    const chosen: PartChoice[] = []
    entries.forEach((entry, i) => {
      const p = `${path}.${key}[${i}]`
      if (typeof entry === 'string') {
        const found = library.partChoices[part]?.find((c) => c.id === entry)
        if (found) chosen.push(found)
        else {
          const known = (library.partChoices[part] ?? []).map((c) => c.id)
          report(p, `"${entry}" is not in library.partChoices.${part}${known.length ? `. Available: ${known.join(', ')}` : ' (nothing is defined there yet)'}`)
        }
        return
      }
      const o = rec(entry, p, report)
      const choice = o && parsePartChoiceObject(o, p, part, report)
      if (choice) chosen.push(choice)
    })
    if (chosen.length > 0) out[part] = unique(chosen, `${path}.${key}`, report)
  }
  return out
}

function parseCaseColors(v: unknown, path: string, report: Report): CaseColor[] {
  const entries = list(v, path, report, MAX_CHOICES)
  if (!entries) return CASE_COLORS.slice()
  const out: CaseColor[] = []
  entries.forEach((entry, i) => {
    const r = rec(entry, `${path}[${i}]`, report)
    if (!r) return
    const name = text(r.name, `${path}[${i}].name`, report, { required: true, max: 40 })
    const color = hex(r.hex, `${path}[${i}].hex`, report, { required: true })
    if (name && color) out.push({ name, hex: color })
  })
  return out
}

function parseBuy(v: unknown, path: string, report: Report): BuySettings | undefined {
  const r = rec(v, path, report, true)
  if (!r) return undefined
  const urlTemplate = httpUrl(r.urlTemplate, `${path}.urlTemplate`, report, { required: true })
  const openIn = r.openIn === undefined ? 'blank' : r.openIn
  if (openIn !== 'top' && openIn !== 'blank') report(`${path}.openIn`, 'should be "top" or "blank"')
  return urlTemplate ? { urlTemplate, openIn: openIn === 'top' ? 'top' : 'blank' } : undefined
}

/** The part text (the store-wide wording if there is any, else the default) with this wording merged over it. */
function parseParts(
  v: unknown,
  path: string,
  report: Report,
  base: Record<PartId, PartInfo> = PARTS,
): Record<PartId, PartInfo> {
  const parts = Object.fromEntries(PART_IDS.map((p) => [p, { ...base[p], materials: [...base[p].materials] }])) as Record<
    PartId,
    PartInfo
  >
  const r = rec(v, path, report, true)
  if (!r) return parts
  for (const [key, value] of Object.entries(r)) {
    if (!PART_IDS.includes(key as PartId)) {
      report(`${path}.${key}`, `is not a part. Parts: ${PART_IDS.join(', ')}`)
      continue
    }
    const o = rec(value, `${path}.${key}`, report)
    if (!o) continue
    const part = parts[key as PartId]
    part.name = text(o.name, `${path}.${key}.name`, report, { max: 60 }) ?? part.name
    part.tagline = text(o.tagline, `${path}.${key}.tagline`, report, { max: 160 }) ?? part.tagline
    part.description = text(o.description, `${path}.${key}.description`, report, { max: 1200 }) ?? part.description
    part.soundFeel = text(o.soundFeel, `${path}.${key}.soundFeel`, report, { max: 600 }) ?? part.soundFeel
    if (o.materials !== undefined) {
      if (Array.isArray(o.materials) && o.materials.every((m) => typeof m === 'string' && m.trim())) {
        part.materials = (o.materials as string[]).map((m) => m.trim())
      } else report(`${path}.${key}.materials`, 'should be a list of text')
    }
  }
  return parts
}

function unique<T extends { id: string }>(items: T[], path: string, report: Report): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    if (seen.has(item.id)) {
      report(path, `"${item.id}" is listed twice`)
      return false
    }
    seen.add(item.id)
    return true
  })
}

/** One Dimensions object per layout array, so parsing the same layout again gives identical objects (and no 3D rebuild). */
const dimensionCache = new WeakMap<KeyDef[], Dimensions>()
function dimensionsFor(layout: KeyDef[]): Dimensions {
  let dims = dimensionCache.get(layout)
  if (!dims) {
    dims = computeDimensions(layout)
    dimensionCache.set(layout, dims)
  }
  return dims
}

function parseProduct(
  v: unknown,
  path: string,
  report: Report,
  library: Library,
  storeParts: Record<PartId, PartInfo>,
): ResolvedProduct | null {
  const r = rec(v, path, report)
  if (!r) return null

  const productId = id(r.id, `${path}.id`, report, { required: true })
  const name = text(r.name, `${path}.name`, report, { required: true, max: 80 })
  const layoutId = r.layout
  if (!isLayoutId(layoutId)) report(`${path}.layout`, `should be one of ${LAYOUT_IDS.join(', ')}`)
  const isoEnter = bool(r.isoEnter, `${path}.isoEnter`, report, false)

  const switches = unique(parseSwitches(r.switches, `${path}.switches`, report, library), `${path}.switches`, report)
  const keycapSets = unique(
    parseKeycapSets(r.keycapSets, `${path}.keycapSets`, report, library),
    `${path}.keycapSets`,
    report,
  )
  const partChoices = parseProductPartChoices(r.partChoices, `${path}.partChoices`, report, library)
  const caseColors = parseCaseColors(r.caseColors, `${path}.caseColors`, report)
  const allowCustom = bool(r.allowCustomCaseColor, `${path}.allowCustomCaseColor`, report, true)
  if (!switches.length || !keycapSets.length || !caseColors.length) {
    if (!switches.length) report(`${path}.switches`, 'needs at least one valid switch')
    if (!keycapSets.length) report(`${path}.keycapSets`, 'needs at least one valid keycap set')
    if (!caseColors.length) report(`${path}.caseColors`, 'needs at least one valid colour')
  }

  // Everything below is checked even when something above was wrong, so a store sees all of its
  // mistakes at once instead of fixing them one reload at a time.

  // Defaults: the first of each list unless the store picks one.
  const d = rec(r.defaults, `${path}.defaults`, report, true) ?? {}
  const pick = (key: string, ids: string[]): string => {
    const wanted = text(d[key], `${path}.defaults.${key}`, report)
    if (wanted === undefined || ids.length === 0) return ids[0]
    if (!ids.includes(wanted)) {
      report(`${path}.defaults.${key}`, `"${wanted}" is not in this product's list. Choose one of: ${ids.join(', ')}`)
      return ids[0]
    }
    return wanted
  }
  const switchId = pick('switch', switches.map((s) => s.id))
  const keycapSetId = pick('caps', keycapSets.map((s) => s.id))
  const defaultCase = hex(d.case, `${path}.defaults.case`, report) ?? caseColors[0]?.hex
  if (defaultCase && !allowCustom && caseColors.length > 0 && !caseColors.some((c) => c.hex === defaultCase)) {
    report(`${path}.defaults.case`, `${defaultCase} is not one of this product's case colours`)
  }

  // The starting version of each part the keyboard offers: the store's pick, else the first.
  const dp = rec(d.parts, `${path}.defaults.parts`, report, true) ?? {}
  for (const key of Object.keys(dp)) {
    if (!CUSTOM_PART_IDS.includes(key as CustomPartId)) {
      report(`${path}.defaults.parts.${key}`, `is not a part with choices. Parts: ${CUSTOM_PART_IDS.join(', ')}`)
    }
  }
  const defaultParts: PartSelection = {}
  for (const part of CUSTOM_PART_IDS) {
    const offered = partChoices[part]
    if (!offered) {
      if (dp[part] !== undefined) report(`${path}.defaults.parts.${part}`, `is set but this keyboard offers no ${CUSTOM_PART_LABELS[part].toLowerCase()} choices`)
      continue
    }
    const wanted = text(dp[part], `${path}.defaults.parts.${part}`, report)
    if (wanted !== undefined && !offered.some((c) => c.id === wanted)) {
      report(`${path}.defaults.parts.${part}`, `"${wanted}" is not offered here. Choose one of: ${offered.map((c) => c.id).join(', ')}`)
    }
    defaultParts[part] = wanted !== undefined && offered.some((c) => c.id === wanted) ? wanted : offered[0].id
  }

  const tiltDeg = num(r.tiltDeg, `${path}.tiltDeg`, report, 0, 15, 6)
  const finish = rec(r.caseFinish, `${path}.caseFinish`, report, true) ?? {}
  const caseFinish = {
    metalness: num(finish.metalness, `${path}.caseFinish.metalness`, report, 0, 1, 0.35),
    roughness: num(finish.roughness, `${path}.caseFinish.roughness`, report, 0, 1, 0.45),
  }
  const buy = parseBuy(r.buy, `${path}.buy`, report)
  const parts = parseParts(r.partText, `${path}.partText`, report, storeParts)

  if (!productId || !name || !isLayoutId(layoutId) || !switches.length || !keycapSets.length || !caseColors.length) {
    return null
  }

  const layout = getLayout(layoutId, isoEnter)
  return {
    id: productId,
    name,
    layoutId,
    isoEnter,
    layout,
    dims: dimensionsFor(layout),
    tiltDeg,
    caseFinish,
    caseColors,
    allowCustomCaseColor: allowCustom,
    switches,
    keycapSets,
    partChoices,
    defaults: { switchId, keycapSetId, caseColor: defaultCase ?? caseColors[0].hex, parts: defaultParts },
    buy,
    parts,
  }
}

/** Check a store config and turn it into ready-to-use products, or return every problem found. */
export function parseStore(raw: unknown): ParseResult {
  const errors: string[] = []
  const report: Report = (path, message) => errors.push(`${path} ${message}`)

  const root = rec(raw, 'The settings file', report)
  if (!root) return { ok: false, errors }
  if (root.version !== CONFIG_VERSION) report('version', `should be ${CONFIG_VERSION} (this is the settings format number)`)

  const brand = parseBrand(root.brand, report)
  const sounds = parseSounds(root.sounds, report)
  const library = parseLibrary(root.library, report)
  const storeParts = parseParts(root.partText, 'partText', report)

  const productList = list(root.products, 'products', report, MAX_PRODUCTS)
  if (root.products === undefined) report('products', 'is required: list at least one keyboard')
  const products: ResolvedProduct[] = []
  productList?.forEach((entry, i) => {
    const product = parseProduct(entry, `products[${i}]`, report, library, storeParts)
    if (product) products.push(product)
  })
  const seen = new Set<string>()
  for (const p of products) {
    if (seen.has(p.id)) report('products', `the id "${p.id}" is used by more than one keyboard`)
    seen.add(p.id)
  }

  if (errors.length > 0 || products.length === 0) return { ok: false, errors }
  return { ok: true, store: { brand, sounds, products } }
}
