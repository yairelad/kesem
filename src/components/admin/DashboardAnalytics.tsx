import { X } from '@phosphor-icons/react'
import { useState } from 'react'
import { useBusinessStore } from '../../lib/store'
import { addDays, dateOf, diffDays, formatShort, formatLong, hoursFor, nowInBusiness, startOfWeek, toMinutes, toTime } from '../../lib/time'
import { isDate } from '../../lib/validation'
import { Button, Card, Field, Input } from '../ui'
import BarChart from './BarChart'

const BACK = 30
const AHEAD = 30

export default function DashboardAnalytics() {
  const { bookings, clients, tasks } = useBusinessStore()
  const today = nowInBusiness().date
  const first = addDays(today, -BACK)
  const days = Array.from({ length: BACK + AHEAD + 1 }, (_, i) => addDays(first, i))
  /** null means the slice was cleared: everything on the graph counts. */
  const [slice, setSlice] = useState<[number, number] | null>([BACK - 13, BACK + 14])
  const range: [number, number] = slice ?? [0, days.length - 1]
  const from = days[range[0]]
  const to = days[range[1]]
  const inRange = (d: string) => d >= from && d <= to

  const active = bookings.filter((b) => b.status !== 'cancelled')
  const windowed = active.filter((b) => inRange(b.date))
  const openMinutes = days.slice(range[0], range[1] + 1).reduce((sum, d) => sum + hoursFor(d).reduce((s, p) => s + p.close - p.open, 0), 0)
  const booked = windowed.reduce((s, b) => s + b.durationMin, 0)
  const stats = [
    { label: 'ביקורים בחלון', value: String(windowed.length) },
    { label: 'ממתינים לאישור', value: String(windowed.filter((b) => b.status === 'pending').length) },
    { label: 'תפוסת שעות הפתיחה', value: openMinutes ? `${((booked / openMinutes) * 100).toFixed(1)}%` : '—' },
    { label: 'לקוחות חדשים', value: String(clients.filter((c) => inRange(dateOf(c.createdAt))).length) },
  ]

  const volume = days.map((d) => {
    const value = active.filter((b) => b.date === d).length
    return { key: d, label: formatShort(d), tooltip: `${formatShort(d)}: ${value} ביקורים`, value }
  })

  const hours = windowed.map((b) => Math.floor(toMinutes(b.start) / 60))
  const lo = Math.min(9, ...hours)
  const hi = Math.max(17, ...hours)
  const peak = Array.from({ length: hi - lo + 1 }, (_, i) => {
    const value = hours.filter((h) => h === lo + i).length
    return { key: String(i), label: toTime((lo + i) * 60), tooltip: `${toTime((lo + i) * 60)}: ${value} ביקורים`, value }
  })

  const velocity = Array.from({ length: 8 }, (_, i) => {
    const week = addDays(startOfWeek(today), (i - 7) * 7)
    const value = tasks.filter((t) => t.completedAt && diffDays(week, dateOf(t.completedAt)) >= 0 && diffDays(week, dateOf(t.completedAt)) < 7).length
    return { key: week, label: formatShort(week), tooltip: `שבוע ${formatShort(week)}: ${value} משימות`, value }
  })

  /** The graph's own window: a typed date outside it, or in the wrong order, is refused with a reason. */
  // What was typed stays in the box next to the reason, so a date can be typed digit by digit.
  const [bad, setBad] = useState<{ which: 0 | 1; typed: string; reason: string } | null>(null)
  const boundError = (which: 0 | 1) => (bad?.which === which ? bad.reason : undefined)
  const boundValue = (which: 0 | 1) => (bad?.which === which ? bad.typed : which === 0 ? from : to)
  function setBound(which: 0 | 1, value: string) {
    const i = isDate(value) ? diffDays(first, value) : -1
    const reason = !isDate(value) ? 'יש לבחור תאריך תקין'
      : i < 0 || i >= days.length ? `בין ${formatShort(first)} ל-${formatShort(days[days.length - 1])}`
      : which === 0 && slice && i > range[1] ? 'תאריך ההתחלה אחרי תאריך הסיום'
      : which === 1 && slice && i < range[0] ? 'תאריך הסיום לפני תאריך ההתחלה'
      : null
    setBad(reason ? { which, typed: value, reason } : null)
    if (reason) return
    setSlice(which === 0 ? [i, Math.max(i, range[1])] : [Math.min(i, range[0]), i])
  }

  return (
    <div className="grid gap-5">
      <Card>
        <div className="mb-4 grid grid-cols-1 items-end gap-3 min-[26rem]:grid-cols-2 sm:flex sm:flex-wrap">
          <Field label="מתאריך" error={boundError(0)}>{(id, d) => <Input id={id} aria-describedby={d} type="date" min={first} max={days[days.length - 1]} value={boundValue(0)} onChange={(e) => setBound(0, e.target.value)} />}</Field>
          <Field label="עד תאריך" error={boundError(1)}>{(id, d) => <Input id={id} aria-describedby={d} type="date" min={first} max={days[days.length - 1]} value={boundValue(1)} onChange={(e) => setBound(1, e.target.value)} />}</Field>
          <Button variant="secondary" disabled={!slice} onClick={() => { setSlice(null); setBad(null) }}><X className="size-4" aria-hidden />ניקוי הבחירה</Button>
          <p className="pb-2 text-sm text-muted" role="status">{slice ? 'אפשר גם לגרור על הגרף לבחירת חלון זמן.' : 'מוצגת כל התקופה. גוררים על הגרף לבחירת חלון זמן.'}</p>
        </div>
        <BarChart title="ביקורים ליום" bars={volume} selection={slice ?? undefined} onSelect={(next) => { setSlice(next); setBad(null) }} tickEvery={10} />
      </Card>
      <section aria-label={`נתונים מ${formatLong(from)} עד ${formatLong(to)}`}>
        <dl className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => <Card key={s.label}><dt className="text-sm text-muted">{s.label}</dt><dd className="font-display text-3xl"><span key={s.value} className="pop inline-block">{s.value}</span></dd></Card>)}
        </dl>
        <p className="mt-2 text-sm text-muted">אין נתוני הכנסות: לא נמצא מחירון, ולכן לא מוצג סכום משוער.</p>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><BarChart title="שעות עמוסות בחלון" bars={peak} tickEvery={2} /></Card>
        <Card><BarChart title="משימות שהושלמו בשבוע" bars={velocity} tickEvery={2} /></Card>
      </div>
    </div>
  )
}
