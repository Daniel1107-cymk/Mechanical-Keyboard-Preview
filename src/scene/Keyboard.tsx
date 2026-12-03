import { useMemo, type ReactNode } from 'react'
import { useProduct } from '../config/hooks'
import type { ResolvedProduct } from '../config/schema'
import type { PartId } from '../store/useBuildStore'
import { MM_TO_SCENE, STACK } from './dimensions'
import { ExplodeDriver } from './explodeMotion'
import { KeyMotionDriver } from './keyMotion'
import { Layer } from './Layer'
import { CaseBottom } from './layers/CaseBottom'
import { CaseTop } from './layers/CaseTop'
import { Foam } from './layers/Foam'
import { Keycaps } from './layers/Keycaps'
import { Pcb } from './layers/Pcb'
import { Plate } from './layers/Plate'
import { Switches } from './layers/Switches'

interface LayerDef {
  id: PartId
  /** Height of the layer's bottom in the assembled keyboard, mm. */
  y: number
  /** Height of its floating label above the layer's bottom, mm. */
  labelY: number
  node: ReactNode
}

/** Bottom-to-top build order. Higher layers move further apart in the exploded view. */
function buildLayers({ dims }: ResolvedProduct): LayerDef[] {
  return [
    { id: 'caseBottom', y: STACK.caseWalls.y, labelY: STACK.caseWalls.h / 2, node: <CaseBottom /> },
    {
      id: 'bottomFoam',
      y: STACK.bottomFoam.y,
      labelY: STACK.bottomFoam.h / 2,
      node: (
        <Foam
          width={dims.caseInner.width - 1}
          depth={dims.caseInner.depth - 1}
          thickness={STACK.bottomFoam.h}
          color="#55565c"
          part="bottomFoam"
        />
      ),
    },
    { id: 'pcb', y: STACK.pcb.y, labelY: STACK.pcb.h / 2, node: <Pcb /> },
    {
      id: 'plateFoam',
      y: STACK.plateFoam.y,
      labelY: STACK.plateFoam.h / 2,
      node: (
        <Foam
          width={dims.plateSize.width}
          depth={dims.plateSize.depth}
          thickness={STACK.plateFoam.h}
          color="#eeeae2"
          part="plateFoam"
          switchHoles
        />
      ),
    },
    { id: 'plate', y: STACK.plate.y, labelY: STACK.plate.h / 2, node: <Plate /> },
    { id: 'switches', y: STACK.switchBottom.y, labelY: 8, node: <Switches /> },
    { id: 'keycaps', y: STACK.keycap.y, labelY: STACK.keycap.h / 2, node: <Keycaps /> },
    { id: 'caseTop', y: STACK.caseTop.y, labelY: STACK.caseTop.h / 2, node: <CaseTop /> },
  ]
}

/** The whole keyboard, tilted to the product's typing angle around its front edge. */
export function Keyboard() {
  const product = useProduct()
  const layers = useMemo(() => buildLayers(product), [product])
  const frontZ = product.dims.caseOuter.depth / 2
  const tilt = (product.tiltDeg * Math.PI) / 180

  return (
    <group scale={MM_TO_SCENE}>
      <KeyMotionDriver />
      <ExplodeDriver />
      <group position={[0, 0, frontZ]} rotation={[tilt, 0, 0]}>
        <group position={[0, 0, -frontZ]}>
          {layers.map((layer, index) => (
            <Layer key={layer.id} id={layer.id} index={index} y={layer.y} labelY={layer.labelY}>
              {layer.node}
            </Layer>
          ))}
        </group>
      </group>
    </group>
  )
}
