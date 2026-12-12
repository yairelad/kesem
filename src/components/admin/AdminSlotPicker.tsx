import { serviceName } from '../../config'
import type { Booking, Client } from '../../lib/model'
import { addDays, hoursFor, startOfWeek, toMinutes, toTime } from '../../lib/time'
import SlotRail, { type Range } from '../booking/SlotRail'

const STEP = 15

interface Props {
  bookings: Booking[]
  clients: Client[]
  date: string
  start: string
  duration: number
  conflict: boolean
  onChange: (patch: { date?: string; start?: string }) => void
}

/** The slot rail for the owner: shows who is booked, and allows any time, including closed hours. */
export default function AdminSlotPicker({ bookings, clients, date, start, duration, conflict, onChange }: Props) {
  const live = bookings.filter((b) => b.status !== 'cancelled')
  const onDay = live.filter((b) => b.date === date)
  const periods = hoursFor(date)
  const chosen = start ? toMinutes(start) : null
  const spanOf = (b: Booking): Range => [toMinutes(b.start), toMinutes(b.start) + b.durationMin]
  const edges = [...onDay.flatMap(spanOf), ...(chosen === null ? [] : [chosen, chosen + duration])]
  const from = Math.floor(Math.min(8 * 60, ...periods.map((p) => p.open), ...edges) / 60) * 60
  const to = Math.min(24 * 60, Math.ceil(Math.max(19 * 60, ...periods.map((p) => p.close), ...edges) / 60) * 60)

  // Closed stretches are hatched but still selectable.
  const closed: Range[] = []
  let cursor = from
  for (const p of [...periods].sort((a, b) => a.open - b.open)) {
    if (p.open > cursor) closed.push([cursor, p.open])
    cursor = Math.max(cursor, p.close)
  }
  if (cursor < to) closed.push([cursor, to])

  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date), i))

  return (
    <SlotRail
      days={week.map((d) => {
        const count = live.filter((b) => b.date === d).length
        return { date: d, note: count ? `${count} ביקורים` : hoursFor(d).length ? 'פנוי' : 'סגור' }
      })}
      date={date}
      onDate={(d) => onChange({ date: d })}
      onPrev={() => onChange({ date: addDays(date, -7) })}
      onNext={() => onChange({ date: addDays(date, 7) })}
      from={from} to={to}
      blocks={[
        ...closed.map((span) => ({ span })),
        ...onDay.map((b) => ({ span: spanOf(b), label: `${clients.find((c) => c.id === b.clientId)?.name ?? b.contactName} · ${serviceName(b.serviceId)}` })),
      ]}
      starts={Array.from({ length: Math.max(0, Math.floor((to - from - duration) / STEP) + 1) }, (_, i) => from + i * STEP)}
      start={chosen} duration={duration} conflict={conflict}
      onStart={(m) => onChange({ start: toTime(m) })}
      pxPerMinute={1}
    />
  )
}
