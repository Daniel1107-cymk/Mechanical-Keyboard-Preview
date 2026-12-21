import { useCallback, useEffect, useState } from 'react'
import { summarize } from '../config/summary'
import { signIn, signOut, useSession } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { ParseResult } from '../config/schema'
import type { Raw } from './draft'
import { Button, Section } from './fields'

/** The published showcase the editor is changing, if any. */
export interface Linked {
  id: string
  slug: string
}

interface Mine {
  id: string
  slug: string
  title: string
  hidden: boolean
}

interface Props {
  raw: Raw
  result: ParseResult
  linked: Linked | null
  /** Replace what is being edited with a showcase's settings and remember which one it is. */
  onOpen: (config: Raw, link: Linked) => void
  onLink: (link: Linked | null) => void
}

const slugBase = (title: string) =>
  title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'showcase'

const viewUrl = (slug: string) => new URL(`view?s=${encodeURIComponent(slug)}`, window.location.href).toString()

export function PublishPanel({ raw, result, linked, onOpen, onLink }: Props) {
  const session = useSession()
  const [mine, setMine] = useState<Mine[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [published, setPublished] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase || !session) return setMine([])
    const { data } = await supabase
      .from('showcases')
      .select('id, slug, title, hidden')
      .eq('owner', session.user.id)
      .order('created_at', { ascending: false })
    setMine((data ?? []) as Mine[])
  }, [session])
  useEffect(() => void refresh(), [refresh])

  if (!supabase) {
    return (
      <Section title="Publish" hint="Share your showcase with the community.">
        <p className="text-sm text-stone-600">
          This site isn't connected to the community yet. You can still download your file from the top bar. See
          docs/community.md to connect it.
        </p>
      </Section>
    )
  }

  if (!session) {
    return (
      <Section title="Publish" hint="Sign in to publish. Your work stays in this browser until you do.">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void signIn('github')}>Sign in with GitHub</Button>
          <Button onClick={() => void signIn('google')}>Sign in with Google</Button>
        </div>
      </Section>
    )
  }

  const publish = async (asNew: boolean) => {
    if (!result.ok) return
    const { brand } = result.store
    const fields = { title: brand.name, description: brand.description ?? '', config: raw, summary: summarize(result.store) }
    setBusy(true)
    setMessage(null)
    try {
      if (linked && !asNew) {
        const { data, error } = await supabase!.from('showcases').update(fields).eq('id', linked.id).select('id')
        if (error) throw error
        if (!data?.length) throw new Error("That showcase isn't yours to change, or it was deleted.")
        setPublished(linked.slug)
      } else {
        for (let attempt = 0; ; attempt++) {
          const slug = `${slugBase(brand.name)}-${Math.random().toString(36).slice(2, 6)}`
          const { data, error } = await supabase!.from('showcases').insert({ ...fields, slug }).select('id, slug').single()
          if (!error) {
            onLink(data)
            setPublished(data.slug)
            break
          }
          if (error.code !== '23505' || attempt >= 3) throw error // 23505: that address was taken, try another
        }
      }
      await refresh()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : (err as { message?: string }).message ?? 'Publishing failed.')
    } finally {
      setBusy(false)
    }
  }

  const open = async (m: Mine) => {
    const { data, error } = await supabase!.from('showcases').select('config').eq('id', m.id).single()
    if (error || !data) return setMessage(error?.message ?? 'Could not open it.')
    onOpen(data.config as Raw, { id: m.id, slug: m.slug })
  }

  const remove = async (m: Mine) => {
    if (!window.confirm(`Delete "${m.title}" for good? Its link will stop working.`)) return
    const { error } = await supabase!.from('showcases').delete().eq('id', m.id)
    if (error) return setMessage(error.message)
    if (linked?.id === m.id) onLink(null)
    await refresh()
  }

  return (
    <div className="space-y-4">
      <Section title="Publish" hint="Anyone can see a published showcase and its link. You can change or delete it later.">
        <p className="text-xs text-stone-600">
          Signed in as {session.user.user_metadata?.user_name ?? session.user.user_metadata?.name ?? 'you'}.{' '}
          <button type="button" className="underline" onClick={() => void signOut()}>
            Sign out
          </button>
        </p>
        {!result.ok && <p className="text-xs text-amber-800">Fix the problems under the preview first.</p>}
        <p className="text-xs text-stone-500">
          By publishing you agree to the{' '}
          <a className="underline" href="rules" target="_blank" rel="noreferrer">
            rules and privacy
          </a>
          .
        </p>
        <div className="flex flex-wrap gap-2">
          <Button primary disabled={!result.ok || busy} onClick={() => void publish(false)}>
            {linked ? 'Publish changes' : 'Publish'}
          </Button>
          {linked && (
            <Button disabled={!result.ok || busy} onClick={() => void publish(true)}>
              Publish as a new showcase
            </Button>
          )}
          {linked && <Button onClick={() => onLink(null)}>Stop editing this one</Button>}
        </div>
        {linked && <p className="text-xs text-stone-500">Editing the published showcase "{linked.slug}".</p>}
        {published && (
          <p className="break-all text-xs text-emerald-800" role="status">
            Published: <a className="underline" href={viewUrl(published)} target="_blank" rel="noreferrer">{viewUrl(published)}</a>
          </p>
        )}
        {message && <p className="text-xs text-red-700" role="alert">{message}</p>}
      </Section>

      <Section title="Your showcases">
        {mine.length === 0 && <p className="text-sm text-stone-600">Nothing published yet.</p>}
        <ul className="space-y-2">
          {mine.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-2 ring-1 ring-stone-900/10">
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.title}</span>
              {m.hidden && <span className="text-xs text-amber-800">taken down</span>}
              <a className="text-xs underline" href={viewUrl(m.slug)} target="_blank" rel="noreferrer">
                View
              </a>
              <Button onClick={() => void open(m)}>Edit</Button>
              <Button onClick={() => void remove(m)}>Delete</Button>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}
