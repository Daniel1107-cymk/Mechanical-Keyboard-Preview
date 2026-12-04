export type Step = 'showcase' | 'keyboards' | 'parts' | 'wording' | 'publish' | 'json'

const STEPS: { id: Exclude<Step, 'json'>; label: string; optional?: boolean }[] = [
  { id: 'showcase', label: 'Showcase' },
  { id: 'keyboards', label: 'Keyboards' },
  { id: 'parts', label: 'Own parts', optional: true },
  { id: 'wording', label: 'Wording', optional: true },
  { id: 'publish', label: 'Publish' },
]

export const stepIds = STEPS.map((s) => s.id)

/** Which step an error message belongs to, going by the start of its field path. */
export function stepOfError(message: string): Step {
  if (message.startsWith('brand')) return 'showcase'
  if (message.startsWith('library')) return 'parts'
  if (message.startsWith('partText') || /^products\[\d+\]\.partText/.test(message)) return 'wording'
  return 'keyboards'
}

interface Props {
  current: Step
  errors: string[]
  onSelect: (step: Step) => void
}

/** The path through the editor: numbered, in the order a newcomer needs, with a dot where something needs fixing. */
export function Steps({ current, errors, onSelect }: Props) {
  const withProblems = new Set(errors.map(stepOfError))
  return (
    <nav aria-label="Steps" className="-mx-1 mb-3 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ol className="flex min-w-max gap-1 text-xs">
        {STEPS.map((s, i) => (
          <li key={s.id} className="flex-1">
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              aria-current={current === s.id ? 'step' : undefined}
              className="flex w-full flex-col items-start gap-0.5 rounded-lg px-2.5 py-1.5 text-left text-stone-600 hover:bg-stone-900/5 aria-[current=step]:bg-white aria-[current=step]:text-stone-900 aria-[current=step]:shadow-sm"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap font-medium">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-stone-900/10 text-[10px]">{i + 1}</span>
                {s.label}
                {withProblems.has(s.id) && (
                  <span role="img" aria-label="needs fixing" className="h-1.5 w-1.5 rounded-full bg-red-600" />
                )}
              </span>
              {s.optional && <span className="pl-[22px] text-[11px] text-stone-500">optional</span>}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** The previous and next step, for the buttons at the bottom of each step. */
export function neighbours(step: Step): { prev?: { id: Step; label: string }; next?: { id: Step; label: string } } {
  const i = STEPS.findIndex((s) => s.id === step)
  if (i < 0) return {}
  return { prev: STEPS[i - 1], next: STEPS[i + 1] }
}
