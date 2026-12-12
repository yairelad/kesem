import { CaretLeft, CaretRight, Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import { config, serviceName } from '../../config'
import { overlaps } from '../../lib/slots'
import { CADENCE_LABEL, STATUS_LABEL, type Booking, type Status } from '../../lib/model'
import { setBookingStatus, useBusinessStore } from '../../lib/store'
import { addDays, formatLong, formatShort, hoursFor, nowInBusiness, startOfWeek, toMinutes, toTime } from '../../lib/time'
import { Badge, Button, Card, cx, Segmented, Select, type Tone } from '../ui'
import BookingForm from './BookingForm'
import { Expand, Item, Presence } from '../ui/motion'

const TONE: Record<Status, Tone> = { pending: 'warn', confirmed: 'ok', completed: 'neutral', cancelled: 'bad' }

export default function ScheduleCalendar() {
  const { bookings, clients } = useBusinessStore()
  const today = nowInBusiness().date
  const [view, setView] = useState<'day' | 'week'>('week')
  const [cursor, setCursor] = useState(today)
  const [adding, setAdding] = useState(false)
  const days = view === 'day' ? [cursor] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i))
  const step = view === 'day' ? 1 : 7
  const pendingElsewhere = bookings.filter((b) => b.status === 'pending' && b.date >= today && !days.includes(b.date)).sort((a, b) => a.date.localeCompare(b.date))

  const conflicts = (b: Booking) => b.status !== 'cancelled' && bookings.filter((o) => o.id !== b.id && o.status !== 'cancelled' && overlaps(o, b)).length >= config.booking.slotCapacity

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
        <div className="flex w-full justify-center sm:w-auto"><Segmented label="תצוגה" value={view} onChange={setView} options={[{ value: 'day', label: 'יום' }, { value: 'week', label: 'שבוע' }]} /></div>
        <div className="flex w-full justify-center gap-2 sm:w-auto">
        <Button variant="secondary" aria-label="הקודם" onClick={() => setCursor(addDays(cursor, -step))}><CaretRight className="size-5" /></Button>
        <Button variant="secondary" onClick={() => setCursor(today)}>היום</Button>
        <Button variant="secondary" aria-label="הבא" onClick={() => setCursor(addDays(cursor, step))}><CaretLeft className="size-5" /></Button>
        </div>
        <p className="w-full text-center font-semibold sm:w-auto" aria-live="polite">{view === 'day' ? formatLong(cursor) : `${formatShort(days[0])} – ${formatShort(days[6])}`}</p>
        <Button className="w-full sm:ms-auto sm:w-auto" onClick={() => setAdding(true)}><Plus className="size-5" aria-hidden />ביקור חדש</Button>
      </div>
      <Expand gap={16}>{adding && <BookingForm defaultDate={cursor} onClose={() => setAdding(false)} />}</Expand>
      {pendingElsewhere.length > 0 && (
        <p className="rounded-md bg-warn-bg px-4 py-3 text-warn">
          {pendingElsewhere.length} בקשות ממתינות מחוץ לתצוגה. <button type="button" className="font-bold underline" onClick={() => setCursor(pendingElsewhere[0].date)}>מעבר לקרובה ({formatShort(pendingElsewhere[0].date)})</button>
        </p>
      )}
      <div key={`${view}-${days[0]}`} className="stagger grid gap-3">
        {days.map((d) => {
          const list = bookings.filter((b) => b.date === d).sort((a, b) => a.start.localeCompare(b.start))
          const hours = hoursFor(d).map((p) => `${toTime(p.open)}–${toTime(p.close)}`).join(', ')
          return (
            <Card key={d} className={cx(d === today && 'border-brand!')}>
              <h3 className="flex flex-wrap items-baseline gap-2 text-lg">{formatLong(d)}<span className="font-sans text-sm text-muted">{hours ? <bdi dir="ltr">{hours}</bdi> : 'סגור'}</span></h3>
              {!list.length ? <p className="text-sm text-muted">אין ביקורים.</p> : (
                <ul className="relative mt-2 divide-y-2 divide-line">
                  <Presence>
                  {list.map((b) => {
                    const client = clients.find((c) => c.id === b.clientId)
                    return (
                      <Item key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                        <bdi dir="ltr" className="w-24 font-semibold tabular-nums">{b.start}–{toTime(toMinutes(b.start) + b.durationMin)}</bdi>
                        <div className="min-w-48 flex-1">
                          <p className={cx('font-semibold', b.status === 'cancelled' && 'line-through')}>{client?.name ?? b.contactName}{client && client.name !== b.contactName && ` (נרשם בשם ${b.contactName})`}</p>
                          <p className="text-sm text-muted">{serviceName(b.serviceId)}{client && <> · <a href={`tel:${client.phone}`} className="underline"><bdi dir="ltr">{client.phone}</bdi></a></>}</p>
                          {b.notes && <p className="text-sm">{b.notes}</p>}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {b.kind === 'recurring' && <Badge tone="brand">{CADENCE_LABEL[b.cadence ?? 'once']}</Badge>}
                          {b.source === 'public' && <Badge>מהאתר</Badge>}
                          {b.demo && <Badge>דוגמה</Badge>}
                          {conflicts(b) && <Badge tone="bad">התנגשות</Badge>}
                          <span key={b.status} className="pop inline-flex"><Badge tone={TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge></span>
                        </div>
                        <div className="w-32">
                          <Select aria-label={`שינוי סטטוס, ${b.contactName} ${b.start}`} value={b.status} onChange={(e) => void setBookingStatus(b.id, e.target.value as Status)}>
                            {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                          </Select>
                        </div>
                      </Item>
                    )
                  })}
                  </Presence>
                </ul>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
