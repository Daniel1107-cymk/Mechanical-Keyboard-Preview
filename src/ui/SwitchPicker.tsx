import { useProduct } from '../config/hooks'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

export function SwitchPicker() {
  const { switches } = useProduct()
  const switchId = useBuildStore((s) => s.switchId)
  const setSwitch = useBuildStore((s) => s.setSwitch)

  return (
    <div role="radiogroup" aria-label="Switch type" className="mt-2 grid grid-cols-2 gap-1.5">
      {switches.map((sw) => {
        const selected = sw.id === switchId
        return (
          <button
            key={sw.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setSwitch(sw.id)}
            onPointerUp={blurAfterClick}
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
              selected ? 'bg-accent text-accent-fg' : 'bg-stone-900/5 text-stone-700 hover:bg-stone-900/10'
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
              style={{ backgroundColor: sw.stemColor }}
            />
            {sw.name}
          </button>
        )
      })}
    </div>
  )
}
