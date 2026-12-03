import { useEffect, useRef, useState, type ReactNode } from 'react'
import { soundEngine } from '../audio/SoundEngine'
import { isTouchDevice } from '../lib/device'
import { isEmbedded } from '../embed/bridge'
import { useBuildStore } from '../store/useBuildStore'

const SEEN_KEY = 'keyboard-preview:intro-seen'

const hasSeenIntro = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false // storage blocked (private mode): just show the intro
  }
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900/5 text-stone-700">
        {icon}
      </span>
      <span>
        <span className="block text-sm font-medium text-stone-900">{title}</span>
        <span className="block text-xs leading-relaxed text-stone-500">{text}</span>
      </span>
    </li>
  )
}

const iconProps = {
  viewBox: '0 0 24 24',
  className: 'h-5 w-5',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 motion-safe:animate-spin" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={3} />
      <path d="M21 12a9 9 0 00-9-9" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
    </svg>
  )
}

/**
 * First visit: a welcome card that explains the site and doubles as the loading screen. Its Start
 * button also turns sound on, since browsers only allow that after a click.
 * Later visits: just a small loading indicator until the keyboard appears.
 */
export function WelcomeScreen() {
  const ready = useBuildStore((s) => s.sceneReady)
  const brand = useBuildStore((s) => s.brand)
  // Stores can turn the intro off, and an embedded viewer never shows it over the store's page.
  const [showIntro, setShowIntro] = useState(() => brand.showWelcome && !isEmbedded() && !hasSeenIntro())
  const start = useRef<HTMLButtonElement>(null)
  const touch = isTouchDevice()

  useEffect(() => {
    if (ready && showIntro) start.current?.focus()
  }, [ready, showIntro])

  const begin = () => {
    soundEngine.unlock()
    try {
      localStorage.setItem(SEEN_KEY, '1')
    } catch {
      // ignore: the intro will simply show again next time
    }
    setShowIntro(false)
  }

  if (!showIntro) {
    if (ready) return null
    return (
      <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
        <p className="flex items-center gap-2 rounded-full bg-white/85 px-4 py-2 text-sm text-stone-600 shadow-sm ring-1 ring-stone-900/5">
          <Spinner />
          Loading the keyboard…
        </p>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#ece9e2]/70 p-4 backdrop-blur-md">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="w-full max-w-md rounded-3xl bg-white/90 p-6 shadow-xl ring-1 ring-stone-900/5 sm:p-8"
      >
        <h1 id="welcome-title" className="text-2xl font-semibold tracking-tight text-stone-900">
          {brand.name}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
          Explore a mechanical keyboard in 3D: see what's inside, build your own, and hear how it sounds.
        </p>

        <ul className="mt-6 space-y-4">
          <Feature
            title="Type to hear it"
            text={touch ? 'Tap the keys, or type in the text box.' : 'Type on your own keyboard, or click the keys.'}
            icon={
              <svg {...iconProps}>
                <path d="M4 9v6h4l5 4V5L8 9H4z" />
                <path d="M16.5 8.5a5 5 0 010 7" />
              </svg>
            }
          />
          <Feature
            title="Take it apart"
            text="Separate every layer and learn what each part does."
            icon={
              <svg {...iconProps}>
                <path d="M4 7l8-4 8 4-8 4-8-4z" />
                <path d="M4 12l8 4 8-4M4 17l8 4 8-4" />
              </svg>
            }
          />
          <Feature
            title="Make it yours"
            text="Choose switches, keycaps and a case colour, then share the link."
            icon={
              <svg {...iconProps}>
                <circle cx="12" cy="12" r="8" />
                <path d="M12 4a8 8 0 000 16M4.5 9.5h15" />
              </svg>
            }
          />
          <Feature
            title="See a switch work"
            text="A slow-motion close-up of what happens inside a single key press."
            icon={
              <svg {...iconProps}>
                <rect x="5" y="9" width="14" height="11" rx="2" />
                <path d="M10 9V4h4v5" />
              </svg>
            }
          />
        </ul>

        <button
          ref={start}
          type="button"
          onClick={begin}
          disabled={!ready}
          className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-medium text-accent-fg transition-colors hover:bg-accent/85 disabled:cursor-wait disabled:bg-accent/60"
        >
          {ready ? (
            'Start exploring'
          ) : (
            <>
              <Spinner />
              Loading the keyboard…
            </>
          )}
        </button>
        <p className="mt-2 text-center text-[11px] text-stone-400">Turn your sound on for the full experience.</p>
      </section>
    </div>
  )
}
