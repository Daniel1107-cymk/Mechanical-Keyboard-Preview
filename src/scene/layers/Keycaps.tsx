import { memo, useCallback, useRef } from 'react'
import { Text } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import fontUrl from '@fontsource/inter/files/inter-latin-600-normal.woff?url'
import { useCurrentKeycapSet, useProduct } from '../../config/hooks'
import type { KeyDef, KeyRole } from '../../data/layouts/types'
import { pressKey, releaseKey } from '../../input/keyActions'
import { EXPLODED_THRESHOLD, useBuildStore } from '../../store/useBuildStore'
import { STACK, U } from '../dimensions'
import { KEY_TRAVEL_MM, getKeyTravel } from '../keyMotion'
import { roundedPolygon, taperedExtrude, taperedRoundedBox } from '../geometry/shapes'
import { useAnimatedColorValue, useAnimatedMaterial } from '../useAnimatedColor'

const GAP = 1 // space between neighbouring keycaps, mm

const isApart = () => useBuildStore.getState().explode > EXPLODED_THRESHOLD
const TOP_INSET = 2.8

const BEVEL = 0.9

/**
 * The L-shaped ISO Enter, drawn around its stem. Its top (back) half is 1.5u wide and its lower
 * (front) half 1.25u wide, right-aligned, so the stem sits 0.625u from the right edge.
 */
function isoEnterGeometry() {
  // The outline sits this far inside the key's true edge: half the gap to neighbours, plus the
  // bevel, which grows the outline back out.
  const d = GAP / 2 + BEVEL
  const right = 0.625 * U - d
  const leftLower = -0.625 * U + d
  const leftTop = -0.875 * U + d
  const front = -U + d
  const back = U - d
  const step = d // the edge where the narrower half starts (middle of the key, moved inward)
  return taperedExtrude(
    roundedPolygon(
      [
        [leftLower, front],
        [right, front],
        [right, back],
        [leftTop, back],
        [leftTop, step],
        [leftLower, step],
      ],
      2,
    ),
    { height: STACK.keycap.h, inset: TOP_INSET, bevel: BEVEL },
  )
}

// One geometry per keycap size, shared by every key of that size (and every keyboard).
const geometryCache = new Map<string, THREE.BufferGeometry>()
function keycapGeometry(def: KeyDef) {
  const name = `${def.shape ?? 'rect'}:${def.w}x${def.h}`
  let geo = geometryCache.get(name)
  if (!geo) {
    geo =
      def.shape === 'iso-enter'
        ? isoEnterGeometry()
        : taperedRoundedBox({
            width: def.w * U - GAP,
            depth: def.h * U - GAP,
            height: STACK.keycap.h,
            inset: TOP_INSET,
            radius: 2,
            bevel: BEVEL,
          })
    geometryCache.set(name, geo)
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
  /** Position of the key's centre on the X/Z plane, mm. */
  x: number
  z: number
  material: THREE.Material
  /** Shared, animated colour object; the text re-reads it every frame. */
  legendColor: THREE.Color
  groups: Map<string, THREE.Group>
  onPress: (code: string, e: ThreeEvent<PointerEvent>) => void
}

const Keycap = memo(function Keycap({ def, x, z, material, legendColor, groups, onPress }: KeycapProps) {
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
      <mesh geometry={keycapGeometry(def)} material={material} castShadow receiveShadow />
      {glyph && (
        <Text
          font={fontUrl}
          fontSize={fontSize}
          color={legendColor}
          anchorX="center"
          anchorY="middle"
          // The ISO Enter's label goes in the middle of its wider top half, not over the stem.
          position={[def.shape === 'iso-enter' ? -0.125 * U : 0, STACK.keycap.h + 0.02, def.shape === 'iso-enter' ? -0.5 * U : 0]}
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
  const set = useCurrentKeycapSet()
  const { layout, dims } = useProduct()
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
      {layout.map((def) => {
        const [x, z] = dims.keyCenter(def)
        return (
          <Keycap
            key={def.code}
            def={def}
            x={x}
            z={z}
            material={materials[def.role]}
            legendColor={legendColors[def.role]}
            groups={groups}
            onPress={onPress}
          />
        )
      })}
    </group>
  )
}
