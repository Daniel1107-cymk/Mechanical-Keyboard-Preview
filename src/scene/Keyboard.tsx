import type { ReactNode } from 'react'
import type { PartId } from '../store/useBuildStore'
import { CASE_INNER, CASE_OUTER, MM_TO_SCENE, PLATE_SIZE, STACK } from './dimensions'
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

const TYPING_ANGLE = (6 * Math.PI) / 180

interface LayerDef {
  id: PartId
  /** Height of the layer's bottom in the assembled keyboard, mm. */
  y: number
  /** Height of its floating label above the layer's bottom, mm. */
  labelY: number
  node: ReactNode
}

/** Bottom-to-top build order. Higher layers move further apart in the exploded view. */
const LAYERS: LayerDef[] = [
  { id: 'caseBottom', y: STACK.caseWalls.y, labelY: STACK.caseWalls.h / 2, node: <CaseBottom /> },
  {
    id: 'bottomFoam',
    y: STACK.bottomFoam.y,
    labelY: STACK.bottomFoam.h / 2,
    node: (
      <Foam
        width={CASE_INNER.width - 1}
        depth={CASE_INNER.depth - 1}
        thickness={STACK.bottomFoam.h}
        color="#55565c"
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
        width={PLATE_SIZE.width}
        depth={PLATE_SIZE.depth}
        thickness={STACK.plateFoam.h}
        color="#eeeae2"
        switchHoles
      />
    ),
  },
  { id: 'plate', y: STACK.plate.y, labelY: STACK.plate.h / 2, node: <Plate /> },
  { id: 'switches', y: STACK.switchBottom.y, labelY: 8, node: <Switches /> },
  { id: 'keycaps', y: STACK.keycap.y, labelY: STACK.keycap.h / 2, node: <Keycaps /> },
  { id: 'caseTop', y: STACK.caseTop.y, labelY: STACK.caseTop.h / 2, node: <CaseTop /> },
]

/** The whole keyboard, tilted to a typical typing angle around its front edge. */
export function Keyboard() {
  const frontZ = CASE_OUTER.depth / 2
  return (
    <group scale={MM_TO_SCENE}>
      <KeyMotionDriver />
      <ExplodeDriver />
      <group position={[0, 0, frontZ]} rotation={[TYPING_ANGLE, 0, 0]}>
        <group position={[0, 0, -frontZ]}>
          {LAYERS.map((layer, index) => (
            <Layer key={layer.id} id={layer.id} index={index} y={layer.y} labelY={layer.labelY}>
              {layer.node}
            </Layer>
          ))}
        </group>
      </group>
    </group>
  )
}
