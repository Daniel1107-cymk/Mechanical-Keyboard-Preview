import { useSoundStatus } from '../audio/useSoundSync'
import { useCurrentSwitch } from '../config/hooks'
import { useBuildStore } from '../store/useBuildStore'
import { blurAfterClick } from './blurAfterClick'

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4z" strokeLinejoin="round" />
      {muted ? (
        <path d="M17 9l5 6M22 9l-5 6" strokeLinecap="round" />
      ) : (
        <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" strokeLinecap="round" />
      )}
    </svg>
  )
}

/** Mute button and volume slider. */
export function SoundControls() {
  const muted = useBuildStore((s) => s.muted)
  const volume = useBuildStore((s) => s.volume)
  const setMuted = useBuildStore((s) => s.setMuted)
  const setVolume = useBuildStore((s) => s.setVolume)

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => setMuted(!muted)}
        onPointerUp={blurAfterClick}
        aria-pressed={muted}
        aria-label={muted ? 'Unmute' : 'Mute'}
        className="rounded-full p-1.5 text-stone-700 hover:bg-stone-900/5"
      >
        <SpeakerIcon muted={muted} />
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        onPointerUp={blurAfterClick}
        aria-label="Volume"
        className="h-1 min-w-0 flex-1 accent-stone-800"
        disabled={muted}
      />
    </div>
  )
}

/** Says whether the current switch plays recorded or placeholder sounds. */
export function SoundSourceNote() {
  const sw = useCurrentSwitch()
  const { source } = useSoundStatus()

  return (
    <p className="text-[11px] leading-snug text-stone-400">
      {source === 'loading' && 'Loading sounds…'}
      {source === 'recorded' && 'Recorded sounds'}
      {source === 'placeholder' && (
        <>
          Placeholder sounds. Add recordings to{' '}
          <code className="text-stone-500">{sw.soundUrl ?? `public/sounds/${sw.soundPack}/`}</code>
        </>
      )}
    </p>
  )
}
