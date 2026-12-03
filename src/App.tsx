import { useEffect, useState } from 'react'
import { useSoundSync } from './audio/useSoundSync'
import { useBranding } from './brand/useBranding'
import { isEmbedded, useEmbedBridge } from './embed/bridge'
import { usePreviewChannel } from './embed/preview'
import { isTouchDevice } from './lib/device'
import { useKeyboardInput } from './input/useKeyboardInput'
import { KeyboardScene } from './scene/KeyboardScene'
import { EXPLODED_THRESHOLD, useBuildStore } from './store/useBuildStore'
import { useUrlSync } from './store/useUrlSync'
import { AudioUnlockPrompt } from './ui/AudioUnlockPrompt'
import { ExplodeControls } from './ui/ExplodeControls'
import { PartInfoCard } from './ui/PartInfoCard'
import { SwitchCloseUpButton } from './ui/SwitchCloseUpButton'
import { SwitchCloseUp } from './ui/SwitchCloseUp'
import { Customizer } from './ui/Customizer'
import { TypingTestBox } from './ui/TypingTestBox'
import { WelcomeScreen } from './ui/WelcomeScreen'

/** Keys only reach an embedded viewer once it has been clicked, so say so until then. */
function EmbedFocusHint() {
  const [focused, setFocused] = useState(() => document.hasFocus())
  useEffect(() => {
    const on = () => setFocused(true)
    const off = () => setFocused(false)
    window.addEventListener('focus', on)
    window.addEventListener('blur', off)
    return () => {
      window.removeEventListener('focus', on)
      window.removeEventListener('blur', off)
    }
  }, [])
  if (focused) return null
  return (
    <p className="pointer-events-none rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-fg shadow-lg">
      Click here, then type to hear the keys
    </p>
  )
}

export default function App() {
  useKeyboardInput()
  useSoundSync()
  useUrlSync()
  useBranding()
  useEmbedBridge()
  usePreviewChannel()
  const brand = useBuildStore((s) => s.brand)
  const [embedded] = useState(isEmbedded)
  const apart = useBuildStore((s) => s.explode > EXPLODED_THRESHOLD)
  const [touch] = useState(isTouchDevice)

  return (
    <main className="relative h-full w-full overflow-hidden">
      <KeyboardScene />

      {/* Overlay UI. Panels opt back in to pointer events so the 3D view stays draggable around them. */}
      {/* z-30 keeps panels above the floating part labels drawn by the 3D scene. */}
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-3 sm:w-80">
            {/* A store's page already has its own heading, so an embedded viewer skips this one. */}
            {!embedded && (
              <header className="sm:px-2 sm:pt-2">
                {brand.logoUrl && <img src={brand.logoUrl} alt="" className="mb-2 h-8 w-auto max-w-[10rem] object-contain" />}
                <h1 className="text-xl font-semibold tracking-tight text-stone-800">{brand.name}</h1>
                <p className="mt-1 hidden text-sm text-stone-500 sm:block">
                  See what's inside a mechanical keyboard, and hear it.
                </p>
              </header>
            )}
            {/* On phones these two sit side by side to save height. */}
            <div className="pointer-events-auto flex flex-col items-start gap-2 max-sm:order-last max-sm:flex-row max-sm:items-stretch">
              <div className="w-full max-sm:w-auto">
                <ExplodeControls />
              </div>
              <SwitchCloseUpButton />
            </div>
            <div className="pointer-events-auto hidden sm:block">
              <PartInfoCard />
            </div>
          </div>
          <div className="pointer-events-auto">
            <Customizer />
          </div>
        </div>

        <div className="mt-auto flex flex-col items-center gap-3">
          <div className="pointer-events-auto w-full sm:hidden">
            <PartInfoCard />
          </div>
          {embedded && <EmbedFocusHint />}
          <AudioUnlockPrompt />
          {/* Hidden while apart so it doesn't cover the lower layers; typing still works. */}
          <div className={`pointer-events-auto ${apart ? 'hidden' : ''}`}>
            <TypingTestBox />
          </div>
          <p className="text-center text-xs text-stone-500">
            {touch
              ? apart
                ? 'Tap a part to learn about it · Drag to rotate'
                : 'Tap the keys · Drag to rotate · Pinch to zoom'
              : apart
                ? 'Click a part to learn about it · Keep typing to watch the switches move · Drag to rotate'
                : 'Type on your keyboard or click the keys · Drag to rotate · Scroll to zoom'}
          </p>
          {brand.poweredBy && brand.name !== 'Keyboard Preview' && (
            <p className="text-[11px] text-stone-400">Powered by Keyboard Preview</p>
          )}
        </div>
      </div>

      <SwitchCloseUp />
      <WelcomeScreen />
    </main>
  )
}
