/** Guards half-filled admin forms: pressing anything outside one asks whether to keep editing or discard. */
import { useCallback, useEffect, useRef } from 'react'
import { notify } from '../../lib/store'
import { confirmAction } from '../ui/confirm'

interface Draft {
  dirty: boolean
  discard: () => void
  /** Already thrown away, though the form may still be on screen while it animates out. */
  dropped: boolean
}
interface Guarded { el: HTMLElement; draft: Draft }

const guarded = new Set<Guarded>()
const unsaved = () => [...guarded].filter((g) => g.draft.dirty && !g.draft.dropped && g.el.isConnected)

/** Returns a ref for the element that holds the fields. Presses inside it are never interrupted. */
export function useUnsaved(dirty: boolean, discard: () => void) {
  const draft = useRef<Draft>({ dirty, discard, dropped: false })
  useEffect(() => {
    const d = draft.current
    d.dirty = dirty
    d.discard = discard
    if (!dirty) d.dropped = false
  })
  return useCallback((el: HTMLElement | null) => {
    if (!el) return
    const entry = { el, draft: draft.current }
    guarded.add(entry)
    return () => { guarded.delete(entry) }
  }, [])
}

// Phone links only hand over to the dialer, so they leave the form as it is.
const PRESSABLE = 'button, a[href]:not([href^="tel:"]), summary, input[type="checkbox"], label:has(input[type="checkbox"])'

export function useUnsavedGuard() {
  useEffect(() => {
    let asking = false
    let replaying = false

    function onClick(event: MouseEvent) {
      if (replaying || !(event.target instanceof Element)) return
      const control = event.target.closest<HTMLElement>(PRESSABLE)
      if (!control || control.closest('dialog, .Toastify, [data-a11y]')) return
      const leaving = unsaved().filter((g) => !g.el.contains(control))
      if (!leaving.length) return
      event.preventDefault()
      event.stopPropagation()
      if (asking) return
      asking = true
      void confirmAction('יש שינויים שלא נשמרו.', 'לבטל שינויים', 'להמשיך לערוך').then((discard) => {
        asking = false
        if (!discard) return
        for (const g of leaving) {
          g.draft.dropped = true
          g.draft.discard()
        }
        notify('info', 'השינויים בוטלו')
        // Once the form has reset, carry out the press that was held back.
        setTimeout(() => {
          if (!control.isConnected) return
          replaying = true
          control.click()
          replaying = false
        })
      })
    }
    // Reloading or closing the tab gets the browser's own warning.
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (unsaved().length) event.preventDefault()
    }

    document.addEventListener('click', onClick, true)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [])
}
