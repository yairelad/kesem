import { List, X } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { config } from '../../config'
import { useStill } from '../../lib/a11y'
import { navigate } from '../../lib/router'
import { openStatus } from '../../lib/time'
import { Badge, Brand, buttonClass } from '../ui'

function useOpenStatus() {
  const [status, setStatus] = useState(() => openStatus())
  useEffect(() => {
    const t = setInterval(() => setStatus(openStatus()), 30_000)
    return () => clearInterval(t)
  }, [])
  return status
}

// The open menu's clip reaches below its box, so the shadow stays.
const hidden = { clipPath: 'inset(0% 0% 100% 0%)', opacity: 0 }
const shown = { clipPath: 'inset(0% 0% -15% 0%)', opacity: 1 }

const sections = [['departments', 'מה בחנות'], ['gallery', 'גלריה'], ['reviews', 'דירוג'], ['visit', 'שעות והגעה']]

export default function Header() {
  const status = useOpenStatus()
  const [open, setOpen] = useState(false)
  const still = useStill()
  const header = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const link = 'nav-link inline-flex min-h-11 min-w-11 items-center justify-center text-[0.9375rem] font-medium text-ink hover:text-brand'
  const row = 'press-soft flex min-h-12 items-center border-b-2 border-line font-medium text-ink hover:text-brand'
  // "Open now · closes at…" in full on desktop; on phones the state over a bare 24-hour time.
  const [state, detail] = status.label.split(' · ')
  const toAdmin = (e: MouseEvent) => { e.preventDefault(); setOpen(false); navigate('/admin') }

  // The open menu closes on Escape, a tap outside the header, or when the window grows to desktop width.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    const onPointer = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) setOpen(false) }
    const desktop = window.matchMedia('(min-width: 64rem)')
    const onResize = () => { if (desktop.matches) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    desktop.addEventListener('change', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
      desktop.removeEventListener('change', onResize)
    }
  }, [open])

  return (
    <header ref={header} className="sticky top-0 z-30 border-b-2 border-line bg-bg">
      <div className="page flex max-w-wide! flex-wrap items-center gap-x-2 py-2 sm:gap-x-4 lg:py-2.5">
        <a href="#top" onClick={() => setOpen(false)} className="min-w-0 max-[23rem]:[&_span]:text-lg max-[23rem]:[&_svg]:hidden"><Brand name={config.shortName} /></a>
        <a href="#visit" onClick={() => setOpen(false)} className="ms-auto flex min-h-11 min-w-0 items-center lg:ms-0 [&>span]:max-lg:min-w-28 [&>span]:max-lg:justify-center [&>span]:max-lg:gap-2">
          <Badge tone={status.open ? 'ok' : 'neutral'}>
            <span className="size-2 shrink-0 rounded-full bg-current" aria-hidden />
            <span className="grid min-w-0 justify-items-center whitespace-nowrap text-xs leading-tight lg:flex lg:gap-1 lg:text-sm">
              <span>{state}</span>
              {detail && <><span className="hidden lg:inline">·</span><span className="hidden font-medium lg:inline">{detail}</span></>}
              <span className="text-[0.6875rem] font-medium tabular-nums lg:hidden">{status.short}</span>
            </span>
          </Badge>
          <span className="sr-only">, לשעות הפתיחה</span>
        </a>
        <nav aria-label="ניווט ראשי" className="ms-auto hidden items-center gap-5 lg:flex">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`} className={link}>{label}</a>)}
          {config.features.enableAdminDashboard && <a href="/admin" onClick={toAdmin} className={link}>ניהול</a>}
        </nav>
        <a href="#booking" className={`hidden! lg:inline-flex! ${buttonClass()}`}>תיאום ביקור</a>
        <button ref={toggle} type="button" aria-expanded={open} aria-controls={open ? 'mobile-menu' : undefined} aria-label={open ? 'סגירת התפריט' : 'פתיחת התפריט'}
          onClick={() => setOpen(!open)} className="-me-2 grid size-11 shrink-0 place-items-center rounded-md text-ink hover:text-brand lg:hidden">
          {/* Both icons share the cell and turn into one another. */}
          <List className={`col-start-1 row-start-1 size-7 transition duration-300 ${open ? 'rotate-90 scale-50 opacity-0' : ''}`} aria-hidden />
          <X className={`col-start-1 row-start-1 size-7 transition duration-300 ${open ? '' : '-rotate-90 scale-50 opacity-0'}`} aria-hidden />
        </button>
      </div>
      {/* Revealed by clipping, never by animating the height: measuring an "auto" height restores the old scroll
          position, which cancels the scroll to the section that was just tapped. */}
      <AnimatePresence>
      {open && <motion.nav id="mobile-menu" aria-label="תפריט" className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b-2 border-line bg-bg shadow-lg lg:hidden"
        initial={hidden} animate={shown} exit={hidden} transition={still ? { duration: 0 } : { duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
        <div className="page stagger grid pb-5">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className={row}>{label}</a>)}
          <a href="#booking" onClick={() => setOpen(false)} className={row}>תיאום ביקור</a>
          {config.features.enableAdminDashboard && <a href="/admin" onClick={toAdmin} className={row}>ניהול</a>}
        </div>
      </motion.nav>}
      </AnimatePresence>
    </header>
  )
}
