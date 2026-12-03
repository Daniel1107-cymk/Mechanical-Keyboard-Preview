import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

/** Up to this many keyboards are shown as buttons; more become a drop-down list so the panel stays short. */
const MAX_BUTTONS = 4

/** Choose between a store's keyboards. Only shown when the store has more than one. */
export function ProductPicker() {
  const products = useBuildStore((s) => s.products)
  const productId = useBuildStore((s) => s.product.id)
  const selectProduct = useBuildStore((s) => s.selectProduct)

  if (products.length > MAX_BUTTONS) {
    return (
      <select
        aria-label="Keyboard"
        value={productId}
        onChange={(e) => {
          selectProduct(e.target.value)
          e.currentTarget.blur() // hand the keys back to the 3D keyboard
        }}
        className="mt-2 w-full rounded-lg bg-stone-900/5 px-2.5 py-2 text-xs text-stone-800 outline-none focus:ring-2 focus:ring-stone-800/20"
      >
        {products.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    )
  }

  return (
    <div role="radiogroup" aria-label="Keyboard" className="mt-2 flex flex-col gap-1.5">
      {products.map((p) => {
        const selected = p.id === productId
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => selectProduct(p.id)}
            onPointerUp={blurAfterClick}
            className={`rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
              selected ? 'bg-accent text-accent-fg' : 'bg-stone-900/5 text-stone-700 hover:bg-stone-900/10'
            }`}
          >
            {p.name}
          </button>
        )
      })}
    </div>
  )
}
