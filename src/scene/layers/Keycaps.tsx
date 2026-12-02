import { memo, useCallback, useRef } from 'react'
import { Text } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import fontUrl from '@fontsource/inter/files/inter-latin-600-normal.woff?url'
import { getKeycapSet } from '../../data/keycapSets'
import type { KeyDef, KeyRole } from '../../data/layouts/tkl'
import { pressKey, releaseKey } from '../../input/keyActions'
import { EXPLODED_THRESHOLD, useBuildStore } from '../../store/useBuildStore'
import { LAYOUT, STACK, U, keyCenter } from '../dimensions'
import { KEY_TRAVEL_MM, getKeyTravel } from '../keyMotion'
import { taperedRoundedBox } from '../geometry/shapes'
import { useAnimatedColorValue, useAnimatedMaterial } from '../useAnimatedColor'

const GAP = 1 // space between neighbouring keycaps, mm

const isApart = () => useBuildStore.getState().explode > EXPLODED_THRESHOLD
const TOP_INSET = 2.8

// One geometry per keycap width, shared by every key of that width.
const geometryCache = new Map<number, THREE.BufferGeometry>()
function keycapGeometry(widthU: number) {
  let geo = geometryCache.get(widthU)
  if (!geo) {
    geo = taperedRoundedBox({
      width: widthU * U - GAP,
      depth: U - GAP,
      height: STACK.keycap.h,
      inset: TOP_INSET,
      radius: 2,
      bevel: 0.9,
    })
    geometryCache.set(widthU, geo)
  }
  return geo
}

// The bundled font has ↑ and ↓ but not ← and →, so those are drawn as a rotated ↑.
const LEGEND_GLYPH: Record<string, [glyph: string, rotation: number]> = {
  '←': ['↑', Math.PI / 2],
  '→': ['↑', -Math.PI / 2],
}

interface KeycapProps {
  def: KeyDef
  material: THREE.Material
  /** Shared, animated colour object; the text re-reads it every frame. */
  legendColor: THREE.Color
  groups: Map<string, THREE.Group>
  onPress: (code: string, e: ThreeEvent<PointerEvent>) => void
}

const Keycap = memo(function Keycap({ def, material, legendColor, groups, onPress }: KeycapProps) {
  const [x, z] = keyCenter(def)
  const [glyph, glyphRotation] = LEGEND_GLYPH[def.legend] ?? [def.legend, 0]
  const fontSize = glyph.length > 1 ? 2.6 : 4.4

  return (
    <group
      ref={(g) => {
        if (g) groups.set(def.code, g)
        else groups.delete(def.code)
      }}
      position={[x, 0, z]}
      name={def.code}
      onPointerDown={(e) => onPress(def.code, e)}
      onPointerOver={() => !isApart() && (document.body.style.cursor = 'pointer')}
      onPointerOut={() => !isApart() && (document.body.style.cursor = '')}
    >
      <mesh geometry={keycapGeometry(def.w)} material={material} castShadow receiveShadow />
      {glyph && (
        <Text
          font={fontUrl}
          fontSize={fontSize}
          color={legendColor}
          anchorX="center"
          anchorY="middle"
          position={[0, STACK.keycap.h + 0.02, 0]}
          rotation={[-Math.PI / 2, 0, glyphRotation]}
        >
          {glyph}
        </Text>
      )}
    </group>
  )
})

/** Every keycap with its legend. Keys move down while pressed and can be clicked. */
export function Keycaps() {
  const set = getKeycapSet(useBuildStore((s) => s.keycapSetId))
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null
  const groups = useRef(new Map<string, THREE.Group>()).current

  // One material and legend colour per key role, blending smoothly when the keycap set changes.
  const capParams = { roughness: 0.62, metalness: 0 }
  const materials: Record<KeyRole, THREE.Material> = {
    alpha: useAnimatedMaterial(set.colors.alpha.cap, capParams),
    mod: useAnimatedMaterial(set.colors.mod.cap, capParams),
    accent: useAnimatedMaterial(set.colors.accent.cap, capParams),
  }
  const legendColors: Record<KeyRole, THREE.Color> = {
    alpha: useAnimatedColorValue(set.colors.alpha.legend),
    mod: useAnimatedColorValue(set.colors.mod.legend),
    accent: useAnimatedColorValue(set.colors.accent.legend),
  }

  useFrame(() => {
    groups.forEach((group, code) => {
      group.position.y = -getKeyTravel(code) * KEY_TRAVEL_MM
    })
  })

  // Clicking a key presses it until the mouse button is released anywhere.
  // The camera can't be rotated meanwhile, so a small mouse movement doesn't spin the view.
  const onPress = useCallback(
    (code: string, e: ThreeEvent<PointerEvent>) => {
      // While the keyboard is apart, clicking selects the whole keycap layer instead.
      if (e.button !== 0 || isApart()) return
      e.stopPropagation()
      if (controls) controls.enabled = false
      pressKey(code)
      const release = () => {
        releaseKey(code)
        if (controls) controls.enabled = true
        window.removeEventListener('pointerup', release)
        window.removeEventListener('pointercancel', release)
      }
      window.addEventListener('pointerup', release)
      window.addEventListener('pointercancel', release)
    },
    [controls],
  )

  return (
    <group>
      {LAYOUT.map((def) => (
        <Keycap
          key={def.code}
          def={def}
          material={materials[def.role]}
          legendColor={legendColors[def.role]}
          groups={groups}
          onPress={onPress}
        />
      ))}
    </group>
  )
}
