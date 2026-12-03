import { useEffect } from 'react'
import { useBuildStore } from '../store/useBuildStore'

/** Black or white, whichever reads better on `hex` (WCAG relative luminance). */
export function readableTextOn(hex: string): '#ffffff' | '#111111' {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2)
  // White text wins on dark colours; the cut-off balances contrast with each.
  return luminance > 0.4 ? '#111111' : '#ffffff'
}

/** Applies the store's accent colour and page title. */
export function useBranding() {
  const brand = useBuildStore((s) => s.brand)

  useEffect(() => {
    const root = document.documentElement.style
    if (brand.accent) {
      root.setProperty('--accent', brand.accent)
      root.setProperty('--accent-fg', readableTextOn(brand.accent))
    } else {
      root.removeProperty('--accent')
      root.removeProperty('--accent-fg')
    }
    document.title = brand.title ?? (brand.name === 'Keyboard Preview' ? document.title : brand.name)
  }, [brand])
}
