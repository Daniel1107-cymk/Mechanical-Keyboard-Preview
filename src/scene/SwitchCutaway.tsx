import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useCurrentSwitch } from '../config/hooks'
import { isLowPowerDevice } from '../lib/device'
import { ACTUATION_MM, SWITCH_TRAVEL_MM, stepCutaway, cutaway } from './cutawayMotion'
import { StudioLights } from './StudioLights'
import { useAnimatedMaterial } from './useAnimatedColor'

export type CutawayMode = 'cut' | 'xray'

// All sizes in mm, with y = 0 at the underside of the bottom housing.
const BOTTOM_H = 5
const TOP_H = 6.6
const TOP_Y = BOTTOM_H + TOP_H // top of the top housing
const STEM_BODY = { y: 8, h: 3.2 } // the block the spring pushes on
const CROSS_H = 4
const SPRING = { bottom: 0.6, radius: 2.2, wire: 0.22, turns: 6 }
const SPRING_REST = STEM_BODY.y - SPRING.bottom
// On the cut-away (left) side, so nothing stands between them and the camera.
const LEAF = { x: -3.6, w: 3.2, h: 6.5, t: 0.25, baseY: 0.5, fixedZ: -5.6, movingZ: -4.9 }
/** Moving-leaf tilt: held open by the stem, then resting on the fixed leaf. */
const LEAF_OPEN = 0.12
const LEAF_CLOSED = -Math.atan((LEAF.movingZ - LEAF.fixedZ - LEAF.t) / LEAF.h)

/**
 * Keeps only the right half (x ≥ 0). The camera looks in from the left, so the contact leaves at the
 * back are seen side-on and their tipping motion is easy to follow.
 */
const CUT_PLANE = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Square frustum with open ends (a housing wall), via a 4-sided cylinder turned 45°. */
function squareTube(bottomHalf: number, topHalf: number, height: number) {
  const geo = new THREE.CylinderGeometry(topHalf * Math.SQRT2, bottomHalf * Math.SQRT2, height, 4, 1, true)
  geo.rotateY(Math.PI / 4)
  geo.translate(0, height / 2, 0)
  return geo
}

/** Flat square plate with a square hole in the middle, lying in the X/Z plane. */
function squareRing(half: number, holeHalf: number) {
  const shape = new THREE.Shape()
  shape.moveTo(-half, -half)
  shape.lineTo(half, -half)
  shape.lineTo(half, half)
  shape.lineTo(-half, half)
  shape.closePath()
  const hole = new THREE.Path()
  hole.moveTo(-holeHalf, -holeHalf)
  hole.lineTo(-holeHalf, holeHalf)
  hole.lineTo(holeHalf, holeHalf)
  hole.lineTo(holeHalf, -holeHalf)
  hole.closePath()
  shape.holes.push(hole)
  const geo = new THREE.ShapeGeometry(shape)
  geo.rotateX(-Math.PI / 2)
  return geo
}

class Helix extends THREE.Curve<THREE.Vector3> {
  radius: number
  turns: number
  height: number
  constructor(radius: number, turns: number, height: number) {
    super()
    this.radius = radius
    this.turns = turns
    this.height = height
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * this.turns * Math.PI * 2
    return target.set(Math.cos(a) * this.radius, t * this.height, Math.sin(a) * this.radius)
  }
}

function createGeometries() {
  const crossA = new THREE.BoxGeometry(4.1, CROSS_H, 1.3)
  const crossB = new THREE.BoxGeometry(1.3, CROSS_H, 4.1)
  ;[crossA, crossB].forEach((g) => g.translate(0, STEM_BODY.y + STEM_BODY.h + CROSS_H / 2, 0))

  const body = new THREE.BoxGeometry(6, STEM_BODY.h, 6)
  body.translate(0, STEM_BODY.y + STEM_BODY.h / 2, 0)
  const pole = new THREE.CylinderGeometry(1, 1, 4, 16)
  pole.translate(0, STEM_BODY.y - 2, 0)
  // Leg on the back of the stem that holds the contact leaves apart until the key is pressed.
  const leg = new THREE.BoxGeometry(2, 3.4, 0.6)
  leg.translate(LEAF.x, STEM_BODY.y - 0.5, -3.6)

  const leaf = new THREE.BoxGeometry(LEAF.w, LEAF.h, LEAF.t)
  leaf.translate(0, LEAF.h / 2, 0)

  return {
    bottomWalls: squareTube(7, 7, BOTTOM_H),
    bottomFloor: new THREE.BoxGeometry(14, 0.8, 14).translate(0, 0.4, 0),
    topWalls: squareTube(7.8, 5.4, TOP_H).translate(0, BOTTOM_H, 0),
    topLid: squareRing(5.4, 3.4).translate(0, TOP_Y, 0),
    centerPost: new THREE.CylinderGeometry(1.9, 1.9, 3, 24).translate(0, -1.5, 0),
    pin: new THREE.CylinderGeometry(0.5, 0.5, 3.3, 12).translate(0, -1.65, 0),
    crossA,
    crossB,
    body,
    pole,
    leg,
    jacket: new THREE.BoxGeometry(7.2, 1.4, 7.2),
    spring: new THREE.TubeGeometry(new Helix(SPRING.radius, SPRING.turns, SPRING_REST), 240, SPRING.wire, 8),
    leaf,
    contactDot: new THREE.SphereGeometry(0.6, 16, 12),
  }
}

/** A housing material that is either sliced open or see-through. */
function useHousingMaterial(color: string, mode: CutawayMode) {
  const material = useAnimatedMaterial(color, { roughness: 0.35, side: THREE.DoubleSide })
  useEffect(() => {
    const xray = mode === 'xray'
    material.clippingPlanes = xray ? [] : [CUT_PLANE]
    material.clipShadows = true
    material.transparent = xray
    material.opacity = xray ? 0.28 : 1
    material.depthWrite = !xray
    material.needsUpdate = true
  }, [material, mode])
  return material
}

function SwitchModel({ mode }: { mode: CutawayMode }) {
  const sw = useCurrentSwitch()
  const geo = useMemo(createGeometries, [])

  const bottomMat = useHousingMaterial(sw.bottomHousingColor, mode)
  const topMat = useHousingMaterial(sw.topHousingColor, mode)
  const stemMat = useAnimatedMaterial(sw.stemColor, { roughness: 0.4 })
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 1, roughness: 0.25 }), [])
  // Not fully metallic: a perfect mirror would reflect the dark inside of the housing and look black.
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e3b35e', metalness: 0.45, roughness: 0.35 }), [])
  const jacketMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f2f4f7', roughness: 0.4 }), [])
  const contactMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#e3b35e', metalness: 0.45, roughness: 0.35, emissive: '#22c55e', emissiveIntensity: 0 }),
    [],
  )
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])
  useEffect(
    () => () => [metal, brass, jacketMat, contactMat].forEach((m) => m.dispose()),
    [metal, brass, jacketMat, contactMat],
  )

  const stem = useRef<THREE.Group>(null)
  const spring = useRef<THREE.Mesh>(null)
  const movingLeaf = useRef<THREE.Group>(null)
  const jacket = useRef<THREE.Mesh>(null)

  useFrame((_, dt) => {
    stepCutaway(dt)
    const x = cutaway.getTravel()
    const drop = x * SWITCH_TRAVEL_MM

    if (stem.current) stem.current.position.y = -drop
    if (spring.current) spring.current.scale.y = (SPRING_REST - drop) / SPRING_REST

    // The contacts close at the actuation point.
    const closed = smoothstep(ACTUATION_MM / SWITCH_TRAVEL_MM - 0.04, ACTUATION_MM / SWITCH_TRAVEL_MM, x)
    if (movingLeaf.current) movingLeaf.current.rotation.x = THREE.MathUtils.lerp(LEAF_OPEN, LEAF_CLOSED, closed)
    contactMat.emissiveIntensity = closed > 0.99 ? 1.4 : 0

    // Clicky switches: the click jacket stays put, then snaps down just before actuation.
    if (jacket.current) jacket.current.position.y = STEM_BODY.y - 0.2 - 1.3 * smoothstep(0.42, 0.46, x)
  })

  return (
    <group scale={0.1} position={[0, 0.34, 0]}>
      {/* Housings */}
      <mesh geometry={geo.bottomWalls} material={bottomMat} castShadow receiveShadow />
      <mesh geometry={geo.bottomFloor} material={bottomMat} castShadow receiveShadow />
      <mesh geometry={geo.centerPost} material={bottomMat} castShadow />
      <mesh geometry={geo.topWalls} material={topMat} castShadow receiveShadow />
      <mesh geometry={geo.topLid} material={topMat} castShadow receiveShadow />

      {/* Metal pins that are soldered (or plugged) into the PCB */}
      <mesh geometry={geo.pin} material={brass} position={[-3.81, 0, -2.54]} castShadow />
      <mesh geometry={geo.pin} material={brass} position={[2.54, 0, -5.08]} castShadow />

      {/* Spring */}
      <mesh ref={spring} geometry={geo.spring} material={metal} position={[0, SPRING.bottom, 0]} castShadow />

      {/* Contact leaves: fixed one at the back, moving one that tips onto it */}
      <mesh geometry={geo.leaf} material={brass} position={[LEAF.x, LEAF.baseY, LEAF.fixedZ]} castShadow />
      <group ref={movingLeaf} position={[LEAF.x, LEAF.baseY, LEAF.movingZ]}>
        <mesh geometry={geo.leaf} material={brass} castShadow />
        {/* Lights up green while the contacts touch; on the side facing the camera. */}
        <mesh geometry={geo.contactDot} material={contactMat} position={[-LEAF.w / 2 + 0.6, LEAF.h - 0.7, 0.3]} />
      </group>

      {/* Stem: everything here moves down together */}
      <group ref={stem}>
        <mesh geometry={geo.body} material={stemMat} castShadow />
        <mesh geometry={geo.crossA} material={stemMat} castShadow />
        <mesh geometry={geo.crossB} material={stemMat} castShadow />
        <mesh geometry={geo.pole} material={stemMat} castShadow />
        <mesh geometry={geo.leg} material={stemMat} castShadow />
        {sw.type === 'clicky' && <mesh ref={jacket} geometry={geo.jacket} material={jacketMat} castShadow />}
      </group>
    </group>
  )
}

/** A single large switch that can be pressed, sliced open or made see-through. */
export function SwitchCutawayScene({ mode }: { mode: CutawayMode }) {
  useEffect(() => () => cutaway.reset(), [])
  const [lowPower] = useState(isLowPowerDevice)

  return (
    <Canvas
      shadows={lowPower ? false : 'percentage'}
      dpr={lowPower ? [1, 1.5] : [1, 2]}
      // From the cut-open left side, slightly in front.
      camera={{ position: [-4.3, 2.4, 2.4], fov: 35, near: 0.05, far: 50 }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true
      }}
    >
      <StudioLights shadowSize={2} />
      <Suspense fallback={null}>
        <SwitchModel mode={mode} />
      </Suspense>
      <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={5} blur={2.2} far={1} resolution={512} />
      <OrbitControls
        makeDefault
        target={[0, 0.85, 0]}
        enablePan={false}
        enableDamping
        minDistance={1.6}
        maxDistance={7}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </Canvas>
  )
}
