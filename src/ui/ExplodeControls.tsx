import { EXPLODED_THRESHOLD, useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

const TAKE_APART = 'Take it apart'
const PUT_BACK = 'Put it back together'

/** Button and slider that take the keyboard apart and put it back together. */
export function ExplodeControls() {
  const explode = useBuildStore((s) => s.explode)
  const setExplode = useBuildStore((s) => s.setExplode)
  const apart = explode > EXPLODED_THRESHOLD

  return (
    <section className="flex h-full items-center gap-3 rounded-2xl bg-white/75 p-2 shadow-sm sm:pr-4 ring-1 ring-stone-900/5 backdrop-blur">
      <button
        type="button"
        onClick={() => setExplode(apart ? 0 : 1)}
        onPointerUp={blurAfterClick}
        className="shrink-0 rounded-xl bg-accent px-3.5 py-2 text-xs font-medium text-accent-fg transition-colors hover:bg-accent/85"
      >
        {/* Both labels share one grid cell, so the button is always as wide as the longer one. If its
            width changed, the slider beside it would shift under the pointer and flip the label back
            and forth while dragging past the switch-over point. */}
        <span className="grid justify-items-center">
          <span className="invisible col-start-1 row-start-1" aria-hidden>
            {PUT_BACK}
          </span>
          <span className="col-start-1 row-start-1">{apart ? PUT_BACK : TAKE_APART}</span>
        </span>
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={explode}
        onChange={(e) => setExplode(Number(e.target.value))}
        onPointerUp={blurAfterClick}
        aria-label="How far apart the layers are"
        className="h-1 min-w-0 flex-1 accent-stone-800 max-sm:hidden"
      />
    </section>
  )
}
