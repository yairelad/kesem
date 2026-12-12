import { useState } from 'react'
import { config, services } from '../../config'
import { hasRoom, slotsFor } from '../../lib/slots'
import { submitRequest, useAvailability } from '../../lib/availability'
import type { Span } from '../../lib/model'
import { addDays, formatLong, hoursFor, nowInBusiness, toMinutes, toTime } from '../../lib/time'
import { Field, Select } from '../ui'
import ContactForm from './ContactForm'
import SlotRail, { type RailBlock } from './SlotRail'

const PAGE = 5
const { slotMinutes, horizonDays } = config.booking

/** What the rail hatches: closed gaps, times that already passed, and fully booked stretches. */
function blocksFor(date: string, from: number, to: number, busy: Span[]) {
  const open = hoursFor(date)
  const upcoming = new Set(slotsFor(date, slotMinutes, busy).map((s) => s.time))
  const out: RailBlock[] = []
  for (let m = from; m < to; m += slotMinutes) {
    const inside = open.some((p) => m >= p.open && m + slotMinutes <= p.close)
    const taken = inside && !hasRoom(busy, date, toTime(m), slotMinutes)
    if (inside && !taken && upcoming.has(toTime(m))) continue
    const label = taken ? 'תפוס' : undefined
    const last = out.at(-1)
    if (last && last.span[1] === m && last.label === label) last.span[1] = m + slotMinutes
    else out.push({ span: [m, m + slotMinutes], label })
  }
  return out
}

export default function SlotPicker({ onDone }: { onDone: (summary: string) => void }) {
  const { busy } = useAvailability()
  const [serviceId, setServiceId] = useState(services[0].id)
  const [picked, setPicked] = useState<string | null>(null)
  const [time, setTime] = useState<number | null>(null)
  const service = services.find((s) => s.id === serviceId)!
  const today = nowInBusiness().date

  const startsOn = (d: string) => slotsFor(d, service.durationMin, busy).filter((s) => s.available).map((s) => toMinutes(s.time))
  const openDays = Array.from({ length: horizonDays + 1 }, (_, i) => addDays(today, i)).filter((d) => slotsFor(d, service.durationMin, busy).length)
  const firstFree = (list: string[]) => list.find((d) => startsOn(d).length) ?? list[0]
  const date = picked && openDays.includes(picked) ? picked : firstFree(openDays)

  if (!date) return <p>אין כרגע מועדים לתיאום.</p>

  const page = Math.floor(openDays.indexOf(date) / PAGE)
  const pageDays = (p: number) => openDays.slice(p * PAGE, (p + 1) * PAGE)
  const pick = (d: string) => { setPicked(d); setTime(null) }

  const periods = hoursFor(date)
  const from = Math.min(...periods.map((p) => p.open))
  const to = Math.max(...periods.map((p) => p.close))
  const starts = startsOn(date)
  const chosen = time !== null && starts.includes(time) ? time : null
  const summary = chosen === null ? 'בחרו שעה' : `${service.name} · ${formatLong(date)} בשעה ${toTime(chosen)}`

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid min-w-0 content-start gap-4">
        <Field label="תחום">{(id) => <Select id={id} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>}</Field>
        <SlotRail
          days={pageDays(page).map((d) => {
            const free = startsOn(d).length
            return { date: d, note: free ? `${free} פנויים` : 'מלא', disabled: !free }
          })}
          date={date}
          onDate={pick}
          onPrev={page > 0 ? () => pick(firstFree(pageDays(page - 1))) : undefined}
          onNext={pageDays(page + 1).length ? () => pick(firstFree(pageDays(page + 1))) : undefined}
          from={from} to={to}
          blocks={blocksFor(date, from, to, busy)}
          starts={starts} start={chosen} duration={service.durationMin}
          onStart={(m) => { setPicked(date); setTime(m) }}
        />
      </div>
      <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <ContactForm ready={chosen !== null} summary={summary} onSubmit={async (c) => {
          await submitRequest({ ...c, serviceId, start: toTime(chosen!), dates: [date], kind: 'slot' })
          onDone(summary)
        }} />
      </div>
    </div>
  )
}
