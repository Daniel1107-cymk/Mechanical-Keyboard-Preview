import { useState } from 'react'
import type { ShowcaseInfo } from '../config/loadStore'
import { signIn, useSession } from '../lib/auth'
import { supabase } from '../lib/supabase'

/** "By @maker" under a published showcase, with a way to report it. */
export function ShowcaseBar({ showcase }: { showcase: ShowcaseInfo }) {
  const session = useSession()
  const [state, setState] = useState<'idle' | 'asking' | 'sent' | 'error'>('idle')
  const [reason, setReason] = useState('')

  const send = async () => {
    const { error } = await supabase!.from('reports').insert({ showcase_id: showcase.id, reason: reason.trim() })
    // A second report from the same person is rejected by the database; to them it is still reported.
    setState(error && error.code !== '23505' ? 'error' : 'sent')
  }

  return (
    <div className="fixed bottom-3 left-3 z-40 max-w-xs rounded-xl bg-white/85 px-3 py-2 text-xs text-stone-600 shadow-sm ring-1 ring-stone-900/5 backdrop-blur">
      <p>
        <span className="font-medium text-stone-800">{showcase.title}</span> by @{showcase.author}
        {state === 'idle' && (
          <>
            {' · '}
            <button type="button" className="underline" onClick={() => setState('asking')}>
              Report
            </button>
          </>
        )}
      </p>
      {state === 'asking' &&
        (session ? (
          <div className="mt-2 space-y-2">
            <textarea
              aria-label="What is wrong with this showcase?"
              maxLength={500}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="What is wrong with it? (optional)"
              className="w-full rounded-lg bg-white p-2 text-xs ring-1 ring-stone-900/15"
            />
            <div className="flex gap-2">
              <button type="button" className="rounded-lg bg-stone-800 px-2.5 py-1 text-white" onClick={send}>
                Send report
              </button>
              <button type="button" className="underline" onClick={() => setState('idle')}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-2">
            Sign in to report:{' '}
            <button type="button" className="underline" onClick={() => signIn('github')}>
              GitHub
            </button>{' '}
            ·{' '}
            <button type="button" className="underline" onClick={() => signIn('google')}>
              Google
            </button>
          </p>
        ))}
      {state === 'sent' && <p className="mt-1">Thanks, it has been reported.</p>}
      {state === 'error' && <p className="mt-1 text-red-700">Couldn't send the report. Try again later.</p>}
    </div>
  )
}
