import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { prefersReducedMotion } from '../lib/device'

/** How quickly colours blend to a new choice (higher is faster). */
const SPEED = 9

/**
 * Smoothly blends `color` toward `target` whenever the target changes.
 * The first value is applied immediately so nothing fades in on page load.
 */
export function useAnimatedColor(color: THREE.Color, target: string) {
  const [goal] = useState(() => new THREE.Color(target))
  const settled = useRef(false)

  useEffect(() => {
    goal.set(target)
    if (!settled.current || prefersReducedMotion()) {
      color.copy(goal)
      settled.current = true
    }
  }, [color, goal, target])

  useFrame((_, dt) => {
    if (color.equals(goal)) return
    color.lerp(goal, 1 - Math.exp(-dt * SPEED))
    // Snap once the difference can't be seen, so the check above stops the work.
    if (Math.abs(color.r - goal.r) + Math.abs(color.g - goal.g) + Math.abs(color.b - goal.b) < 0.002) {
      color.copy(goal)
    }
  })
}

/** A material that lives as long as the component, with its colour animating toward `color`. */
export function useAnimatedMaterial(color: string, params: THREE.MeshStandardMaterialParameters) {
  const [material] = useState(() => new THREE.MeshStandardMaterial({ ...params, color }))
  useEffect(() => () => material.dispose(), [material])
  // The finish can change after the material is made (a store's choice of case finish).
  const { metalness, roughness } = params
  useEffect(() => {
    if (metalness !== undefined) material.metalness = metalness
    if (roughness !== undefined) material.roughness = roughness
  }, [material, metalness, roughness])
  useAnimatedColor(material.color, color)
  return material
}

/** A colour object animating toward `target`, for props that are re-read every frame (text colour). */
export function useAnimatedColorValue(target: string): THREE.Color {
  const [color] = useState(() => new THREE.Color(target))
  useAnimatedColor(color, target)
  return color
}
