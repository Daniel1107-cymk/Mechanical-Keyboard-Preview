import demoJson from './demo.json'
import { supabase } from '../lib/supabase'
import { parseStore, type ResolvedStore } from './schema'

const FETCH_TIMEOUT_MS = 8000
const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/i
const MAX_ERRORS_SHOWN = 5

function bundledDemo(): ResolvedStore {
  const result = parseStore(demoJson)
  if (!result.ok) throw new Error(`The built-in demo settings are invalid: ${result.errors.join('; ')}`)
  return result.store
}

/** The built-in demo store (a single tenkeyless keyboard). Also the fallback when a store's file can't be used. */
export const DEMO_STORE: ResolvedStore = bundledDemo()

type Source =
  | { kind: 'demo' }
  | { kind: 'file'; url: string }
  | { kind: 'showcase'; slug: string }
  | { kind: 'invalid'; reason: string }

/**
 * Where the settings should come from, based on the page address:
 *   ?s=my-showcase    a published community showcase
 *   ?store=example    /stores/example.json, a sample file bundled with this site
 * With neither, the built-in demo is used.
 */
export function requestedSource(search = window.location.search): Source {
  const params = new URLSearchParams(search)
  const showcase = params.get('s')
  if (showcase) {
    return SLUG_PATTERN.test(showcase) ? { kind: 'showcase', slug: showcase } : { kind: 'invalid', reason: `"${showcase}" is not a valid showcase address` }
  }
  const slug = params.get('store')
  if (slug) {
    if (!SLUG_PATTERN.test(slug)) return { kind: 'invalid', reason: `"${slug}" is not a valid sample name` }
    if (slug === 'demo') return { kind: 'demo' }
    return { kind: 'file', url: `${import.meta.env.BASE_URL}stores/${slug}.json` }
  }
  return { kind: 'demo' }
}

export const wantsRemoteStore = () => requestedSource().kind !== 'demo'

/** Who made a published showcase, and the id that reports refer to. */
export interface ShowcaseInfo {
  id: string
  title: string
  author: string
}

export interface LoadedStore {
  store: ResolvedStore
  /** Set when the settings came from a published showcase. */
  showcase: ShowcaseInfo | null
  /** Set when the requested settings couldn't be used and the demo is shown instead. */
  notice: string | null
}

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`the server answered ${res.status}`)
    try {
      return JSON.parse(await res.text())
    } catch {
      throw new Error("the file isn't valid settings JSON")
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw new Error('it took too long to load')
    // fetch() only says "Failed to fetch" for a wrong address, being offline, or a site that blocks other sites.
    if (err instanceof TypeError) throw new Error("it couldn't be reached. Check the address, and that the host allows other sites to read it")
    throw err
  } finally {
    clearTimeout(timer)
  }
}

const fallback = (reason: string): LoadedStore => ({
  store: DEMO_STORE,
  showcase: null,
  notice: `Couldn't open this: ${reason}. Showing the demo instead.`,
})

async function fetchShowcase(slug: string): Promise<{ raw: unknown; info: ShowcaseInfo }> {
  if (!supabase) throw new Error('this site is not connected to the community yet')
  const { data, error } = await supabase
    .from('showcases')
    .select('id, title, config, profiles(handle)')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error('no showcase has this address, or it was taken down')
  const author = (data.profiles as { handle?: string } | null)?.handle ?? 'someone'
  return { raw: data.config, info: { id: data.id, title: data.title, author } }
}

/** Load the settings the page address asks for, or the demo. Never throws. */
export async function loadStore(): Promise<LoadedStore> {
  const source = requestedSource()
  if (source.kind === 'demo') return { store: DEMO_STORE, showcase: null, notice: null }
  if (source.kind === 'invalid') return fallback(source.reason)

  let raw: unknown
  let showcase: ShowcaseInfo | null = null
  const where = source.kind === 'file' ? source.url : source.slug
  try {
    if (source.kind === 'file') raw = await fetchJson(source.url)
    else {
      const found = await fetchShowcase(source.slug)
      raw = found.raw
      showcase = found.info
    }
  } catch (err) {
    return fallback(`${err instanceof Error ? err.message : 'it could not be loaded'} (${where})`)
  }

  const result = parseStore(raw)
  if (result.ok) return { store: result.store, showcase, notice: null }
  console.warn(`[settings] ${where} has ${result.errors.length} problem(s):\n- ${result.errors.join('\n- ')}`)
  const shown = result.errors.slice(0, MAX_ERRORS_SHOWN)
  const more = result.errors.length - shown.length
  return fallback(`${shown.join('; ')}${more > 0 ? `; and ${more} more` : ''}`)
}
