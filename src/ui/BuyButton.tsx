import { goToBuy } from '../embed/buy'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

/** "Buy this build": sends the shopper to the store's page for the chosen keyboard. Hidden without a buy link. */
export function BuyButton() {
  const buy = useBuildStore((s) => s.product.buy)
  if (!buy) return null

  return (
    <button
      type="button"
      onClick={() => {
        const s = useBuildStore.getState()
        goToBuy(buy, s.product.id, { switchId: s.switchId, keycapSetId: s.keycapSetId, caseColor: s.caseColor })
      }}
      onPointerUp={blurAfterClick}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent/85"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
        <path d="M4 5h2l2 10h9l2-7H7" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="10" cy="19" r="1.2" />
        <circle cx="16" cy="19" r="1.2" />
      </svg>
      Buy this build
    </button>
  )
}
