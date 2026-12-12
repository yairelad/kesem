import { useEffect, useState } from 'react'

/** Never hold the page back longer than this, whatever is still downloading. */
const LIMIT_MS = 8000
/** Long enough to see the splash even when everything is cached. */
const MINIMUM_MS = 1100
let loadedOnce = false

export interface Preload { src: string; srcSet?: string; sizes?: string }

function image({ src, srcSet, sizes }: Preload) {
  return new Promise<void>((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => resolve()
    if (sizes) img.sizes = sizes
    if (srcSet) img.srcset = srcSet
    img.src = src
  })
}

/** True once the first-screen images and the fonts have arrived (or failed, or taken too long). */
export function usePageResources(images: Preload[], fonts: [font: string, sample: string][]) {
  const [ready, setReady] = useState(loadedOnce)
  useEffect(() => {
    if (loadedOnce) return
    let live = true
    const done = () => { loadedOnce = true; if (live) setReady(true) }
    const timer = setTimeout(done, LIMIT_MS)
    const shown = new Promise((resolve) => setTimeout(resolve, MINIMUM_MS))
    void Promise.allSettled([shown, ...images.map(image), ...fonts.map(([f, sample]) => document.fonts.load(f, sample))]).then(done)
    return () => { live = false; clearTimeout(timer) }
    // The lists are fixed for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return ready
}
