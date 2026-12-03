import demoJson from './demo.json'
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

type Source = { kind: 'demo' } | { kind: 'url'; url: string } | { kind: 'invalid'; reason: string }

/**
 * Other sites whose settings files may be loaded with ?config=, set when building the site
 * (VITE_ALLOWED_CONFIG_ORIGINS=https://cdn.example.com,https://other.example.com).
 * Without this, anyone could send a link that makes this site show their own keyboards and buy links.
 */
const ALLOWED_CONFIG_ORIGINS = String(import.meta.env.VITE_ALLOWED_CONFIG_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

/** Settings files may come from this site, from development builds, or from allow-listed origins. */
const isConfigOriginAllowed = (url: URL) =>
  import.meta.env.DEV || url.origin === window.location.origin || ALLOWED_CONFIG_ORIGINS.includes(url.origin)

/**
 * Where the settings should come from, based on the page address:
 *   ?store=acme                       /stores/acme.json from this site
 *   ?config=/stores/acme.json         a settings file from this site (or an allow-listed origin)
 * With neither, the built-in demo is used.
 */
export function requestedSource(search = window.location.search): Source {
  const params = new URLSearchParams(search)
  const config = params.get('config')
  if (config) {
    let url: URL
    try {
      url = new URL(config, window.location.href)
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('not a web address')
    } catch {
      return { kind: 'invalid', reason: `"${config}" is not a valid address for the settings file` }
    }
    if (!isConfigOriginAllowed(url)) {
      return { kind: 'invalid', reason: `settings files from ${url.origin} aren't allowed on this site (use ?store=<name> instead)` }
    }
    return { kind: 'url', url: url.toString() }
  }
  const slug = params.get('store')
  if (slug) {
    if (!SLUG_PATTERN.test(slug)) return { kind: 'invalid', reason: `"${slug}" is not a valid store name` }
    if (slug === 'demo') return { kind: 'demo' }
    return { kind: 'url', url: `${import.meta.env.BASE_URL}stores/${slug}.json` }
  }
  return { kind: 'demo' }
}

export const wantsRemoteStore = () => requestedSource().kind !== 'demo'

export interface LoadedStore {
  store: ResolvedStore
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
  notice: `Couldn't use the store settings: ${reason}. Showing the demo instead.`,
})

/** Load the settings the page address asks for, or the demo. Never throws. */
export async function loadStore(): Promise<LoadedStore> {
  const source = requestedSource()
  if (source.kind === 'demo') return { store: DEMO_STORE, notice: null }
  if (source.kind === 'invalid') return fallback(source.reason)

  let raw: unknown
  try {
    raw = await fetchJson(source.url)
  } catch (err) {
    return fallback(`${err instanceof Error ? err.message : 'it could not be loaded'} (${source.url})`)
  }

  const result = parseStore(raw)
  if (result.ok) return { store: result.store, notice: null }
  console.warn(`[store settings] ${source.url} has ${result.errors.length} problem(s):\n- ${result.errors.join('\n- ')}`)
  const shown = result.errors.slice(0, MAX_ERRORS_SHOWN)
  const more = result.errors.length - shown.length
  return fallback(`${shown.join('; ')}${more > 0 ? `; and ${more} more` : ''}`)
}
