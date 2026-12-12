/** The visitor's accessibility choices: kept in the browser, applied to <html> as classes (a11y.css). */
import { useReducedMotion } from 'motion/react'
import { useSyncExternalStore } from 'react'

export const SCALES = [100, 125, 150, 200] as const
export interface A11y { scale: (typeof SCALES)[number]; contrast: boolean; links: boolean; font: boolean; still: boolean }
export const DEFAULTS: A11y = { scale: 100, contrast: false, links: false, font: false, still: false }

const KEY = 'a11y'
const listeners = new Set<() => void>()

function stored(): A11y {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<A11y>
    return {
      scale: SCALES.find((s) => s === saved.scale) ?? 100,
      contrast: saved.contrast === true, links: saved.links === true, font: saved.font === true, still: saved.still === true,
    }
  } catch {
    return DEFAULTS
  }
}

function apply(s: A11y) {
  const root = document.documentElement
  // Almost every size on the site is in rem, so the root size scales text and spacing together.
  root.style.fontSize = s.scale === 100 ? '' : `${s.scale}%`
  root.classList.toggle('a11y-large', s.scale > 100)
  for (const name of ['contrast', 'links', 'font', 'still'] as const) root.classList.toggle(`a11y-${name}`, s[name])
}

let settings = stored()
apply(settings)

export function setA11y(patch: Partial<A11y>) {
  settings = { ...settings, ...patch }
  apply(settings)
  try { localStorage.setItem(KEY, JSON.stringify(settings)) } catch { /* Storage may be blocked; the choice lasts for this visit. */ }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useA11y = () => useSyncExternalStore(subscribe, () => settings)

/** Motion is off when the device asks for that, or the visitor chose it here. */
export const isStill = () => settings.still || matchMedia('(prefers-reduced-motion: reduce)').matches
export function useStill() {
  const system = useReducedMotion()
  return useA11y().still || !!system
}
