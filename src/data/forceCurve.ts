// Approximate force–travel curves, in the shape switch makers publish, built from each switch's
// actuation force. Illustrative only, not measured data.

import type { SwitchDef } from './switches'

/** Spring rate, grams per mm of travel. */
const SPRING_RATE = 8
const ACTUATION_MM = 2

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Force in grams needed to hold the switch down `mm` millimetres. */
export function forceAt(sw: SwitchDef, mm: number): number {
  // Spring: passes through the switch's actuation force at the actuation point.
  let force = sw.actuationForce + SPRING_RATE * (mm - ACTUATION_MM)

  if (sw.type === 'tactile') {
    // A rounded bump just before actuation.
    force += 16 * Math.exp(-(((mm - 1.15) / 0.38) ** 2))
  } else if (sw.type === 'clicky') {
    // Builds up as the click jacket is pushed, then drops sharply when it snaps.
    const build = smoothstep(0.4, 1.75, mm)
    const snap = mm <= 1.75 ? 1 : Math.max(0, 1 - (mm - 1.75) / 0.1)
    force += 24 * build * snap
  }

  // Bottoming out: the stem hits the housing, so force climbs steeply in the last fraction of a mm.
  if (mm > 3.75) force += ((mm - 3.75) / 0.25) ** 2 * 45

  return Math.max(0, force)
}
