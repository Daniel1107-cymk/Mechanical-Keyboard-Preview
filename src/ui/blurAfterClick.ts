import type { PointerEvent } from 'react'

/** Drop focus after a mouse click so typing goes to the 3D keyboard, not the control. */
export const blurAfterClick = (e: PointerEvent<HTMLElement>) => e.currentTarget.blur()
