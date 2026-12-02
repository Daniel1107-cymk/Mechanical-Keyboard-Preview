import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT, PLATE_SIZE, STACK, SWITCH_CUTOUT, keyCenter } from '../dimensions'
import { extrudeFlat, roundedRectPath, squareHole } from '../geometry/shapes'

/** Metal plate that holds every switch in place. */
export function Plate() {
  const geometry = useMemo(() => {
    const shape = roundedRectPath(new THREE.Shape(), PLATE_SIZE.width, PLATE_SIZE.depth, 2)
    for (const key of LAYOUT) {
      const [x, z] = keyCenter(key)
      shape.holes.push(squareHole(x, z, SWITCH_CUTOUT))
    }
    return extrudeFlat(shape, { depth: STACK.plate.h, bevelEnabled: false })
  }, [])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color="#b9bcc2" metalness={0.9} roughness={0.32} />
    </mesh>
  )
}
