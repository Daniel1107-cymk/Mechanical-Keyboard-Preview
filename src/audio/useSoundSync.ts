import { useEffect, useSyncExternalStore } from 'react'
import { useCurrentSwitch } from '../config/hooks'
import { useBuildStore } from '../store/useBuildStore'
import { soundEngine } from './SoundEngine'

/** Keeps the sound engine in step with the chosen switch, volume and mute setting. */
export function useSoundSync() {
  const sw = useCurrentSwitch()
  const soundsBaseUrl = useBuildStore((s) => s.soundsBaseUrl)
  const volume = useBuildStore((s) => s.volume)
  const muted = useBuildStore((s) => s.muted)

  // Reload when the switch changes, or when a store's own sound location is set.
  useEffect(() => {
    soundEngine.setBaseUrl(soundsBaseUrl)
    void soundEngine.setSwitch(sw)
  }, [sw, soundsBaseUrl])
  useEffect(() => soundEngine.setVolume(volume), [volume])
  useEffect(() => soundEngine.setMuted(muted), [muted])
}

export function useSoundStatus() {
  return useSyncExternalStore(soundEngine.subscribe, soundEngine.getStatus)
}
