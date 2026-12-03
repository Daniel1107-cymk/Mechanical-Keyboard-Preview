import { usePartChoice, useProduct } from '../config/hooks'
import { CUSTOM_PART_IDS, CUSTOM_PART_LABELS, type CustomPartId } from '../data/partChoices'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

/** Pick between the store's versions of one part (e.g. a brass or an aluminium plate), with a note on the chosen one. */
export function PartChoicePicker({ part }: { part: CustomPartId }) {
  const choices = useProduct().partChoices[part] ?? []
  const chosen = usePartChoice(part)
  const setPartChoice = useBuildStore((s) => s.setPartChoice)

  return (
    <>
      <div role="radiogroup" aria-label={CUSTOM_PART_LABELS[part]} className="mt-2 grid grid-cols-2 gap-1.5">
        {choices.map((c) => {
          const selected = c.id === chosen?.id
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPartChoice(part, c.id)}
              onPointerUp={blurAfterClick}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                selected ? 'bg-accent text-accent-fg' : 'bg-stone-900/5 text-stone-700 hover:bg-stone-900/10'
              }`}
            >
              {c.color && (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ backgroundColor: c.color }} />
              )}
              {c.name}
            </button>
          )
        })}
      </div>
      {chosen?.description && <p className="mt-2 text-xs leading-relaxed text-stone-600">{chosen.description}</p>}
    </>
  )
}

/** The names of the parts this keyboard offers a real choice of (two or more versions). */
export function useChoosableParts(): CustomPartId[] {
  const { partChoices } = useProduct()
  return CUSTOM_PART_IDS.filter((part) => (partChoices[part]?.length ?? 0) > 1)
}
