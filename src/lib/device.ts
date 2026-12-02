// Device and accessibility preferences, read once at load.

const media = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches

/** The user asked their system to reduce motion: skip camera fly-throughs and big animations. */
export const prefersReducedMotion = () => media('(prefers-reduced-motion: reduce)')

/** Touch-first device (phone or tablet). */
export const isTouchDevice = () => media('(pointer: coarse)')

/** Small or touch screens get lighter rendering: lower resolution and no real-time shadows. */
export const isLowPowerDevice = () => isTouchDevice() || media('(max-width: 639px)')
