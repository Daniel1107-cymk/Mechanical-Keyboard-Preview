import { useEffect, useState } from 'react'
import App from './App'
import { loadStore, wantsRemoteStore, type ShowcaseInfo } from './config/loadStore'
import { useBuildStore } from './store/useBuildStore'
import { ShowcaseBar } from './ui/ShowcaseBar'

/** Shown when a store's settings couldn't be used and the demo is shown instead. */
function ConfigNotice({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div
      role="alert"
      className="fixed inset-x-3 top-3 z-[70] mx-auto flex max-w-xl items-start gap-3 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 shadow-lg ring-1 ring-amber-900/15"
    >
      <p className="flex-1">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="-mr-1 -mt-1 rounded-full p-1.5 text-amber-800 hover:bg-amber-900/10"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

/**
 * Loads the store's settings before showing the app. With no `?config=` or `?store=` in the link, the
 * built-in demo is already in place and nothing has to be fetched.
 */
export default function Root() {
  const [ready, setReady] = useState(() => !wantsRemoteStore())
  const [notice, setNotice] = useState<string | null>(null)
  const [showcase, setShowcase] = useState<ShowcaseInfo | null>(null)

  useEffect(() => {
    if (ready) return
    let cancelled = false
    void loadStore().then((result) => {
      if (cancelled) return
      useBuildStore.getState().loadStore(result.store)
      setNotice(result.notice)
      setShowcase(result.showcase)
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [ready])

  if (!ready) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="rounded-full bg-white/85 px-4 py-2 text-sm text-stone-600 shadow-sm ring-1 ring-stone-900/5">
          Loading the showcase…
        </p>
      </div>
    )
  }

  return (
    <>
      <App />
      {showcase && <ShowcaseBar showcase={showcase} />}
      {notice && <ConfigNotice message={notice} onDismiss={() => setNotice(null)} />}
    </>
  )
}
