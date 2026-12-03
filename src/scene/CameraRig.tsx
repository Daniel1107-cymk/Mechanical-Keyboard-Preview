import { useEffect, useRef } from 'react'
import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { prefersReducedMotion } from '../lib/device'
import { EXPLODED_THRESHOLD, useBuildStore } from '../store/useBuildStore'

const { ACTION } = CameraControlsImpl

type Vec3 = [number, number, number]
interface View {
  position: Vec3
  target: Vec3
  /** Width/height ratio the view is framed for; narrower screens pull the camera back. */
  fitAspect: number
  /** Override of `fitAspect` for phone-width screens. */
  narrowFitAspect?: number
}

const VIEWS = {
  assembled: { position: [0, 2.6, 3.5], target: [0, 0.12, 0], fitAspect: 2 },
  /** Three-quarter view from the front left, so every separated layer is visible. */
  // Seen at an angle, the stack is narrower than the flat keyboard, so tall phone screens need less pull-back.
  exploded: { position: [-4.4, 3.2, 7.4], target: [0, 1.55, 0], fitAspect: 1.1, narrowFitAspect: 0.75 },
} satisfies Record<string, View>

/** Width of the customizer panel plus its margin, px. Keep in step with the panel's sm:w-72. */
const SIDE_PANEL_PX = 304
/** Matches Tailwind's `sm` breakpoint, where the panel moves to the side. */
const WIDE_SCREEN_PX = 640
/** Space for the part labels left of the exploded stack on narrow screens, px. */
const LABEL_ROOM_PX = 120

/** Orbit controls plus smooth moves between the assembled, exploded and focused views. */
export function CameraRig() {
  const controls = useRef<CameraControlsImpl>(null)
  const scene = useThree((s) => s.scene)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const apart = useBuildStore((s) => s.explode > EXPLODED_THRESHOLD)
  const selectedPart = useBuildStore((s) => s.selectedPart)
  const viewScale = useBuildStore((s) => s.product.dims.viewScale)
  const firstMove = useRef(true)

  useEffect(() => {
    const c = controls.current
    if (!c) return
    // Fly between views, except on the first placement or when the user prefers reduced motion.
    const animate = !firstMove.current && !prefersReducedMotion()
    firstMove.current = false

    if (selectedPart) {
      // Centre the view on the part, keeping the current angle and zoom.
      const part = scene.getObjectByName(selectedPart)
      if (part) {
        const center = new THREE.Box3().setFromObject(part).getCenter(new THREE.Vector3())
        void c.moveTo(center.x, center.y, center.z, !prefersReducedMotion())
        return
      }
    }

    const view: View = apart ? VIEWS.exploded : VIEWS.assembled
    // Screen space kept free on each side. Wide screens: the customizer sits on the right, plus the
    // part panel on the left while apart. Narrow screens: room on the left for the part labels.
    const wide = width >= WIDE_SCREEN_PX
    const reserveRight = wide ? SIDE_PANEL_PX : 0
    const reserveLeft = apart ? (wide ? SIDE_PANEL_PX : LABEL_ROOM_PX) : 0
    const usableWidth = width - reserveLeft - reserveRight
    const fitAspect = wide ? view.fitAspect : (view.narrowFitAspect ?? view.fitAspect)
    // The views were tuned for the tenkeyless keyboard (viewScale 1), so other sizes scale the distance.
    // Apart, the stack is mostly as tall as ever, so a smaller keyboard follows its size only halfway.
    // A wider one follows it fully, so its labels (which sit just left of the case) stay clear of the panels.
    const sizeFactor = apart ? Math.max((1 + viewScale) / 2, viewScale) : viewScale
    const scale = sizeFactor * Math.max(1, fitAspect / (usableWidth / height))
    const [px, py, pz] = view.position
    const [tx, ty, tz] = view.target
    void c.setLookAt(px * scale, py * scale, pz * scale, tx, ty, tz, animate)

    // Centre the picture in the free space, without changing the viewing angle.
    const distance = Math.hypot(px * scale - tx, py * scale - ty, pz * scale - tz)
    const fov = THREE.MathUtils.degToRad((c.camera as THREE.PerspectiveCamera).fov)
    const visibleWidth = 2 * distance * Math.tan(fov / 2) * (width / height)
    const shift = ((reserveRight - reserveLeft) / 2 / width) * visibleWidth
    void c.setFocalOffset(shift, 0, 0, animate)
  }, [apart, selectedPart, viewScale, width, height, scene])

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={2.2}
      maxDistance={18}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2 - 0.06}
      smoothTime={0.45}
      draggingSmoothTime={0.1}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.NONE, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
