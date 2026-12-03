import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { usePartChoice, useProduct } from '../../config/hooks'
import { useBuildStore } from '../../store/useBuildStore'
import { CASE_RADIUS, STACK } from '../dimensions'
import { extrudeFlat, roundedRectPath } from '../geometry/shapes'
import { useAnimatedMaterial } from '../useAnimatedColor'

/** Open-top tray: a floor plus four walls. */
export function CaseBottom() {
  const caseColor = useBuildStore((s) => s.caseColor)
  const { dims, caseFinish } = useProduct()
  const { caseInner, caseOuter } = dims

  const { walls, floor } = useMemo(() => {
    const wallShape = roundedRectPath(new THREE.Shape(), caseOuter.width, caseOuter.depth, CASE_RADIUS)
    wallShape.holes.push(roundedRectPath(new THREE.Path(), caseInner.width, caseInner.depth, 2))
    const floorShape = roundedRectPath(new THREE.Shape(), caseOuter.width, caseOuter.depth, CASE_RADIUS)
    return {
      walls: extrudeFlat(wallShape, { depth: STACK.caseWalls.h, bevelEnabled: false }),
      floor: extrudeFlat(floorShape, { depth: STACK.caseFloor.h, bevelEnabled: false }),
    }
  }, [caseInner, caseOuter])
  useEffect(
    () => () => {
      walls.dispose()
      floor.dispose()
    },
    [walls, floor],
  )

  const choice = usePartChoice('caseFinish')
  const material = useAnimatedMaterial(caseColor, {
    metalness: choice?.metalness ?? caseFinish.metalness,
    roughness: choice?.roughness ?? caseFinish.roughness,
  })

  return (
    <group>
      <mesh geometry={walls} material={material} castShadow receiveShadow />
      <mesh geometry={floor} material={material} castShadow receiveShadow />
    </group>
  )
}
