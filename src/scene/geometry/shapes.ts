import * as THREE from 'three'

/** Rounded rectangle centred on the origin, in the shape's local X/Y plane. */
export function roundedRectPath<T extends THREE.Path>(path: T, width: number, depth: number, radius: number): T {
  const w = width / 2
  const d = depth / 2
  const r = Math.min(radius, w, d)
  path.moveTo(-w + r, -d)
  path.lineTo(w - r, -d)
  path.quadraticCurveTo(w, -d, w, -d + r)
  path.lineTo(w, d - r)
  path.quadraticCurveTo(w, d, w - r, d)
  path.lineTo(-w + r, d)
  path.quadraticCurveTo(-w, d, -w, d - r)
  path.lineTo(-w, -d + r)
  path.quadraticCurveTo(-w, -d, -w + r, -d)
  return path
}

/** A square hole centred at a world X/Z position (shape Y = -world Z once laid flat). */
export function squareHole(x: number, z: number, size: number): THREE.Path {
  const s = size / 2
  const hole = new THREE.Path()
  hole.moveTo(x - s, -z - s)
  hole.lineTo(x - s, -z + s)
  hole.lineTo(x + s, -z + s)
  hole.lineTo(x + s, -z - s)
  hole.closePath()
  return hole
}

/**
 * Extrude a shape upwards so it lies flat on the X/Z plane, bottom at y = 0.
 * Shape X maps to world X and shape Y to world -Z.
 */
export function extrudeFlat(shape: THREE.Shape, options: THREE.ExtrudeGeometryOptions): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, { curveSegments: 8, ...options })
  geo.rotateX(-Math.PI / 2)
  geo.computeBoundingBox()
  geo.translate(0, -geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals()
  return geo
}

/**
 * Rounded box whose top is smaller than its base (keycap / switch housing silhouette).
 * `inset` is how far each side moves inward by the top, in mm.
 */
export function taperedRoundedBox(opts: {
  width: number
  depth: number
  height: number
  inset: number
  radius: number
  bevel?: number
}): THREE.BufferGeometry {
  const bevel = opts.bevel ?? 0
  const shape = roundedRectPath(
    new THREE.Shape(),
    opts.width - bevel * 2,
    opts.depth - bevel * 2,
    opts.radius,
  )
  return taperedExtrude(shape, opts)
}

/**
 * A closed outline with every corner rounded, for non-rectangular keycaps. Points go around the
 * outline in order, in the shape's X/Y plane (shape Y maps to world -Z once laid flat).
 */
export function roundedPolygon(points: [x: number, y: number][], radius: number): THREE.Shape {
  const shape = new THREE.Shape()
  const n = points.length
  const toward = (from: [number, number], to: [number, number], distance: number): [number, number] => {
    const dx = to[0] - from[0]
    const dy = to[1] - from[1]
    const length = Math.hypot(dx, dy)
    return [from[0] + (dx / length) * distance, from[1] + (dy / length) * distance]
  }
  for (let i = 0; i < n; i++) {
    const prev = points[(i + n - 1) % n]
    const cur = points[i]
    const next = points[(i + 1) % n]
    // Never round further than half of either neighbouring edge.
    const r = Math.min(radius, Math.hypot(prev[0] - cur[0], prev[1] - cur[1]) / 2, Math.hypot(next[0] - cur[0], next[1] - cur[1]) / 2)
    const start = toward(cur, prev, r)
    const end = toward(cur, next, r)
    if (i === 0) shape.moveTo(start[0], start[1])
    else shape.lineTo(start[0], start[1])
    shape.quadraticCurveTo(cur[0], cur[1], end[0], end[1])
  }
  shape.closePath()
  return shape
}

/**
 * Extrude `shape` upward (bottom at y = 0) and pull the top inward, giving the sloped sides of a keycap.
 * The shape is expected to already be smaller by `bevel`, which the bevel then adds back.
 */
export function taperedExtrude(
  shape: THREE.Shape,
  opts: { height: number; inset: number; bevel?: number },
): THREE.BufferGeometry {
  const bevel = opts.bevel ?? 0
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, opts.height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  })

  // Taper: pull vertices inward in proportion to their height.
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox!
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getZ(i) - min.z) / (max.z - min.z)
    const x = pos.getX(i)
    const y = pos.getY(i)
    pos.setX(i, Math.sign(x) * Math.max(Math.abs(x) - opts.inset * t, 0))
    pos.setY(i, Math.sign(y) * Math.max(Math.abs(y) - opts.inset * t, 0))
  }
  pos.needsUpdate = true

  geo.rotateX(-Math.PI / 2)
  geo.computeBoundingBox()
  geo.translate(0, -geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals()
  return geo
}
