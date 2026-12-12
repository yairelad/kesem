import { useState, type FormEvent } from 'react'
import { services } from '../../config'
import { hasRoom } from '../../lib/slots'
import { STATUS_LABEL, type Status } from '../../lib/model'
import { addBooking, useBusinessStore } from '../../lib/store'
import { hoursFor, toMinutes } from '../../lib/time'
import { dateError, dateRange, hasErrors, isDate, isTime, LIMIT, nameError, phoneError, timeError } from '../../lib/validation'
import { Button, Card, Field, Input, Select, showFirstInvalid } from '../ui'
import AdminSlotPicker from './AdminSlotPicker'
import { useUnsaved } from './unsaved'
import { Expand } from '../ui/motion'

export default function BookingForm({ defaultDate, onClose }: { defaultDate: string; onClose: () => void }) {
  const { bookings, clients } = useBusinessStore()
  const [initial] = useState(() => ({ name: '', phone: '', serviceId: services[0].id, date: defaultDate, start: '10:00', status: 'confirmed' as Status }))
  const [f, setF] = useState(initial)
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const duration = services.find((s) => s.id === f.serviceId)!.durationMin
  const errors = { name: nameError(f.name), phone: phoneError(f.phone), date: dateError(f.date), start: timeError(f.start, duration) }
  const shown: Partial<typeof errors> = tried ? errors : {}
  const range = dateRange()
  const complete = isDate(f.date) && isTime(f.start)
  const conflict = complete && !hasRoom(bookings, f.date, f.start, duration)
  const outside = complete && !hoursFor(f.date).some((p) => toMinutes(f.start) >= p.open && toMinutes(f.start) + duration <= p.close)
  const upd = (patch: Partial<typeof f>) => setF({ ...f, ...patch })
  const guard = useUnsaved(!saving && JSON.stringify(f) !== JSON.stringify(initial), () => { setF(initial); setTried(false); onClose() })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (hasErrors(errors)) return showFirstInvalid(e.currentTarget)
    if (saving) return
    setSaving(true)
    if (await addBooking(f)) onClose()
    else setSaving(false)
  }

  return (
    <Card>
      <form ref={guard} onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.7fr_1.2fr_.9fr_.9fr]">
        <Field label="שם" error={shown.name}>{(id, d) => <Input id={id} aria-describedby={d} value={f.name} maxLength={LIMIT.name} onChange={(e) => upd({ name: e.target.value })} />}</Field>
        <Field label="טלפון" error={shown.phone}>{(id, d) => <Input id={id} aria-describedby={d} type="tel" dir="ltr" value={f.phone} maxLength={LIMIT.phone} onChange={(e) => upd({ phone: e.target.value })} />}</Field>
        <Field label="תחום">{(id) => <Select id={id} value={f.serviceId} onChange={(e) => upd({ serviceId: e.target.value })}>{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>}</Field>
        <Field label="תאריך" error={shown.date}>{(id, d) => <Input id={id} aria-describedby={d} type="date" min={range.min} max={range.max} value={f.date} onChange={(e) => upd({ date: e.target.value })} />}</Field>
        <Field label="שעה" error={shown.start}>{(id, d) => <Input id={id} aria-describedby={d} type="time" value={f.start} onChange={(e) => upd({ start: e.target.value })} />}</Field>
        <Field label="סטטוס">{(id) => <Select id={id} value={f.status} onChange={(e) => upd({ status: e.target.value as Status })}>{Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}</Field>
        {isDate(f.date) && (
          <div className="min-w-0 sm:col-span-2 lg:col-span-6">
            <AdminSlotPicker bookings={bookings} clients={clients} date={f.date} start={isTime(f.start) ? f.start : ''} duration={duration} conflict={conflict} onChange={upd} />
          </div>
        )}
        <div className="grid gap-2 sm:col-span-2 lg:col-span-6">
          <Expand gap={8}>{conflict && <p className="rounded-md bg-bad-bg px-4 py-3 text-bad">התנגשות: כבר יש ביקור בשעה הזאת. אפשר לשמור בכל זאת.</p>}</Expand>
          <Expand gap={8}>{outside && <p className="rounded-md bg-warn-bg px-4 py-3 text-warn">השעה מחוץ לשעות הפתיחה.</p>}</Expand>
          <div className="flex gap-2"><Button type="submit" disabled={saving}>{conflict ? 'שמירה למרות ההתנגשות' : 'שמירת ביקור'}</Button><Button variant="ghost" onClick={onClose}>ביטול</Button></div>
        </div>
      </form>
    </Card>
  )
}
