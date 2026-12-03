import { useState, type ReactNode } from 'react'
import { useCurrentSwitch } from '../config/hooks'
import { CUSTOM_PART_LABELS } from '../data/partChoices'
import { useBuildStore } from '../store/useBuildStore'
import { BuyButton } from './BuyButton'
import { CaseColorPicker } from './CaseColorPicker'
import { KeycapPicker } from './KeycapPicker'
import { PartChoicePicker, useChoosableParts } from './PartChoicePicker'
import { ProductPicker } from './ProductPicker'
import { ShareBuildButton } from './ShareBuildButton'
import { SoundControls, SoundSourceNote } from './SoundControls'
import { SwitchPicker } from './SwitchPicker'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h2 className="text-xs font-medium uppercase tracking-wide text-stone-500">{title}</h2>
      {children}
    </section>
  )
}

/** Open by default on wider screens; on phones it starts folded so the keyboard stays visible. */
const startsOpen = () => typeof window === 'undefined' || window.matchMedia('(min-width: 640px)').matches

/** Sound controls plus the build options: switch, keycaps and case colour. */
export function Customizer() {
  const [open, setOpen] = useState(startsOpen)
  const sw = useCurrentSwitch()
  const hasSeveralProducts = useBuildStore((s) => s.products.length > 1)
  const choosableParts = useChoosableParts()

  return (
    <aside className="w-full rounded-2xl bg-white/75 p-3 shadow-sm ring-1 ring-stone-900/5 backdrop-blur sm:w-72 sm:p-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <SoundControls />
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="customizer-options"
          className="flex shrink-0 items-center gap-1 rounded-lg bg-stone-900/5 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-900/10"
        >
          Customize
          <svg
            viewBox="0 0 24 24"
            className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden
          >
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {/* Outside the foldable options, so it stays within reach on phones. */}
      <BuyButton />

      {/* The scroll area crops its edges, so it reaches 6px into the panel's padding (content stays put
          via matching padding). That leaves room for the selected swatch's ring and hover zoom. */}
      <div
        id="customizer-options"
        hidden={!open}
        // On wide screens the panel stops short of the bottom, leaving room for the typing box under it.
        className="-mx-1.5 max-h-[50vh] overflow-y-auto px-1.5 sm:max-h-[calc(100vh-19rem)]"
      >
        {hasSeveralProducts && (
          <Section title="Keyboard">
            <ProductPicker />
          </Section>
        )}

        <Section title="Switch">
          <SwitchPicker />
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            {sw.maker && <span className="font-medium text-stone-700">{sw.maker}. </span>}
            {sw.description}
          </p>
        </Section>

        <Section title="Keycaps">
          <KeycapPicker />
        </Section>

        <Section title="Case">
          <CaseColorPicker />
        </Section>

        {choosableParts.map((part) => (
          <Section key={part} title={CUSTOM_PART_LABELS[part]}>
            <PartChoicePicker part={part} />
          </Section>
        ))}

        <div className="mt-4">
          <ShareBuildButton />
        </div>

        <div className="mt-3">
          <SoundSourceNote />
        </div>
      </div>
    </aside>
  )
}
