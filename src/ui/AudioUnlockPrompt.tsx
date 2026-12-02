import { useState } from 'react'
import { useSoundStatus } from '../audio/useSoundSync'
import { isTouchDevice } from '../lib/device'

/** Browsers block sound until the first interaction, so say how to turn it on. */
export function AudioUnlockPrompt() {
  const { unlocked } = useSoundStatus()
  const [touch] = useState(isTouchDevice)
  if (unlocked) return null
  return (
    <p className="pointer-events-none rounded-full bg-stone-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
      {touch ? 'Tap anywhere to turn on sound' : 'Press any key or click to turn on sound'}
    </p>
  )
}
