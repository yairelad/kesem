import { config } from '../config'
import type { Cadence, Span } from './model'
import { addDays, addMonths, hoursFor, nowInBusiness, toMinutes, toTime } from './time'

const { slotMinutes, slotCapacity, minNoticeMinutes } = config.booking

export const overlaps = (a: Span, b: Span) =>
  a.date === b.date && toMinutes(a.start) < toMinutes(b.start) + b.durationMin && toMinutes(b.start) < toMinutes(a.start) + a.durationMin

export function hasRoom(busy: Span[], date: string, start: string, durationMin: number) {
  const wanted = { date, start, durationMin }
  return busy.filter((b) => b.status !== 'cancelled' && overlaps(b, wanted)).length < slotCapacity
}

/** Slots inside opening hours; `available` is false when already booked. Past and too-soon slots are omitted. */
export function slotsFor(date: string, durationMin: number, busy: Span[]) {
  const now = nowInBusiness()
  if (date < now.date) return []
  return hoursFor(date).flatMap((p) => {
    const out: { time: string; available: boolean }[] = []
    for (let m = p.open; m + durationMin <= p.close; m += slotMinutes) {
      if (date === now.date && m < now.minutes + minNoticeMinutes) continue
      out.push({ time: toTime(m), available: hasRoom(busy, date, toTime(m), durationMin) })
    }
    return out
  })
}

/** Dates of a series from `from` through `to` inclusive. */
export function occurrences(from: string, to: string, cadence: Cadence) {
  if (cadence === 'once') return [from]
  const out: string[] = []
  for (let i = 0; i < 60; i++) {
    const d = cadence === 'monthly' ? addMonths(from, i) : addDays(from, i * (cadence === 'weekly' ? 7 : 14))
    if (d === null) continue
    if (d > to) break
    out.push(d)
  }
  return out
}
