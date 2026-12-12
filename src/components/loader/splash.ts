/**
 * The page loading screen of both the site and the dashboard. index.html carries it for the first load;
 * a copy taken here puts it back for later waits.
 */

import { isStill } from '../../lib/a11y'

/** Matches the transition in splash.css. */
const SLIDE_MS = 850
/** Long enough to be seen as a screen rather than a flash. */
const MINIMUM_MS = 1100

const template = document.getElementById('splash')?.cloneNode(true) as HTMLElement | undefined
let shownAt = 0
let pending: ReturnType<typeof setTimeout> | undefined

export function showSplash() {
  clearTimeout(pending)
  const current = document.getElementById('splash')
  if (!template || (current && !current.classList.contains('splash--leaving'))) return
  current?.remove()
  shownAt = performance.now()
  document.getElementById('root')!.before(template.cloneNode(true))
}

/** Slides the screen off to the side, once it has been up for the minimum time. */
export function dismissSplash() {
  clearTimeout(pending)
  pending = setTimeout(() => {
    const splash = document.getElementById('splash')
    if (!splash || splash.classList.contains('splash--leaving')) return
    if (isStill()) return splash.remove()
    splash.classList.add('splash--leaving')
    splash.removeAttribute('role')
    splash.setAttribute('aria-hidden', 'true')
    // Only this element: a newer screen may have taken its place by then.
    setTimeout(() => splash.remove(), SLIDE_MS)
  }, Math.max(0, shownAt + MINIMUM_MS - performance.now()))
}
