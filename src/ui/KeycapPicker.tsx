import { useProduct } from '../config/hooks'
import type { KeycapSet } from '../data/keycapSets'
import type { KeyRole } from '../data/layouts/types'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

/** Three tiny keycaps showing a set's alpha, modifier and accent colours. */
function SetPreview({ set }: { set: KeycapSet }) {
  const keys: [KeyRole, string][] = [
    ['alpha', 'A'],
    ['mod', '⇧'],
    ['accent', '↵'],
  ]
  return (
    <span className="flex gap-0.5" aria-hidden>
      {keys.map(([role, glyph]) => (
        <span
          key={role}
          className="flex h-4 w-4 items-center justify-center rounded-[3px] text-[8px] font-semibold shadow-[inset_0_-1.5px_0_rgba(0,0,0,0.15)]"
          style={{ backgroundColor: set.colors[role].cap, color: set.colors[role].legend }}
        >
          {glyph}
        </span>
      ))}
    </span>
  )
}

export function KeycapPicker() {
  const { keycapSets } = useProduct()
  const keycapSetId = useBuildStore((s) => s.keycapSetId)
  const setKeycapSet = useBuildStore((s) => s.setKeycapSet)

  return (
    <div role="radiogroup" aria-label="Keycap set" className="mt-2 grid grid-cols-2 gap-1.5">
      {keycapSets.map((set) => {
        const selected = set.id === keycapSetId
        return (
          <button
            key={set.id}
            type="button"
            role="radio"
            aria-checked={selected}
            title={set.name}
            onClick={() => setKeycapSet(set.id)}
            onPointerUp={blurAfterClick}
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
              selected ? 'bg-accent text-accent-fg' : 'bg-stone-900/5 text-stone-700 hover:bg-stone-900/10'
            }`}
          >
            <SetPreview set={set} />
            <span className="truncate">{set.name}</span>
          </button>
        )
      })}
    </div>
  )
}
