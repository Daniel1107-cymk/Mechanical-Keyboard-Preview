import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { usePartChoice, useProduct } from '../../config/hooks'
import { useBuildStore } from '../../store/useBuildStore'
import { CASE_RADIUS, STACK } from '../dimensions'
import { extrudeFlat, roundedRectPath } from '../geometry/shapes'
import { useAnimatedMaterial } from '../useAnimatedColor'

const BEVEL = 0.8

/** Top frame that surrounds the keys and hides the plate edges. */
export function CaseTop() {
  const caseColor = useBuildStore((s) => s.caseColor)
  const { dims, caseFinish } = useProduct()
  const { caseOuter, keyArea } = dims

  const geometry = useMemo(() => {
    const shape = roundedRectPath(
      new THREE.Shape(),
      caseOuter.width - BEVEL * 2,
      caseOuter.depth - BEVEL * 2,
      CASE_RADIUS,
    )
    shape.holes.push(
      roundedRectPath(new THREE.Path(), keyArea.width + 4 + BEVEL * 2, keyArea.depth + 4 + BEVEL * 2, 2.5),
    )
    return extrudeFlat(shape, {
      depth: STACK.caseTop.h - BEVEL * 2,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 3,
    })
  }, [caseOuter, keyArea])
  useEffect(() => () => geometry.dispose(), [geometry])

  // Its own material (not shared with the bottom) so each half can fade separately in the exploded view.
  const choice = usePartChoice('caseFinish')
  const material = useAnimatedMaterial(caseColor, {
    metalness: choice?.metalness ?? caseFinish.metalness,
    roughness: choice?.roughness ?? caseFinish.roughness,
  })

  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
}
