import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useProduct } from '../../config/hooks'
import { STACK, SWITCH_CUTOUT } from '../dimensions'
import { extrudeFlat, roundedRectPath, squareHole } from '../geometry/shapes'

/** Metal plate that holds every switch in place. */
export function Plate() {
  const { layout, dims } = useProduct()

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
      <meshStandardMaterial color="#b9bcc2" metalness={0.9} roughness={0.32} />
    </mesh>
  )
}
