import { useProduct } from '../config/hooks'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

const swatchClass =
  'h-6 w-6 shrink-0 rounded-full ring-1 ring-black/15 transition-transform hover:scale-110 aria-checked:ring-2 aria-checked:ring-accent aria-checked:ring-offset-2'

/** Preset case colours plus a custom colour picker. */
export function CaseColorPicker() {
  const { caseColors, allowCustomCaseColor } = useProduct()
  const caseColor = useBuildStore((s) => s.caseColor)
  const setCaseColor = useBuildStore((s) => s.setCaseColor)
  const preset = caseColors.find((c) => c.hex === caseColor)

  return (
    <>
      <div role="radiogroup" aria-label="Case colour" className="mt-2 flex flex-wrap items-center gap-2">
        {caseColors.map((c) => (
          <button
            key={c.hex}
            type="button"
            role="radio"
            aria-checked={c.hex === caseColor}
            aria-label={c.name}
            title={c.name}
            onClick={() => setCaseColor(c.hex)}
            onPointerUp={blurAfterClick}
            className={swatchClass}
            style={{ backgroundColor: c.hex }}
          />
        ))}
        {/* Custom colour (if the store allows it): a rainbow swatch until a custom colour is chosen, then that colour. */}
        {allowCustomCaseColor && (
          <label
            role="radio"
            aria-checked={!preset}
            title="Custom colour"
            className={`relative cursor-pointer ${swatchClass}`}
            style={{
              background: preset
                ? 'conic-gradient(#e2574c, #e9b949, #7cc36a, #4aa8d8, #8f6fd6, #e2574c)'
                : caseColor,
            }}
          >
            <span className="sr-only">Custom colour</span>
            <input
              type="color"
              value={caseColor}
              onChange={(e) => setCaseColor(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        )}
      </div>
      <p className="mt-1.5 text-xs text-stone-500">{preset ? preset.name : `Custom ${caseColor.toUpperCase()}`}</p>
    </>
  )
}
