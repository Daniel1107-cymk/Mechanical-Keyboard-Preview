import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { usePartChoice, useProduct } from '../../config/hooks'
import { SWITCH_CUTOUT } from '../dimensions'
import { extrudeFlat, roundedRectPath, squareHole } from '../geometry/shapes'

interface FoamProps {
  width: number
  depth: number
  thickness: number
  /** The colour when the store offers no choice of foam. */
  color: string
  /** Which part this is, so the store's chosen version can change its colour. */
  part: 'plateFoam' | 'bottomFoam'
  /** Cut a hole for every switch (plate foam). */
  switchHoles?: boolean
}

/** Sound-dampening foam sheet. */
export function Foam({ width, depth, thickness, color, part, switchHoles = false }: FoamProps) {
  const { layout, dims } = useProduct()
  const shown = usePartChoice(part)?.color ?? color

  const geometry = useMemo(() => {
    const shape = roundedRectPath(new THREE.Shape(), width, depth, 1.5)
    if (switchHoles) {
      for (const key of layout) {
        const [x, z] = dims.keyCenter(key)
        shape.holes.push(squareHole(x, z, SWITCH_CUTOUT + 0.6))
      }
    }
    return extrudeFlat(shape, { depth: thickness, bevelEnabled: false })
  }, [width, depth, thickness, switchHoles, layout, dims])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial color={shown} roughness={1} metalness={0} />
    </mesh>
  )
}
