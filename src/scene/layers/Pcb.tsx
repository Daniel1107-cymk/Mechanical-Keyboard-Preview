import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { usePartChoice, useProduct } from '../../config/hooks'
import type { KeyDef } from '../../data/layouts/types'
import { PART_LOOK_DEFAULTS } from '../../data/partChoices'
import { STACK, U, type Dimensions } from '../dimensions'

const DEFAULT_BOARD = PART_LOOK_DEFAULTS.pcb.color
const DEFAULT_TRACE = '#2c6b44'
const PAD_COLOR = '#d6b25e'

/** Traces are a little lighter than the board (or darker, on a light board), so they show on any colour. */
function traceFor(board: string): string {
  if (board === DEFAULT_BOARD) return DEFAULT_TRACE
  const c = new THREE.Color(board)
  const { l } = c.getHSL({ h: 0, s: 0, l: 0 })
  return `#${c.offsetHSL(0, 0, l > 0.6 ? -0.12 : 0.1).getHexString()}`
}

/** Draws the PCB's top face: traces, switch footprints and diode pads. */
function drawPcbTexture(LAYOUT: KeyDef[], dims: Dimensions, boardColor: string): THREE.CanvasTexture {
  const { keyArea: KEY_AREA, plateSize: PLATE_SIZE, keyCenter } = dims
  const pxPerMm = 6
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(PLATE_SIZE.width * pxPerMm)
  canvas.height = Math.round(PLATE_SIZE.depth * pxPerMm)
  const ctx = canvas.getContext('2d')!

  // Canvas (0,0) is the back-left corner of the board.
  const toPx = (x: number, z: number): [number, number] => [
    (x + PLATE_SIZE.width / 2) * pxPerMm,
    (z + PLATE_SIZE.depth / 2) * pxPerMm,
  ]

  ctx.fillStyle = boardColor
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Row and column traces of the key matrix.
  ctx.strokeStyle = traceFor(boardColor)
  ctx.lineWidth = 0.5 * pxPerMm
  ctx.lineCap = 'round'
  const rows = [...new Set(LAYOUT.map((k) => k.y))]
  for (const rowY of rows) {
    const z = (rowY + 0.5) * U - KEY_AREA.depth / 2 + 6
    const [x0, y0] = toPx(-KEY_AREA.width / 2, z)
    const [x1] = toPx(KEY_AREA.width / 2, z)
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y0)
    ctx.stroke()
  }
  for (const key of LAYOUT) {
    const [x, z] = keyCenter(key)
    const [px, py] = toPx(x - 3.81, z - 2.54)
    const [, pyEnd] = toPx(0, z + 6)
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(px, pyEnd)
    ctx.stroke()
  }

  for (const key of LAYOUT) {
    const [x, z] = keyCenter(key)
    // Centre post hole.
    const [cx, cy] = toPx(x, z)
    ctx.fillStyle = '#05100a'
    ctx.beginPath()
    ctx.arc(cx, cy, 2 * pxPerMm, 0, Math.PI * 2)
    ctx.fill()
    // Two switch pin pads (Cherry MX footprint).
    ctx.fillStyle = PAD_COLOR
    for (const [dx, dz] of [
      [-3.81, -2.54],
      [2.54, -5.08],
    ]) {
      const [pxx, pyy] = toPx(x + dx, z + dz)
      ctx.beginPath()
      ctx.arc(pxx, pyy, 1.25 * pxPerMm, 0, Math.PI * 2)
      ctx.fill()
    }
    // Diode pads.
    const [dx, dy] = toPx(x + 4, z + 5)
    ctx.fillRect(dx - 2.5 * pxPerMm, dy - 0.6 * pxPerMm, 1.2 * pxPerMm, 1.2 * pxPerMm)
    ctx.fillRect(dx + 1.3 * pxPerMm, dy - 0.6 * pxPerMm, 1.2 * pxPerMm, 1.2 * pxPerMm)
    ctx.fillStyle = '#111'
    ctx.fillRect(dx - 1 * pxPerMm, dy - 0.5 * pxPerMm, 2 * pxPerMm, 1 * pxPerMm)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Printed circuit board: reads which switch is pressed and sends it to the computer. */
export function Pcb() {
  const { layout, dims } = useProduct()
  const BOARD_COLOR = usePartChoice('pcb')?.color ?? DEFAULT_BOARD
  const texture = useMemo(() => drawPcbTexture(layout, dims, BOARD_COLOR), [layout, dims, BOARD_COLOR])
  useEffect(() => () => texture.dispose(), [texture])
  const { width, depth } = dims.plateSize
  const h = STACK.pcb.h

  return (
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, h, depth]} />
      {/* BoxGeometry face order: +x, -x, +y (top), -y, +z, -z */}
      <meshStandardMaterial attach="material-0" color={BOARD_COLOR} roughness={0.6} />
      <meshStandardMaterial attach="material-1" color={BOARD_COLOR} roughness={0.6} />
      <meshStandardMaterial attach="material-2" map={texture} roughness={0.45} metalness={0.15} />
      <meshStandardMaterial attach="material-3" color={BOARD_COLOR} roughness={0.6} />
      <meshStandardMaterial attach="material-4" color={BOARD_COLOR} roughness={0.6} />
      <meshStandardMaterial attach="material-5" color={BOARD_COLOR} roughness={0.6} />
    </mesh>
  )
}
