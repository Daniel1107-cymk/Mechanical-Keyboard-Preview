import { useEffect, useSyncExternalStore } from 'react'
import { getSwitch } from '../data/switches'
import { useBuildStore } from '../store/useBuildStore'
import { soundEngine } from './SoundEngine'

/** Keeps the sound engine in step with the chosen switch, volume and mute setting. */
export function useSoundSync() {
  const switchId = useBuildStore((s) => s.switchId)
  const volume = useBuildStore((s) => s.volume)
  const muted = useBuildStore((s) => s.muted)

  useEffect(() => {
    void soundEngine.setSwitch(getSwitch(switchId))
  }, [switchId])
  useEffect(() => soundEngine.setVolume(volume), [volume])
  useEffect(() => soundEngine.setMuted(muted), [muted])
}

export function useSoundStatus() {
  return useSyncExternalStore(soundEngine.subscribe, soundEngine.getStatus)
}
