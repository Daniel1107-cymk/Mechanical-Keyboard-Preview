import { lazy, Suspense } from 'react'
import { useBuildStore } from '../store/useBuildStore'

// Its code (3D switch, graph, text) is only downloaded the first time someone opens it.
const SwitchCutawayDialog = lazy(() => import('./SwitchCutawayModal'))

/** Shows the switch close-up while it is open. */
export function SwitchCloseUp() {
  const open = useBuildStore((s) => s.cutawayOpen)
  if (!open) return null
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/35 backdrop-blur-sm">
          <p className="rounded-full bg-white px-4 py-2 text-sm text-stone-600 shadow">Opening the close-up…</p>
        </div>
      }
    >
      <SwitchCutawayDialog />
    </Suspense>
  )
}
