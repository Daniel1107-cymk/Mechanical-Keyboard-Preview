import { useMemo } from 'react'
import * as THREE from 'three'
import { useBuildStore } from '../../store/useBuildStore'
import { CASE_OUTER, CASE_RADIUS, KEY_AREA, STACK } from '../dimensions'
import { extrudeFlat, roundedRectPath } from '../geometry/shapes'
import { useAnimatedMaterial } from '../useAnimatedColor'
import { CASE_FINISH } from './CaseBottom'

const BEVEL = 0.8

/** Top frame that surrounds the keys and hides the plate edges. */
export function CaseTop() {
  const caseColor = useBuildStore((s) => s.caseColor)

  const geometry = useMemo(() => {
    const shape = roundedRectPath(
      new THREE.Shape(),
      CASE_OUTER.width - BEVEL * 2,
      CASE_OUTER.depth - BEVEL * 2,
      CASE_RADIUS,
    )
    shape.holes.push(
      roundedRectPath(new THREE.Path(), KEY_AREA.width + 4 + BEVEL * 2, KEY_AREA.depth + 4 + BEVEL * 2, 2.5),
    )
    return extrudeFlat(shape, {
      depth: STACK.caseTop.h - BEVEL * 2,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 3,
    })
  }, [])

  // Its own material (not shared with the bottom) so each half can fade separately in the exploded view.
  const material = useAnimatedMaterial(caseColor, CASE_FINISH)

  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
}
