import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

/** Opens the single-switch close-up. */
export function SwitchCloseUpButton({ variant = 'panel' }: { variant?: 'panel' | 'inline' }) {
  const setCutawayOpen = useBuildStore((s) => s.setCutawayOpen)
  const base = 'flex items-center gap-2 text-xs font-medium transition-colors'
  const look =
    variant === 'panel'
      ? 'rounded-2xl bg-white/75 px-4 py-2.5 text-stone-800 shadow-sm ring-1 ring-stone-900/5 backdrop-blur hover:bg-white'
      : 'mt-4 w-full justify-center rounded-xl bg-accent px-3 py-2 text-accent-fg hover:bg-accent/85'

  return (
    <button type="button" onClick={() => setCutawayOpen(true)} onPointerUp={blurAfterClick} className={`${base} ${look}`}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
        <rect x="5" y="9" width="14" height="11" rx="2" />
        <path d="M10 9V4h4v5M9 14h6" strokeLinecap="round" />
      </svg>
      See how a switch works
    </button>
  )
}
