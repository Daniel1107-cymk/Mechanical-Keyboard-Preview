import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { usePartChoice, useProduct } from '../../config/hooks'
import { PART_LOOK_DEFAULTS } from '../../data/partChoices'
import { STACK, SWITCH_CUTOUT } from '../dimensions'
import { extrudeFlat, roundedRectPath, squareHole } from '../geometry/shapes'

/** Metal plate that holds every switch in place. */
export function Plate() {
  const { layout, dims } = useProduct()
  const look = { ...PART_LOOK_DEFAULTS.plate, ...usePartChoice('plate') }

  const geometry = useMemo(() => {
    const shape = roundedRectPath(new THREE.Shape(), dims.plateSize.width, dims.plateSize.depth, 2)
    for (const key of layout) {
      const [x, z] = dims.keyCenter(key)
      shape.holes.push(squareHole(x, z, SWITCH_CUTOUT))
    }
    return extrudeFlat(shape, { depth: STACK.plate.h, bevelEnabled: false })
  }, [layout, dims])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={look.color} metalness={look.metalness} roughness={look.roughness} />
    </mesh>
  )
}
