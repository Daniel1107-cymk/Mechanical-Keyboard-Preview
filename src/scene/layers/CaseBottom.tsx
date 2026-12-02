import { useMemo } from 'react'
import * as THREE from 'three'
import { useBuildStore } from '../../store/useBuildStore'
import { CASE_INNER, CASE_OUTER, CASE_RADIUS, STACK } from '../dimensions'
import { extrudeFlat, roundedRectPath } from '../geometry/shapes'
import { useAnimatedMaterial } from '../useAnimatedColor'

/** Anodised-aluminium look shared by both case halves. */
export const CASE_FINISH = { metalness: 0.35, roughness: 0.45 }

/** Open-top tray: a floor plus four walls. */
export function CaseBottom() {
  const caseColor = useBuildStore((s) => s.caseColor)

  const { walls, floor } = useMemo(() => {
    const wallShape = roundedRectPath(new THREE.Shape(), CASE_OUTER.width, CASE_OUTER.depth, CASE_RADIUS)
    wallShape.holes.push(roundedRectPath(new THREE.Path(), CASE_INNER.width, CASE_INNER.depth, 2))
    const floorShape = roundedRectPath(new THREE.Shape(), CASE_OUTER.width, CASE_OUTER.depth, CASE_RADIUS)
    return {
      walls: extrudeFlat(wallShape, { depth: STACK.caseWalls.h, bevelEnabled: false }),
      floor: extrudeFlat(floorShape, { depth: STACK.caseFloor.h, bevelEnabled: false }),
    }
  }, [])

  const material = useAnimatedMaterial(caseColor, CASE_FINISH)

  return (
    <group>
      <mesh geometry={walls} material={material} castShadow receiveShadow />
      <mesh geometry={floor} material={material} castShadow receiveShadow />
    </group>
  )
}
