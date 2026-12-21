import { useCallback, useEffect, useRef, useState } from 'react'
import type { ShowcaseSummary } from '../config/summary'
import { supabase } from '../lib/supabase'
import { SiteNav } from '../ui/SiteNav'

interface Card {
  slug: string
  title: string
  description: string
  summary: unknown
  created_at: string
  profiles: { handle: string } | null
}

type SummaryKeyboard = ShowcaseSummary['keyboards'][number]

const PAGE = 24
const LAYOUT_LABEL: Record<string, string> = { '60': '60%', '65': '65%', '75': '75%', tkl: 'TKL', full: 'Full size' }

/** The card's keyboards. A summary can be written straight to the database, so anything malformed is skipped instead of breaking the page. */
function keyboardsOf(summary: unknown): SummaryKeyboard[] {
  const list = (summary as { keyboards?: unknown } | null)?.keyboards
  if (!Array.isArray(list)) return []
  return list.filter(
    (k): k is SummaryKeyboard =>
      typeof k?.name === 'string' && typeof k.layout === 'string' && typeof k.caseColor === 'string',
  )
}

export function Gallery() {
  const [cards, setCards] = useState<Card[]>([])
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const latest = useRef(0)

  // Wait for the person to stop typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  const load = useCallback(
    /** The newest showcases, or with `before` the ones published before that time (the next page). */
    async (before?: string) => {
      if (!supabase) return
      const request = ++latest.current
      setLoading(true)
      setError(null)
      let q = supabase
        .from('showcases')
        .select('slug, title, description, summary, created_at, profiles(handle)')
        .eq('hidden', false)
        .order('created_at', { ascending: false })
        .limit(PAGE)
      // Paging by time rather than position, so a showcase published meanwhile can't repeat or skip a card.
      if (before) q = q.lt('created_at', before)
      // % and _ are wildcards in a LIKE search; searching for them literally is not useful.
      if (search) q = q.ilike('title', `%${search.replace(/[%_\\]/g, '')}%`)
      const { data, error: failed } = await q
      if (request !== latest.current) return // a newer search answered, or will
      setLoading(false)
      if (failed) return setError(failed.message)
      const rows = (data ?? []) as unknown as Card[]
      setCards((prev) => (before ? [...prev, ...rows] : rows))
      setMore(rows.length === PAGE)
    },
    [search],
  )

  useEffect(() => void load(), [load])

  return (
    <div className="h-full overflow-y-auto text-stone-900">
      <header className="mx-auto max-w-5xl px-4 pt-4">
        <SiteNav current="gallery" />
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Keyboards from the community</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-600">
          Mechanical keyboard builds from the community. Open one to take it apart in 3D, change its switches and hear how
          it sounds.
        </p>
        {!supabase ? (
          <p className="mt-8 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            This site isn't connected to the community yet, so there is nothing to list. See docs/community.md.
          </p>
        ) : (
          <>
            <input
              type="search"
              aria-label="Search showcases"
              placeholder="Search by name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="mt-6 w-full max-w-sm rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-stone-900/15 outline-none focus:ring-2 focus:ring-accent"
            />
            {error && <p className="mt-4 text-sm text-red-700">Couldn't load showcases: {error}</p>}
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((c) => (
                <li key={c.slug}>
                  <a
                    href={`view?s=${encodeURIComponent(c.slug)}`}
                    className="block h-full rounded-2xl bg-white/80 p-5 ring-1 ring-stone-900/5 transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
                  >
                    <h2 className="font-semibold">{c.title}</h2>
                    <p className="mt-0.5 truncate text-xs text-stone-500">by @{c.profiles?.handle ?? 'someone'}</p>
                    {c.description && <p className="mt-3 line-clamp-3 text-sm text-stone-600">{c.description}</p>}
                    <ul className="mt-4 space-y-1.5 border-t border-stone-900/10 pt-3">
                      {keyboardsOf(c.summary).map((k, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-stone-700">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-stone-900/20"
                            style={{ background: /^#[0-9a-f]{6}$/i.test(k.caseColor) ? k.caseColor : '#ccc' }}
                          />
                          <span className="truncate">{k.name}</span>
                          <span className="ml-auto shrink-0 text-stone-500">{LAYOUT_LABEL[k.layout] ?? k.layout}</span>
                        </li>
                      ))}
                    </ul>
                  </a>
                </li>
              ))}
            </ul>
            {!loading && !error && cards.length === 0 && (
              <p className="mt-8 text-sm text-stone-600">{search ? 'No showcases match that.' : 'No showcases yet. Be the first.'}</p>
            )}
            {more && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void load(cards.at(-1)?.created_at)}
                className="mt-6 rounded-lg bg-stone-900/5 px-4 py-2 text-sm font-medium hover:bg-stone-900/10 disabled:opacity-50"
              >
                {loading ? 'Loading…' : 'Show more'}
              </button>
            )}
          </>
        )}
        <p className="mt-12 text-xs text-stone-500">
          <a className="underline" href="rules">Rules and privacy</a>
        </p>
      </main>
    </div>
  )
}
