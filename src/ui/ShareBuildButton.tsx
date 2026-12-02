import { useEffect, useState } from 'react'
import { buildToUrl } from '../store/buildUrl'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

type Status = 'idle' | 'copied' | 'failed'

/** Older copy method, for browsers that block the Clipboard API (e.g. without page focus). */
function copyWithSelection(text: string): boolean {
  const field = document.createElement('textarea')
  field.value = text
  field.setAttribute('readonly', '')
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.appendChild(field)
  field.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  field.remove()
  return ok
}

/** Copies a link that opens this exact build. */
export function ShareBuildButton() {
  const [status, setStatus] = useState<Status>('idle')

  useEffect(() => {
    if (status === 'idle') return
    const t = setTimeout(() => setStatus('idle'), 2200)
    return () => clearTimeout(t)
  }, [status])

  const copy = async () => {
    const url = buildToUrl(useBuildStore.getState())
    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus(copyWithSelection(url) ? 'copied' : 'failed')
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={copy}
        onPointerUp={blurAfterClick}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900/5 px-3 py-2 text-xs font-medium text-stone-800 transition-colors hover:bg-stone-900/10"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <path d="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1 1M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1-1" strokeLinecap="round" />
        </svg>
        {status === 'copied' ? 'Link copied' : 'Copy link to this build'}
      </button>
      <p aria-live="polite" className="mt-1 text-center text-[11px] text-stone-500 empty:hidden">
        {status === 'failed' ? "Couldn't copy. The address bar has the same link." : ''}
      </p>
    </div>
  )
}
