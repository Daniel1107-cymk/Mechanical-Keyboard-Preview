import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { prefersReducedMotion } from '../lib/device'
import { useBuildStore } from '../store/useBuildStore'

/** Vertical gap added between neighbouring layers when fully exploded, mm. */
export const EXPLODE_GAP_MM = 42

const STIFFNESS = 90
const DAMPING = 17 // slightly under critical damping, so the layers settle with a small overshoot

const motion = { x: 0, v: 0 }

/** The animated explode amount (0 = assembled, 1 = fully exploded). */
export const getExplode = () => motion.x

/** Springs the explode amount toward the target in the store. Render before anything that reads it. */
export function ExplodeDriver() {
  const reduceMotion = useMemo(prefersReducedMotion, [])
  useFrame((_, dt) => {
    const target = useBuildStore.getState().explode
    if (reduceMotion) {
      motion.x = target // jump straight there
      motion.v = 0
      return
    }
    const h = Math.min(dt, 1 / 30) / 2
    for (let i = 0; i < 2; i++) {
      motion.v += (STIFFNESS * (target - motion.x) - DAMPING * motion.v) * h
      motion.x += motion.v * h
    }
    if (motion.x < 0) {
      motion.x = 0 // layers can't sink into each other
      motion.v = 0
    }
  })
  return null
}
