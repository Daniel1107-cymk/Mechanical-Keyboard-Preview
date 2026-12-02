import { useFrame } from '@react-three/fiber'
import { useBuildStore } from '../store/useBuildStore'

/** Total key travel of an MX-style switch, mm. */
export const KEY_TRAVEL_MM = 4

// Spring settings per unit of travel. Presses are stiff and bottom out; releases bounce slightly.
const PRESS = { stiffness: 2200, damping: 70 }
const RELEASE = { stiffness: 700, damping: 32 }
const SUBSTEPS = 2

/** 0 = key at rest, 1 = bottomed out. Only keys in motion are stored. */
const travel = new Map<string, { x: number; v: number }>()

export const getKeyTravel = (code: string) => travel.get(code)?.x ?? 0

function step(dt: number, pressed: Set<string>) {
  pressed.forEach((code) => {
    if (!travel.has(code)) travel.set(code, { x: 0, v: 0 })
  })
  const h = Math.min(dt, 1 / 30) / SUBSTEPS
  travel.forEach((s, code) => {
    const down = pressed.has(code)
    const target = down ? 1 : 0
    const { stiffness, damping } = down ? PRESS : RELEASE
    for (let i = 0; i < SUBSTEPS; i++) {
      s.v += (stiffness * (target - s.x) - damping * s.v) * h
      s.x += s.v * h
      if (s.x >= 1) {
        s.x = 1 // bottomed out
        s.v = 0
      }
    }
    if (!down && Math.abs(s.x) < 1e-4 && Math.abs(s.v) < 1e-3) travel.delete(code)
  })
}

/**
 * Advances every key's spring once per frame. Render it before the keycaps and switches
 * so they read this frame's values.
 */
export function KeyMotionDriver() {
  useFrame((_, dt) => step(dt, useBuildStore.getState().pressedKeys))
  return null
}
