import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useProduct } from '../../config/hooks'
import { SWITCH_CUTOUT } from '../dimensions'
import { extrudeFlat, roundedRectPath, squareHole } from '../geometry/shapes'

interface FoamProps {
  width: number
  depth: number
  thickness: number
  color: string
  /** Cut a hole for every switch (plate foam). */
  switchHoles?: boolean
}

/** Sound-dampening foam sheet. */
export function Foam({ width, depth, thickness, color, switchHoles = false }: FoamProps) {
  const { layout, dims } = useProduct()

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
      <meshStandardMaterial color={color} roughness={1} metalness={0} />
    </mesh>
  )
}
