import { useRef, type ReactNode } from 'react'
import { Html } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useProduct } from '../config/hooks'
import { EXPLODED_THRESHOLD, useBuildStore, type PartId } from '../store/useBuildStore'
import { EXPLODE_GAP_MM, getExplode } from './explodeMotion'

/** How see-through the other parts become while one is selected. */
const FADED_OPACITY = 0.12
/** Brightness added to a hovered part. */
const HOVER_GLOW = 0.16

const isApart = () => useBuildStore.getState().explode > EXPLODED_THRESHOLD

interface Look {
  glow: number
  opacity: number
}

/** Apply glow and transparency to every material in the layer. */
function applyLook(root: THREE.Object3D, look: Look) {
  const transparent = look.opacity < 0.995
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const m of materials) {
      if (m.transparent !== transparent) {
        m.transparent = transparent
        m.depthWrite = !transparent
        m.needsUpdate = true
      }
      m.opacity = look.opacity
      if ('emissive' in m) (m as THREE.MeshStandardMaterial).emissive.setScalar(look.glow * HOVER_GLOW)
    }
  })
}

/** Move `value` part of the way to `target`, landing on it once the difference can't be seen. */
const approach = (value: number, target: number, ease: number) => {
  const next = value + (target - value) * ease
  return Math.abs(target - next) < 0.001 ? target : next
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

interface LayerProps {
  id: PartId
  /** Position in the stack, bottom = 0. Higher layers move further when exploded. */
  index: number
  /** Height of the layer's bottom when assembled, mm. */
  y: number
  /** Where to put the floating label, relative to the layer's bottom, mm. */
  labelY: number
  children: ReactNode
}

/** One part of the keyboard: moves when exploded, glows on hover, fades when another part is selected. */
export function Layer({ id, index, y, labelY, children }: LayerProps) {
  const { dims, parts } = useProduct()
  const group = useRef<THREE.Group>(null)
  const label = useRef<HTMLButtonElement>(null)
  const look = useRef<Look>({ glow: 0, opacity: 1 }).current
  /** What the materials show now (new materials start unlit and opaque), so a settled layer is left alone. */
  const shown = useRef<Look>({ glow: 0, opacity: 1 }).current

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const explode = getExplode()
    g.position.y = y + explode * index * EXPLODE_GAP_MM

    const { hoveredPart, selectedPart } = useBuildStore.getState()
    const faded = selectedPart !== null && selectedPart !== id
    const ease = 1 - Math.exp(-dt * 12)
    look.glow = approach(look.glow, hoveredPart === id ? 1 : 0, ease)
    look.opacity = approach(look.opacity, faded ? FADED_OPACITY : 1, ease)
    if (look.glow !== shown.glow || look.opacity !== shown.opacity) {
      applyLook(g, look)
      shown.glow = look.glow
      shown.opacity = look.opacity
    }

    const el = label.current
    if (el) {
      const visible = smoothstep(0.3, 0.7, explode) * (faded ? 0.45 : 1)
      el.style.opacity = visible.toFixed(3)
      el.style.pointerEvents = visible > 0.3 ? 'auto' : 'none'
      el.dataset.active = String(hoveredPart === id || selectedPart === id)
    }
  })

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!isApart()) return
    e.stopPropagation()
    useBuildStore.getState().hoverPart(id)
    document.body.style.cursor = 'pointer'
  }
  const onPointerOut = () => {
    if (useBuildStore.getState().hoveredPart !== id) return
    useBuildStore.getState().hoverPart(null)
    document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isApart() || e.delta > 4) return // ignore drags that rotate the camera
    e.stopPropagation()
    useBuildStore.getState().selectPart(id)
  }

  return (
    <group ref={group} name={id} onPointerOver={onPointerOver} onPointerOut={onPointerOut} onClick={onClick}>
      {children}
      <Html position={[-dims.caseOuter.width / 2 - 6, labelY, 0]} zIndexRange={[20, 0]}>
        <button
          ref={label}
          type="button"
          onClick={(e) => {
            // Stop the click reaching the canvas, which would treat it as a click on empty space.
            e.stopPropagation()
            useBuildStore.getState().selectPart(id)
          }}
          onPointerEnter={() => useBuildStore.getState().hoverPart(id)}
          onPointerLeave={() => useBuildStore.getState().hoverPart(null)}
          style={{ opacity: 0, pointerEvents: 'none' }}
          className="-translate-x-full -translate-y-1/2 whitespace-nowrap rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-stone-700 shadow-sm ring-1 ring-stone-900/10 backdrop-blur transition-colors data-[active=true]:bg-accent data-[active=true]:text-accent-fg"
        >
          {parts[id].name}
        </button>
      </Html>
    </group>
  )
}
