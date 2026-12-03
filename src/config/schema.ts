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
const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/i
const HEX_PATTERN = /^#[0-9a-f]{6}$/i
const SWITCH_TYPES: SwitchType[] = ['linear', 'tactile', 'clicky']
const KEY_ROLES: KeyRole[] = ['alpha', 'mod', 'accent']
const PART_IDS = Object.keys(PARTS) as PartId[]
const PLACEHOLDERS = /\{(product|switch|caps|case|build)\}/g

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

function parseSwitches(v: unknown, path: string, report: Report): SwitchDef[] {
  const entries = list(v, path, report, MAX_CHOICES) ?? SWITCHES.slice()
  const out: SwitchDef[] = []
  entries.forEach((entry, i) => {
    const p = `${path}[${i}]`
    if (typeof entry === 'string') {
      const builtin = SWITCHES.find((s) => s.id === entry)
      if (builtin) out.push(builtin)
      else report(p, `"${entry}" is not a built-in switch. Built-in: ${SWITCHES.map((s) => s.id).join(', ')}`)
      return
    }
    const r = rec(entry, p, report)
    if (!r) return
    const switchId = id(r.id, `${p}.id`, report, { required: true })
    const type = r.type
    if (!SWITCH_TYPES.includes(type as SwitchType)) report(`${p}.type`, `should be one of ${SWITCH_TYPES.join(', ')}`)
    const stem = hex(r.stemColor, `${p}.stemColor`, report, { required: true })
    const top = hex(r.topHousingColor, `${p}.topHousingColor`, report) ?? '#2b2b2e'
    const bottom = hex(r.bottomHousingColor, `${p}.bottomHousingColor`, report) ?? top
    const name = text(r.name, `${p}.name`, report, { required: true, max: 60 })
    if (!switchId || !name || !stem || !SWITCH_TYPES.includes(type as SwitchType)) return
    out.push({
      id: switchId,
      name,
      type: type as SwitchType,
      stemColor: stem,
      topHousingColor: top,
      bottomHousingColor: bottom,
      actuationForce: num(r.actuationForce, `${p}.actuationForce`, report, 20, 120, 50),
      soundPack: id(r.soundPack, `${p}.soundPack`, report) ?? switchId,
      description: text(r.description, `${p}.description`, report, { max: 400 }) ?? '',
    })
  })
  return out
}

function parseKeycapSets(v: unknown, path: string, report: Report): KeycapSet[] {
  const entries = list(v, path, report, MAX_CHOICES) ?? KEYCAP_SETS.slice()
  const out: KeycapSet[] = []
  entries.forEach((entry, i) => {
    const p = `${path}[${i}]`
    if (typeof entry === 'string') {
      const builtin = KEYCAP_SETS.find((s) => s.id === entry)
      if (builtin) out.push(builtin)
      else report(p, `"${entry}" is not a built-in keycap set. Built-in: ${KEYCAP_SETS.map((s) => s.id).join(', ')}`)
      return
    }
    const r = rec(entry, p, report)
    if (!r) return
    const setId = id(r.id, `${p}.id`, report, { required: true })
    const name = text(r.name, `${p}.name`, report, { required: true, max: 40 })
    const colors = rec(r.colors, `${p}.colors`, report)
    if (!setId || !name || !colors) return
    const parsed = {} as KeycapSet['colors']
    let valid = true
    for (const role of KEY_ROLES) {
      const c = rec(colors[role], `${p}.colors.${role}`, report)
      const cap = c && hex(c.cap, `${p}.colors.${role}.cap`, report, { required: true })
      const legend = c && hex(c.legend, `${p}.colors.${role}.legend`, report, { required: true })
      if (cap && legend) parsed[role] = { cap, legend }
      else valid = false
    }
    if (valid) out.push({ id: setId, name, colors: parsed })
  })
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

/** The default part text with the store's wording merged over it. */
function parseParts(v: unknown, path: string, report: Report): Record<PartId, PartInfo> {
  const parts = Object.fromEntries(PART_IDS.map((p) => [p, { ...PARTS[p] }])) as Record<PartId, PartInfo>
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

function parseProduct(v: unknown, path: string, report: Report): ResolvedProduct | null {
  const r = rec(v, path, report)
  if (!r) return null

  const productId = id(r.id, `${path}.id`, report, { required: true })
  const name = text(r.name, `${path}.name`, report, { required: true, max: 80 })
  const layoutId = r.layout
  if (!isLayoutId(layoutId)) report(`${path}.layout`, `should be one of ${LAYOUT_IDS.join(', ')}`)
  const isoEnter = bool(r.isoEnter, `${path}.isoEnter`, report, false)

  const switches = unique(parseSwitches(r.switches, `${path}.switches`, report), `${path}.switches`, report)
  const keycapSets = unique(parseKeycapSets(r.keycapSets, `${path}.keycapSets`, report), `${path}.keycapSets`, report)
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

  const tiltDeg = num(r.tiltDeg, `${path}.tiltDeg`, report, 0, 15, 6)
  const finish = rec(r.caseFinish, `${path}.caseFinish`, report, true) ?? {}
  const caseFinish = {
    metalness: num(finish.metalness, `${path}.caseFinish.metalness`, report, 0, 1, 0.35),
    roughness: num(finish.roughness, `${path}.caseFinish.roughness`, report, 0, 1, 0.45),
  }
  const buy = parseBuy(r.buy, `${path}.buy`, report)
  const parts = parseParts(r.partText, `${path}.partText`, report)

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
    defaults: { switchId, keycapSetId, caseColor: defaultCase ?? caseColors[0].hex },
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

  const productList = list(root.products, 'products', report, MAX_PRODUCTS)
  if (root.products === undefined) report('products', 'is required: list at least one keyboard')
  const products: ResolvedProduct[] = []
  productList?.forEach((entry, i) => {
    const product = parseProduct(entry, `products[${i}]`, report)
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
