/**
 * Day strip and draggable day rail, adapted from the Kokonut UI "Slot Picker"
 * (https://kokonutui.com/docs/inputs/slot-picker, MIT, @dorianbaffier).
 * Changed: controlled by the caller, Hebrew and right-to-left, project color tokens,
 * and shared by the public site (free gaps only) and the admin panel (any time).
 */
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useStill } from '../../lib/a11y'
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { DAY_NAMES, formatLong, formatShort, toTime, weekday } from '../../lib/time'
import { cx } from '../ui'

/** Minutes from midnight. */
export type Range = [number, number]
export interface RailDay { date: string; note: string; disabled?: boolean }
export interface RailBlock { span: Range; label?: string }

interface Props {
  days: RailDay[]
  date: string
  onDate: (date: string) => void
  onPrev?: () => void
  onNext?: () => void
  /** First and last minute shown on the rail. */
  from: number
  to: number
  /** Taken or closed stretches. */
  blocks: RailBlock[]
  /** Every minute a visit may start at, ascending. */
  starts: number[]
  start: number | null
  duration: number
  onStart: (start: number) => void
  /** Marks the chosen visit as clashing (the admin may place it anyway). */
  conflict?: boolean
  pxPerMinute?: number
}

const HATCH = 'repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 6px)'
const range = (start: number, duration: number) => `${toTime(start)}–${toTime(start + duration)}`

/** The start that fits closest to where the hand is. */
function nearest(starts: number[], target: number) {
  let best: number | null = null
  for (const s of starts) if (best === null || Math.abs(s - target) < Math.abs(best - target)) best = s
  return best
}

export default function SlotRail({ days, date, onDate, onPrev, onNext, from, to, blocks, starts, start, duration, onStart, conflict, pxPerMinute: px = 1.2 }: Props) {
  const [ghost, setGhost] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const visit = useRef<HTMLButtonElement>(null)
  const grab = useRef(0)
  const layoutId = useId()
  const spring = useStill() ? { duration: 0 } : { type: 'spring' as const, duration: 0.35, bounce: 0 }
  const hours: number[] = []
  for (let t = Math.ceil(from / 60) * 60; t <= to; t += 60) hours.push(t)
  const pct = (minutes: number) => `${(minutes / (to - from)) * 100}%`
  const top = (minute: number) => pct(minute - from)
  // Natural height on phones and tablets; on desktop it shrinks to fit the window.
  const size = { '--rail': `${(to - from) * px}px` } as CSSProperties
  const tall = 'h-(--rail) lg:h-[clamp(14.5rem,calc(100svh-33rem),26rem)]'

  const minuteAt = (clientY: number) => {
    const box = rail.current!.getBoundingClientRect()
    return from + ((clientY - box.top) / box.height) * (to - from)
  }
  const onVisit = (at: number) => start !== null && at >= start && at <= start + duration
  const place = (next: number | null) => { if (next !== null && next !== start) onStart(next) }

  function onDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    const at = minuteAt(e.clientY)
    const held = onVisit(at)
    // A finger on empty rail may be scrolling the page; a tap is handled by onClick.
    if (e.pointerType === 'touch' && !held) return
    grab.current = held ? at - start! : duration / 2
    if (!held) place(nearest(starts, at - duration / 2))
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
    setGhost(null)
  }
  function onMove(e: PointerEvent<HTMLDivElement>) {
    const at = minuteAt(e.clientY)
    if (dragging) return place(nearest(starts, at - grab.current))
    setGhost(e.pointerType === 'mouse' && !onVisit(at) ? nearest(starts, at - duration / 2) : null)
  }
  function onTap(e: MouseEvent<HTMLDivElement>) {
    // detail 0 is a keyboard activation, handled by the button below.
    if (e.detail === 0) return
    const at = minuteAt(e.clientY)
    if (!onVisit(at)) place(nearest(starts, at - duration / 2))
  }
  function onKey(e: KeyboardEvent) {
    if (start === null) return
    const earlier = starts.filter((s) => s < start)
    const later = starts.filter((s) => s > start)
    const moves: Record<string, number | undefined> = { ArrowUp: earlier.at(-1), ArrowDown: later[0], Home: starts[0], End: starts.at(-1) }
    if (!(e.key in moves)) return
    e.preventDefault()
    place(moves[e.key] ?? null)
  }

  const nav = 'grid h-11 w-11 place-items-center rounded-md text-ink hover:bg-sunken disabled:opacity-30 sm:h-auto sm:w-9'

  return (
    <div className="min-w-0">
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
        {/* RTL: "previous" sits on the right and points right. */}
        <button type="button" className={nav} aria-label="ימים קודמים" disabled={!onPrev} onClick={onPrev}><CaretRight className="size-5" /></button>
        <div key={days[0]?.date} className={cx('fade order-first col-span-2 grid min-w-0 gap-1 sm:order-none sm:col-span-1 sm:grid-flow-col sm:auto-cols-fr', days.length > 5 ? 'grid-cols-4' : 'grid-flow-col auto-cols-fr')}>
          {days.map((d) => {
            const active = d.date === date
            return (
              <button key={d.date} type="button" aria-pressed={active} aria-label={`${formatLong(d.date)}, ${d.note}`} disabled={d.disabled} onClick={() => onDate(d.date)}
                className={cx('relative flex min-w-0 flex-col items-center rounded-md py-2 leading-tight lg:py-1 disabled:cursor-not-allowed', !active && !d.disabled && 'hover:bg-sunken')}>
                {active && <motion.span layoutId={layoutId} transition={spring} className="absolute inset-0 rounded-md border-2 border-brand bg-peach/40" />}
                <span className="relative max-w-full text-center text-xs text-muted">{DAY_NAMES[weekday(d.date)]}</span>
                <bdi dir="ltr" className={cx('relative font-display text-[0.9375rem] tabular-nums sm:text-lg', d.disabled && 'text-muted opacity-50')}>{formatShort(d.date)}</bdi>
                <span className={cx('relative max-w-full text-center text-[0.6875rem]', d.disabled ? 'text-muted opacity-60' : 'text-secondary')}>{d.note}</span>
              </button>
            )
          })}
        </div>
        <button type="button" className={cx(nav, 'justify-self-end')} aria-label="ימים הבאים" disabled={!onNext} onClick={onNext}><CaretLeft className="size-5" /></button>
      </div>

      <div className="mt-5 flex gap-2 lg:mt-4">
        <div aria-hidden className={cx('relative w-11 shrink-0', tall)} style={size}>
          {hours.map((t) => <bdi dir="ltr" key={t} className="absolute end-0 -translate-y-1/2 text-xs text-muted tabular-nums" style={{ top: top(t) }}>{toTime(t)}</bdi>)}
        </div>
        <div ref={rail} className={cx('relative min-w-0 flex-1 select-none', tall, dragging ? 'cursor-grabbing' : 'cursor-pointer')} style={size}
          onPointerDown={onDown} onPointerMove={onMove} onClick={onTap}
          onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)} onPointerLeave={() => setGhost(null)}>
          {start === null && (
            <button type="button" className="pointer-events-none absolute inset-0 rounded-md" disabled={!starts.length}
              aria-label={`${formatLong(date)}: לא נבחרה שעה. Enter יבחר את השעה הפנויה הראשונה, ואז החצים מזיזים.`}
              onClick={(e) => { if (e.detail === 0) { place(starts[0] ?? null); requestAnimationFrame(() => visit.current?.focus()) } }} />
          )}
          {hours.map((t) => <span key={t} className="absolute inset-x-0 border-t-2 border-line" style={{ top: top(t) }} />)}
          {blocks.map((b, i) => (
            <div key={`${date}-${i}`} className={cx('fade absolute inset-x-0 overflow-hidden text-line-strong', b.label && 'rounded-sm border-2 border-line-strong bg-sunken')}
              style={{ top: top(b.span[0]), height: pct(b.span[1] - b.span[0]), backgroundImage: HATCH }}>
              {b.label && <span className="block truncate px-2 text-[0.6875rem] font-semibold leading-4 text-muted">{b.label}</span>}
            </div>
          ))}
          {ghost !== null && ghost !== start && (
            <div className="pointer-events-none absolute inset-x-0 overflow-hidden rounded-sm border-2 border-dashed border-brand bg-peach/70 px-2 text-xs font-semibold leading-4" style={{ top: top(ghost), height: pct(duration) }}>
              <bdi dir="ltr">{range(ghost, duration)}</bdi>
            </div>
          )}
          {start !== null && (
            <motion.div key={date} className="absolute inset-x-0" initial={false} animate={{ top: top(start), height: pct(duration) }} transition={spring}>
              <button ref={visit} type="button" onKeyDown={onKey} aria-label={`${formatLong(date)}, ${range(start, duration)}${conflict ? ', מתנגש' : ''}. החצים למעלה ולמטה מזיזים.`}
                className={cx('pop press-soft flex size-full touch-none items-center justify-center overflow-hidden min-h-4.5 rounded-sm border-2 text-sm font-bold leading-none tabular-nums lg:text-xs shadow-sm', dragging ? 'cursor-grabbing!' : 'cursor-grab!',
                  conflict ? 'border-bad bg-bad-bg text-bad' : 'border-transparent bg-brand text-brand-ink')}>
                <bdi dir="ltr">{range(start, duration)}</bdi>
              </button>
            </motion.div>
          )}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">לוחצים על שעה פנויה, ואפשר לגרור כדי להזיז.</p>
    </div>
  )
}
