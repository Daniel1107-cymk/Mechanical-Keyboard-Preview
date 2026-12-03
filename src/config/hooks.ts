import type { KeycapSet } from '../data/keycapSets'
import type { CustomPartId, PartChoice } from '../data/partChoices'
import type { SwitchDef } from '../data/switches'
import { useBuildStore } from '../store/useBuildStore'
import type { ResolvedProduct } from './schema'

/** The keyboard currently shown. */
export const useProduct = (): ResolvedProduct => useBuildStore((s) => s.product)

/** The selected switch. */
export const useCurrentSwitch = (): SwitchDef =>
  useBuildStore((s) => s.product.switches.find((sw) => sw.id === s.switchId) ?? s.product.switches[0])

/** The selected version of a part (a brass plate, ...), or undefined when the keyboard offers none for it. */
export const usePartChoice = (part: CustomPartId): PartChoice | undefined =>
  useBuildStore((s) => {
    const offered = s.product.partChoices[part]
    return offered?.find((c) => c.id === s.parts[part]) ?? offered?.[0]
  })

/** The selected keycap set. */
export const useCurrentKeycapSet = (): KeycapSet =>
  useBuildStore((s) => s.product.keycapSets.find((k) => k.id === s.keycapSetId) ?? s.product.keycapSets[0])
