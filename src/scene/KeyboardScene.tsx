import { Suspense, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { isLowPowerDevice } from '../lib/device'
import { useBuildStore } from '../store/useBuildStore'
import { CameraRig } from './CameraRig'
import { Keyboard } from './Keyboard'
import { StudioLights } from './StudioLights'

/** Reports that the keyboard has loaded, once its first frame has been drawn. */
function ReadySignal() {
  const drawn = useRef(false)
  useFrame(() => {
    if (drawn.current) return
    drawn.current = true
    requestAnimationFrame(() => useBuildStore.getState().setSceneReady())
  })
  return null
}

/** Canvas, lighting, camera and controls around the keyboard. */
export function KeyboardScene() {
  // Pause this scene while the switch close-up covers it.
  const paused = useBuildStore((s) => s.cutawayOpen)
  const sceneVersion = useBuildStore((s) => s.sceneVersion)
  const productId = useBuildStore((s) => s.product.id)
  // Phones: fewer pixels and no real-time shadows (the soft ground shadow stays).
  const [lowPower] = useState(isLowPowerDevice)

  return (
    <Canvas
      shadows={lowPower ? false : 'percentage'}
      dpr={lowPower ? [1, 1.5] : [1, 2]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ position: [0, 2.6, 3.5], fov: 32, near: 0.1, far: 100 }}
      // Clicking empty space closes the part details.
      onPointerMissed={() => useBuildStore.getState().selectPart(null)}
    >
      <StudioLights />

      <Suspense fallback={null}>
        {/* Keyed by product, so switching keyboards rebuilds every part from scratch. */}
        <Keyboard key={`${productId}:${sceneVersion}`} />
        <ReadySignal />
      </Suspense>

      <ContactShadows
        position={[0, -0.002, 0]}
        opacity={0.45}
        scale={9}
        blur={2.6}
        far={1.2}
        resolution={lowPower ? 512 : 1024}
      />

      <CameraRig />
    </Canvas>
  )
}
