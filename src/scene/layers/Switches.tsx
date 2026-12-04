import { useEffect, useMemo, useRef } from 'react'
import { Instance, Instances } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useCurrentSwitch, useProduct } from '../../config/hooks'
import { STACK } from '../dimensions'
import { taperedRoundedBox } from '../geometry/shapes'
import { KEY_TRAVEL_MM, getKeyTravel } from '../keyMotion'
import { useAnimatedMaterial } from '../useAnimatedColor'

function createSwitchGeometries() {
  const bottom = new THREE.BoxGeometry(13.8, STACK.switchBottom.h, 13.8)
  bottom.translate(0, STACK.switchBottom.h / 2, 0)

  const top = taperedRoundedBox({
    width: 15.6,
    depth: 15.6,
    height: STACK.switchTop.h,
    inset: 2.4,
    radius: 1,
    bevel: 0.4,
  })

  // The "+" shaped stem that the keycap plugs onto.
  const armA = new THREE.BoxGeometry(4.1, STACK.stem.h, 1.3)
  const armB = new THREE.BoxGeometry(1.3, STACK.stem.h, 4.1)
  const stem = mergeGeometries([armA, armB])!
  armA.dispose()
  armB.dispose()
  stem.translate(0, STACK.stem.h / 2, 0)

  return { bottom, top, stem }
}

const STEM_Y = STACK.stem.y - STACK.switchBottom.y

/** One switch under every key: bottom housing, top housing and stem. Stems move with their keys. */
export function Switches() {
  const sw = useCurrentSwitch()
  const { layout: LAYOUT, dims } = useProduct()
  const keyCenter = dims.keyCenter
  const geo = useMemo(createSwitchGeometries, [])
  // Free the GPU buffers when the keyboard is rebuilt or the page closes it.
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])
  const stems = useRef(new Map<string, THREE.Object3D>()).current

  useFrame(() => {
    stems.forEach((stem, code) => {
      stem.position.y = STEM_Y - getKeyTravel(code) * KEY_TRAVEL_MM
    })
  })

  // Colours blend smoothly when a different switch is picked.
  const bottomMaterial = useAnimatedMaterial(sw.bottomHousingColor, { roughness: 0.55 })
  const topMaterial = useAnimatedMaterial(sw.topHousingColor, { roughness: 0.35 })
  const stemMaterial = useAnimatedMaterial(sw.stemColor, { roughness: 0.4 })

  const housings = [
    { key: 'bottom', geometry: geo.bottom, y: 0, material: bottomMaterial },
    { key: 'top', geometry: geo.top, y: STACK.switchTop.y - STACK.switchBottom.y, material: topMaterial },
  ]

  return (
    <group>
      {housings.map((part) => (
        <Instances
          key={part.key}
          limit={LAYOUT.length}
          geometry={part.geometry}
          material={part.material}
          castShadow
          receiveShadow
        >
          {LAYOUT.map((k) => {
            const [x, z] = keyCenter(k)
            return <Instance key={k.code} position={[x, part.y, z]} />
          })}
        </Instances>
      ))}
      <Instances limit={LAYOUT.length} geometry={geo.stem} material={stemMaterial} castShadow receiveShadow>
        {LAYOUT.map((k) => {
          const [x, z] = keyCenter(k)
          return (
            <Instance
              key={k.code}
              ref={(obj: THREE.Object3D | null) => {
                if (obj) stems.set(k.code, obj)
                else stems.delete(k.code)
              }}
              position={[x, STEM_Y, z]}
            />
          )
        })}
      </Instances>
    </group>
  )
}
