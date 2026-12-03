import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { forceAt } from '../data/forceCurve'
import { useCurrentSwitch } from '../config/hooks'
import type { SwitchType } from '../data/switches'
import { ACTUATION_MM, SWITCH_TRAVEL_MM, cutaway, useCutawayTravel } from '../scene/cutawayMotion'
import { SwitchCutawayScene, type CutawayMode } from '../scene/SwitchCutaway'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'
import { ForceGraph } from './ForceGraph'
import { SwitchPicker } from './SwitchPicker'

const PRESSING_TEXT: Record<SwitchType, string> = {
  linear: 'The stem slides smoothly down and squeezes the spring. Nothing interrupts the motion.',
  tactile: 'The stem slides down and squeezes the spring. Bumps on its legs rub past the contact leaf: that is the bump you feel.',
  clicky: 'The stem slides down, pushing a separate click jacket that builds up resistance and then snaps down with a click.',
}

function steps(type: SwitchType) {
  return [
    { title: 'At rest', text: 'The spring holds the stem up, and a leg on the stem keeps the two metal contacts apart.' },
    { title: 'Pressing', text: PRESSING_TEXT[type] },
    {
      title: `Actuation at ${ACTUATION_MM} mm`,
      text: 'The leg moves out of the way and the contacts touch, closing the circuit. The keyboard registers the key here, halfway down.',
    },
    {
      title: `Bottom out at ${SWITCH_TRAVEL_MM} mm`,
      text: 'The stem hits the housing. Much of the typing sound comes from this moment, and from the stem snapping back up.',
    },
  ]
}

const stepIndex = (x: number) => (x < 0.02 ? 0 : x < ACTUATION_MM / SWITCH_TRAVEL_MM ? 1 : x < 0.97 ? 2 : 3)

function Toggle({ options, value, onChange, label }: {
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  label: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex rounded-lg bg-white/85 p-0.5 text-xs shadow-sm ring-1 ring-stone-900/5 backdrop-blur"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          onPointerUp={blurAfterClick}
          className="rounded-md px-2.5 py-1 text-stone-600 transition-colors hover:text-stone-900 aria-checked:bg-accent aria-checked:text-accent-fg"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Full-screen close-up of one switch, explaining how a key press works. Loaded on first open. */
export default function SwitchCutawayDialog() {
  const setOpen = useBuildStore((s) => s.setCutawayOpen)
  const sw = useCurrentSwitch()
  const [mode, setMode] = useState<CutawayMode>('cut')
  const [slow, setSlow] = useState(cutaway.isSlow())
  const travel = useCutawayTravel()
  const dialog = useRef<HTMLDivElement>(null)

  // Focus the dialog itself (not a button), so Space and Enter press the switch rather than a control.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialog.current?.focus()
    return () => previous?.focus?.()
  }, [])
  useEffect(() => cutaway.setSlow(slow), [slow])

  const mm = travel * SWITCH_TRAVEL_MM
  const registered = mm >= ACTUATION_MM
  const current = stepIndex(travel)

  const holdHandlers = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      cutaway.press('button')
    },
    onPointerUp: () => cutaway.release('button'),
    onPointerCancel: () => cutaway.release('button'),
    onLostPointerCapture: () => cutaway.release('button'),
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/35 p-3 backdrop-blur-sm sm:p-6"
      onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}
    >
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cutaway-title"
        className="outline-none flex h-full max-h-[720px] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-[#f4f2ee] shadow-2xl md:flex-row"
      >
        {/* 3D view */}
        <div className="relative h-[48%] shrink-0 bg-[radial-gradient(ellipse_at_50%_40%,#fbfaf7,#e6e2da)] md:h-auto md:flex-1">
          <SwitchCutawayScene mode={mode} />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <div className="pointer-events-auto flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap">
              <Toggle
                label="View"
                value={mode}
                onChange={(v) => setMode(v as CutawayMode)}
                options={[
                  { value: 'cut', label: 'Cut open' },
                  { value: 'xray', label: 'See-through' },
                ]}
              />
              <Toggle
                label="Speed"
                value={slow ? 'slow' : 'real'}
                onChange={(v) => setSlow(v === 'slow')}
                options={[
                  { value: 'slow', label: 'Slow motion' },
                  { value: 'real', label: 'Real speed' },
                ]}
              />
            </div>
            <span
              aria-live="polite"
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                registered ? 'bg-emerald-600 text-white' : 'bg-white/80 text-stone-500 ring-1 ring-stone-900/10'
              }`}
            >
              {registered ? 'Key registered' : 'Not registered'}
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 p-3 sm:p-4">
            <button
              type="button"
              {...holdHandlers}
              // Stop the phone's long-press menu from appearing while the button is held.
              onContextMenu={(e) => e.preventDefault()}
              className="touch-none select-none rounded-2xl bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg shadow-lg transition-transform active:scale-95 sm:px-6 sm:py-3"
            >
              Hold to press
            </button>
            <p className="text-[11px] text-stone-500 max-sm:hidden">or hold any key · drag to rotate</p>
          </div>
        </div>

        {/* Explanation */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 md:w-[340px] md:flex-none">
          <header className="flex items-start justify-between gap-3">
            <div>
              <h2 id="cutaway-title" className="text-lg font-semibold text-stone-900">
                How a switch works
              </h2>
              <p className="text-sm text-stone-500">{sw.name}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="-mr-1 rounded-full p-1.5 text-stone-500 hover:bg-stone-900/5 hover:text-stone-800"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <SwitchPicker />

          <h3 className="mt-5 text-xs font-medium uppercase tracking-wide text-stone-500">Force needed</h3>
          <ForceGraph sw={sw} travelMm={mm} />
          <div className="flex items-baseline justify-between text-sm tabular-nums text-stone-700">
            <span>
              Travel <strong className="font-semibold">{mm.toFixed(1)} mm</strong>
            </span>
            <span>
              Force <strong className="font-semibold">{Math.round(forceAt(sw, mm))} g</strong>
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={SWITCH_TRAVEL_MM}
            step={0.05}
            value={mm}
            onChange={(e) => cutaway.setManual(Number(e.target.value) / SWITCH_TRAVEL_MM)}
            onPointerUp={blurAfterClick}
            aria-label="Move the stem"
            className="mt-2 w-full accent-stone-800"
          />
          <p className="text-[11px] text-stone-400">Drag to move the stem by hand.</p>

          <ol className="mt-5 space-y-3">
            {steps(sw.type).map((step, i) => (
              <li
                key={step.title}
                className={`rounded-xl p-3 transition-colors ${i === current ? 'bg-white shadow-sm ring-1 ring-stone-900/5' : ''}`}
              >
                <p className={`text-sm font-medium ${i === current ? 'text-stone-900' : 'text-stone-500'}`}>
                  {i + 1}. {step.title}
                </p>
                <p className={`mt-0.5 text-xs leading-relaxed ${i === current ? 'text-stone-700' : 'text-stone-400'}`}>
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
