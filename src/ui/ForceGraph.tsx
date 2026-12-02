import { useMemo } from 'react'
import { forceAt } from '../data/forceCurve'
import type { SwitchDef } from '../data/switches'
import { ACTUATION_MM, SWITCH_TRAVEL_MM } from '../scene/cutawayMotion'

const W = 300
const H = 160
const PAD = { left: 36, right: 10, top: 12, bottom: 30 }
const MAX_FORCE = 130 // room for the bottom-out spike
const STEPS = 120

const xOf = (mm: number) => PAD.left + (mm / SWITCH_TRAVEL_MM) * (W - PAD.left - PAD.right)
const yOf = (g: number) => H - PAD.bottom - (Math.min(g, MAX_FORCE) / MAX_FORCE) * (H - PAD.top - PAD.bottom)

interface ForceGraphProps {
  sw: SwitchDef
  /** Current travel, mm. */
  travelMm: number
}

/** How much force the switch needs at each point of its travel, with a dot at the current position. */
export function ForceGraph({ sw, travelMm }: ForceGraphProps) {
  const points = useMemo(
    () =>
      Array.from({ length: STEPS + 1 }, (_, i) => {
        const mm = (i / STEPS) * SWITCH_TRAVEL_MM
        return [xOf(mm), yOf(forceAt(sw, mm))] as const
      }),
    [sw],
  )
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

  // Shade the area under the curve up to the current travel.
  const travelled = points.filter(([x]) => x <= xOf(travelMm) + 0.01)
  const area =
    travelled.length > 1
      ? `M${xOf(0)},${yOf(0)} ` +
        travelled.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ') +
        ` L${travelled[travelled.length - 1][0].toFixed(1)},${yOf(0)} Z`
      : ''

  const force = forceAt(sw, travelMm)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={`Force curve for ${sw.name}: ${sw.actuationForce} grams at the 2 millimetre actuation point.`}
    >
      {/* Grid and axes */}
      {[0, 50, 100].map((g) => (
        <g key={g}>
          <line x1={PAD.left} x2={W - PAD.right} y1={yOf(g)} y2={yOf(g)} className="stroke-stone-900/10" />
          <text x={PAD.left - 6} y={yOf(g) + 3} textAnchor="end" className="fill-stone-400 text-[9px]">
            {g}g
          </text>
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((mm) => (
        <text key={mm} x={xOf(mm)} y={H - PAD.bottom + 12} textAnchor="middle" className="fill-stone-400 text-[9px]">
          {mm}
        </text>
      ))}
      <text x={(PAD.left + W - PAD.right) / 2} y={H - 3} textAnchor="middle" className="fill-stone-500 text-[9px]">
        Travel (mm)
      </text>

      {/* Actuation point */}
      <line
        x1={xOf(ACTUATION_MM)}
        x2={xOf(ACTUATION_MM)}
        y1={PAD.top}
        y2={H - PAD.bottom}
        strokeDasharray="3 3"
        className="stroke-emerald-600/60"
      />
      <text x={xOf(ACTUATION_MM) + 4} y={PAD.top + 8} className="fill-emerald-700 text-[9px] font-medium">
        Actuation
      </text>

      {area && <path d={area} className="fill-stone-900/8" />}
      <path d={line} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-stone-800" />

      {/* Current position */}
      <circle
        cx={xOf(travelMm)}
        cy={yOf(force)}
        r={5}
        fill={sw.stemColor}
        strokeWidth={2}
        className="stroke-white drop-shadow"
      />
    </svg>
  )
}
