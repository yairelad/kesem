import { randomUUID } from 'node:crypto'
import { config, services } from '../src/config'
import { CADENCE_LABEL, STATUS_LABEL, type Booking, type Cadence, type Client, type Span, type Status } from '../src/lib/model'
import { occurrences, slotsFor } from '../src/lib/slots'
import { addDays, nowInBusiness } from '../src/lib/time'
import { dateError, nameError, timeError } from '../src/lib/validation'
import type { Database } from './db'
import * as v from './validate'

const MAX_SERIES = 30
const MAX_PENDING_PER_PHONE = 40

/** What anyone may see: occupied times from today on, with no names or phones. */
export function busySpans(db: Database): Span[] {
  return db.all(`SELECT date, start, durationMin FROM bookings WHERE status != 'cancelled' AND date >= ?`, nowInBusiness().date) as unknown as Span[]
}

function service(id: unknown) {
  const found = services.find((s) => s.id === id)
  if (!found) throw new v.HttpError(400, 'תחום לא מוכר')
  return found
}

function save(db: Database, person: { name: string; phone: string }, bookings: Omit<Booking, 'id' | 'clientId' | 'contactName' | 'createdAt'>[]) {
  const createdAt = new Date().toISOString()
  // A visitor must not be able to rename an existing client record; the typed name stays on the booking.
  let clientId = db.all('SELECT id FROM clients WHERE phone = ?', person.phone)[0]?.id as string | undefined
  if (!clientId) {
    const client: Client = { id: randomUUID(), name: person.name, phone: person.phone, notes: '', createdAt }
    db.insert('clients', client)
    clientId = client.id
  }
  for (const b of bookings) db.insert('bookings', { ...b, id: randomUUID(), clientId, contactName: person.name, createdAt })
}

/** A request from the public site. Nothing the visitor sends is trusted: every date is re-checked here. */
export function createPublicBooking(db: Database, body: v.Body) {
  const name = v.text(body, 'name', { min: 2, max: 80 })
  const phone = v.phone(body)
  const notes = v.text(body, 'notes', { max: 500 })
  const { id: serviceId, durationMin } = service(body.serviceId)
  const start = v.time(body.start)
  const kind = v.oneOf(body.kind, ['slot', 'recurring'] as const, 'kind')
  const cadence = kind === 'recurring' ? v.oneOf(body.cadence, Object.keys(CADENCE_LABEL) as Cadence[], 'cadence') : undefined
  const enabled = kind === 'slot' ? config.features.enableSlotPicker : config.features.enableStayOrRecurringPicker
  if (!enabled) throw new v.HttpError(400, 'סוג התיאום אינו זמין')

  if (!Array.isArray(body.dates) || !body.dates.length || body.dates.length > MAX_SERIES) throw new v.HttpError(400, 'מספר תאריכים לא תקין')
  const dates = body.dates.map(v.date)
  const last = dates[dates.length - 1]
  const series = occurrences(dates[0], last, cadence ?? 'once')
  const ordered = dates.every((d, i) => (i === 0 || d > dates[i - 1]) && series.includes(d))
  if (!ordered || (!cadence && dates.length !== 1)) throw new v.HttpError(400, 'סדרת תאריכים לא תקינה')
  const horizon = kind === 'slot' ? config.booking.horizonDays : config.booking.recurringHorizonDays
  if (last > addDays(nowInBusiness().date, horizon)) throw new v.HttpError(400, 'התאריך רחוק מדי')

  db.transaction(() => {
    const [{ n }] = db.all(`SELECT COUNT(*) AS n FROM bookings b JOIN clients c ON c.id = b.clientId WHERE c.phone = ? AND b.status = 'pending' AND b.date >= ?`, phone, nowInBusiness().date)
    if ((n as number) + dates.length > MAX_PENDING_PER_PHONE) throw new v.HttpError(429, 'יש כבר הרבה בקשות ממתינות למספר הזה. התקשרו לחנות.')
    const busy = busySpans(db)
    if (dates.some((d) => !slotsFor(d, durationMin, busy).some((s) => s.time === start && s.available))) {
      throw new v.HttpError(409, 'המועד אינו פנוי. בחרו שעה אחרת.')
    }
    const seriesId = kind === 'recurring' ? randomUUID() : undefined
    save(db, { name, phone }, dates.map((date) => ({ kind, seriesId, cadence, serviceId, date, start, durationMin, notes, status: 'pending', source: 'public' })))
  })
}

/** A booking typed in by the owner, who may deliberately override hours and conflicts. */
export function createAdminBooking(db: Database, body: v.Body) {
  const person = { name: v.field(body, 'name', nameError), phone: v.ownerPhone(body) }
  const { id: serviceId, durationMin } = service(body.serviceId)
  const booking = {
    kind: 'slot' as const, serviceId, durationMin, date: v.field(body, 'date', dateError), start: v.field(body, 'start', (s) => timeError(s, durationMin)), notes: '',
    status: v.oneOf(body.status, Object.keys(STATUS_LABEL) as Status[], 'status'), source: 'admin' as const,
  }
  db.transaction(() => save(db, person, [booking]))
}
