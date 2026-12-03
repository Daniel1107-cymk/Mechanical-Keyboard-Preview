import { useProduct } from '../config/hooks'
import { EXPLODED_THRESHOLD, useBuildStore } from '../store/useBuildStore'
import { SwitchCloseUpButton } from './SwitchCloseUpButton'

/** Details about the selected part, or a hint on how to pick one. */
export function PartInfoCard() {
  const { parts } = useProduct()
  const selectedPart = useBuildStore((s) => s.selectedPart)
  const apart = useBuildStore((s) => s.explode > EXPLODED_THRESHOLD)
  const selectPart = useBuildStore((s) => s.selectPart)

  if (!apart) return null

  if (!selectedPart) {
    return (
      <p className="rounded-2xl bg-white/60 px-4 py-3 text-xs leading-relaxed text-stone-600 ring-1 ring-stone-900/5 backdrop-blur">
        Click any part, or its label, to see what it does.
      </p>
    )
  }

  const part = parts[selectedPart]
  return (
    <article
      aria-live="polite"
      className="max-h-[40vh] overflow-y-auto sm:max-h-[min(28rem,calc(100vh-14rem))] rounded-2xl bg-white/85 p-4 shadow-sm ring-1 ring-stone-900/5 backdrop-blur"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-stone-900">{part.name}</h2>
          <p className="mt-0.5 text-sm text-stone-500">{part.tagline}</p>
        </div>
        <button
          type="button"
          onClick={() => selectPart(null)}
          aria-label="Close part details"
          className="-mr-1 -mt-1 rounded-full p-1.5 text-stone-500 hover:bg-stone-900/5 hover:text-stone-800"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <p className="mt-3 text-sm leading-relaxed text-stone-700">{part.description}</p>

      <h3 className="mt-4 text-xs font-medium uppercase tracking-wide text-stone-500">Common materials</h3>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {part.materials.map((m) => (
          <li key={m} className="rounded-md bg-stone-900/5 px-2 py-1 text-xs text-stone-700">
            {m}
          </li>
        ))}
      </ul>

      <h3 className="mt-4 text-xs font-medium uppercase tracking-wide text-stone-500">Effect on sound and feel</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-stone-700">{part.soundFeel}</p>

      {selectedPart === 'switches' && <SwitchCloseUpButton variant="inline" />}

      <p className="mt-4 text-[11px] text-stone-400">Press Esc or click empty space to close.</p>
    </article>
  )
}
