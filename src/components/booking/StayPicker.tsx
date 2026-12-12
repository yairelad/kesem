import { useState } from 'react'
import { config, services } from '../../config'
import { occurrences, slotsFor } from '../../lib/slots'
import { submitRequest, useAvailability } from '../../lib/availability'
import { CADENCE_LABEL, type Cadence } from '../../lib/model'
import { addDays, formatShort, hoursFor, nowInBusiness } from '../../lib/time'
import { Field, Segmented, Select } from '../ui'
import Calendar from './Calendar'
import ContactForm from './ContactForm'
import TimeGrid from './TimeGrid'

/** Date-range picker with a recurrence cadence: first date, last date, then one fixed hour. */
export default function StayPicker({ onDone }: { onDone: (summary: string) => void }) {
  const { busy } = useAvailability()
  const [serviceId, setServiceId] = useState(services[0].id)
  const [cadence, setCadence] = useState<Cadence>('weekly')
  const [from, setFrom] = useState<string | null>(null)
  const [to, setTo] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const service = services.find((s) => s.id === serviceId)!
  const ranged = cadence !== 'once'
  const maxDate = addDays(nowInBusiness().date, config.booking.recurringHorizonDays)
  const pickingEnd = ranged && !!from && !to

  const slots = from ? slotsFor(from, service.durationMin, busy) : []
  const chosen = slots.find((s) => s.time === time && s.available)?.time ?? null
  const series = from && (!ranged || to) ? occurrences(from, to ?? from, cadence) : []
  const plan = series.map((date) => ({ date, ok: !!chosen && slotsFor(date, service.durationMin, busy).some((s) => s.time === chosen && s.available) }))
  const dates = plan.filter((p) => p.ok).map((p) => p.date)
  const summary = dates.length
    ? `${service.name} · ${dates.length === 1 ? 'ביקור אחד' : `${dates.length} ביקורים`} בשעה ${chosen}, מ-${formatShort(dates[0])} עד ${formatShort(dates[dates.length - 1])}`
    : !from ? 'בחרו תאריך ראשון' : pickingEnd ? 'בחרו תאריך אחרון' : 'בחרו שעה'

  function pick(d: string) {
    if (pickingEnd && d > from) setTo(d)
    else if (hoursFor(d).length) { setFrom(d); setTo(null); setTime(null) }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Field label="תחום">{(id) => <Select id={id} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>}</Field>
        <Segmented label="תדירות" value={cadence} onChange={(c) => { setCadence(c); setTo(null) }}
          options={(Object.keys(CADENCE_LABEL) as Cadence[]).map((v) => ({ value: v, label: CADENCE_LABEL[v] }))} />
        <Calendar selected={from} rangeEnd={to} marked={series} maxDate={maxDate} onPick={pick}
          isDisabled={(d) => !(pickingEnd && d > from) && !hoursFor(d).length} />
      </div>
      <div className="grid content-start gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold">{from ? 'שעה קבועה (לפי התאריך הראשון)' : 'השעות יוצגו אחרי בחירת תאריך'}</p>
          {from && <TimeGrid slots={slots} value={chosen} onPick={setTime} />}
        </div>
        {chosen && plan.length > 0 && (
          <ul className="stagger flex flex-wrap gap-2 text-sm" aria-label="תאריכי הסדרה">
            {plan.map((p) => <li key={p.date} className={p.ok ? 'rounded-full bg-peach px-3 py-1' : 'rounded-full bg-sunken px-3 py-1 text-muted line-through'}>{formatShort(p.date)}{!p.ok && <span className="sr-only"> (לא זמין)</span>}</li>)}
          </ul>
        )}
        {chosen && plan.some((p) => !p.ok) && <p className="text-sm text-muted">תאריכים מחוקים אינם זמינים ולא ייכללו.</p>}
        <ContactForm ready={dates.length > 0} summary={summary} onSubmit={async (c) => {
          await submitRequest({ ...c, serviceId, start: chosen!, dates, kind: 'recurring', cadence })
          onDone(summary)
        }} />
      </div>
    </div>
  )
}
