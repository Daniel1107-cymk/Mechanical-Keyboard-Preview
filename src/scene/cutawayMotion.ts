// Motion of the single switch in the close-up view, independent of the main keyboard.

import { useEffect, useState } from 'react'
import { soundEngine } from '../audio/SoundEngine'

/** Total travel of an MX-style switch, mm. */
export const SWITCH_TRAVEL_MM = 4
/** Where the key press registers, mm. */
export const ACTUATION_MM = 2

/** Fraction of real time used in slow motion. */
const SLOW_MOTION = 0.15
const PRESS = { stiffness: 2200, damping: 70 }
const RELEASE = { stiffness: 700, damping: 32 }
/** Following the travel slider: stiff and without overshoot. */
const MANUAL = { stiffness: 900, damping: 60 }

const state = {
  /** 0 = at rest, 1 = bottomed out. */
  x: 0,
  v: 0,
  /** What is holding the switch down: the on-screen button and/or keyboard keys. */
  held: new Set<string>(),
  /** Set while the travel slider is in charge. */
  manual: null as number | null,
  slow: true,
  bottomedOut: false,
}

export const cutaway = {
  getTravel: () => state.x,
  isSlow: () => state.slow,
  setSlow: (slow: boolean) => {
    state.slow = slow
  },
  press(source = 'button') {
    soundEngine.unlock()
    state.manual = null
    state.held.add(source)
  },
  release(source = 'button') {
    state.held.delete(source)
  },
  releaseAll() {
    state.held.clear()
  },
  /** Drive the travel directly (0–1), e.g. from a slider. */
  setManual(travel: number) {
    soundEngine.unlock()
    state.held.clear()
    state.manual = Math.min(1, Math.max(0, travel))
  },
  reset() {
    state.x = 0
    state.v = 0
    state.held.clear()
    state.manual = null
    state.bottomedOut = false
  },
}

/** Advance the switch one frame and play its sound when it bottoms out and returns. */
export function stepCutaway(dt: number) {
  const manual = state.manual !== null
  const target = state.manual ?? (state.held.size > 0 ? 1 : 0)
  const { stiffness, damping } = manual ? MANUAL : target > state.x ? PRESS : RELEASE
  const scaled = Math.min(dt, 1 / 30) * (state.slow && !manual ? SLOW_MOTION : 1)
  const h = scaled / 2

  for (let i = 0; i < 2; i++) {
    state.v += (stiffness * (target - state.x) - damping * state.v) * h
    state.x += state.v * h
    if (state.x >= 1) {
      state.x = 1
      state.v = Math.min(0, state.v)
    }
    if (state.x < 0) {
      state.x = 0
      state.v = Math.max(0, state.v)
    }
  }

  if (!state.bottomedOut && state.x > 0.97) {
    state.bottomedOut = true
    soundEngine.play('normal', 'down')
  } else if (state.bottomedOut && state.x < 0.03) {
    state.bottomedOut = false
    soundEngine.play('normal', 'up')
  }
}

/** The switch travel (0–1) as React state, refreshed every animation frame while it changes. */
export function useCutawayTravel() {
  const [travel, setTravel] = useState(0)
  useEffect(() => {
    let frame = 0
    const loop = () => {
      const x = state.x
      setTravel((prev) => (Math.abs(prev - x) > 0.001 ? x : prev))
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [])
  return travel
}
