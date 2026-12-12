/** The floating accessibility menu, on every page. Sized in px, so it stays usable while the page text grows. */
import { ArrowCounterClockwise, PersonArmsSpread, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { DEFAULTS, SCALES, setA11y, useA11y } from '../../lib/a11y'
import { navigate } from '../../lib/router'
import { cx } from '../ui'

const toggles = [
  ['contrast', 'ניגודיות גבוהה'],
  ['links', 'הדגשת קישורים'],
  ['font', 'גופן קריא'],
  ['still', 'עצירת אנימציות'],
] as const

export default function AccessibilityMenu() {
  const settings = useA11y()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!open) return
    title.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    const onPointer = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer) }
  }, [open])

  const toStatement = (e: MouseEvent) => { e.preventDefault(); setOpen(false); navigate('/accessibility') }
  const option = 'min-h-[44px] rounded-[10px] border-2 px-[12px] font-semibold'
  const state = (on: boolean) => (on ? 'border-brand bg-brand text-brand-ink' : 'border-control bg-surface text-ink')

  return (
    // data-a11y: using the menu never counts as leaving a half-filled admin form.
    <div ref={box} data-a11y className="fixed bottom-[16px] left-[16px] z-40 text-[15px] leading-[1.4]">
      {open && (
        <div id="a11y-panel" role="dialog" aria-labelledby="a11y-title" className="enter absolute bottom-[60px] left-0 grid max-h-[calc(100dvh-100px)] w-[min(290px,calc(100vw-32px))] gap-[12px] overflow-y-auto rounded-[16px] border-2 border-control bg-surface p-[16px] text-ink shadow-lg">
          <div className="flex items-center justify-between gap-[8px]">
            <h2 id="a11y-title" ref={title} tabIndex={-1} className="text-[19px] outline-none">תפריט נגישות</h2>
            <button type="button" aria-label="סגירת תפריט הנגישות" onClick={() => { setOpen(false); trigger.current?.focus() }} className="grid size-[44px] place-items-center rounded-[10px]"><X className="size-[20px]" aria-hidden /></button>
          </div>
          <fieldset className="grid gap-[6px]">
            <legend className="mb-[6px] font-semibold">גודל טקסט</legend>
            <div className="grid grid-cols-4 gap-[6px]">
              {SCALES.map((s) => <button key={s} type="button" aria-pressed={settings.scale === s} onClick={() => setA11y({ scale: s })} className={cx(option, 'px-0!', state(settings.scale === s))}><bdi dir="ltr">{s}%</bdi></button>)}
            </div>
          </fieldset>
          {toggles.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={settings[key]} onClick={() => setA11y({ [key]: !settings[key] })} className={cx(option, 'text-start', state(settings[key]))}>{label}</button>
          ))}
          <button type="button" onClick={() => setA11y(DEFAULTS)} className={cx(option, 'flex items-center justify-center gap-[8px] border-control')}><ArrowCounterClockwise className="size-[18px]" aria-hidden />איפוס ההגדרות</button>
          <a href="/accessibility" onClick={toStatement} className="flex min-h-[44px] items-center justify-center font-semibold text-secondary underline">הצהרת נגישות</a>
        </div>
      )}
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={open ? 'a11y-panel' : undefined} aria-label="תפריט נגישות" onClick={() => setOpen(!open)}
        className="grid size-[48px] place-items-center rounded-full border-2 border-white bg-secondary-fill text-white shadow-lg">
        <PersonArmsSpread weight="bold" className="size-[26px]" aria-hidden />
      </button>
    </div>
  )
}
