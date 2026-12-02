import { Environment, Lightformer } from '@react-three/drei'

/** Soft studio lighting built from light panels, so no HDR file has to be downloaded. */
export function StudioLights({ shadowSize = 3 }: { shadowSize?: number }) {
  return (
    <>
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 8, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.0} position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="ring" intensity={0.8} position={[0, 3, 8]} scale={4} />
      </Environment>

      <ambientLight intensity={0.15} />
      <directionalLight
        position={[2.5, 6, 3.5]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
        shadow-camera-far={20}
      />
    </>
  )
}
