import { closedDates, config, maps } from '../config'

/** Dates travel as 'YYYY-MM-DD' strings in the business's time zone; times as minutes after midnight. */
export const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

const toUtc = (iso: string) => new Date(`${iso}T00:00:00Z`)
const fromUtc = (d: Date) => d.toISOString().slice(0, 10)

export function nowInBusiness(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: config.locale.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map((p) => [p.type, p.value]),
  )
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) }
}
/** The business-zone date of a stored ISO timestamp. */
export const dateOf = (timestamp: string) => nowInBusiness(new Date(timestamp)).date

export const weekday = (iso: string) => toUtc(iso).getUTCDay()
export function addDays(iso: string, n: number) {
  const d = toUtc(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return fromUtc(d)
}
/** Same day of month n months later, or null when that month has no such day. */
export function addMonths(iso: string, n: number) {
  const d = toUtc(iso)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + n)
  d.setUTCDate(day)
  return d.getUTCDate() === day ? fromUtc(d) : null
}
export const diffDays = (a: string, b: string) => Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000)
export const startOfWeek = (iso: string) => addDays(iso, -weekday(iso))

const fmt = (opts: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('he-IL', { ...opts, timeZone: 'UTC' })
  return (iso: string) => f.format(toUtc(iso))
}
export const formatLong = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
export const formatShort = fmt({ day: 'numeric', month: 'numeric' })
export const formatMonth = fmt({ month: 'long', year: 'numeric' })

export const toTime = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function hoursForWeekday(day: number) {
  return maps.regularOpeningHours.periods
    .filter((p) => p.open.day === day)
    .map((p) => ({ open: p.open.hour * 60 + p.open.minute, close: p.close.hour * 60 + p.close.minute }))
}
export const hoursFor = (iso: string) => (closedDates.includes(iso) ? [] : hoursForWeekday(weekday(iso)))

export function openStatus(date = new Date()): { open: boolean; label: string; short: string } {
  const now = nowInBusiness(date)
  const current = hoursFor(now.date).find((p) => now.minutes >= p.open && now.minutes < p.close)
  if (current) return { open: true, label: `פתוח עכשיו · נסגר ב-${toTime(current.close)}`, short: `עד ${toTime(current.close)}` }
  for (let i = 0; i <= 14; i++) {
    const day = addDays(now.date, i)
    const next = hoursFor(day).find((p) => i > 0 || p.open > now.minutes)
    if (!next) continue
    const when = i === 0 ? 'היום' : i === 1 ? 'מחר' : `ביום ${DAY_NAMES[weekday(day)]}`
    const short = [i === 0 ? '' : i === 1 ? 'מחר' : DAY_NAMES[weekday(day)], toTime(next.open)].filter(Boolean).join(' ')
    return { open: false, label: `סגור · ייפתח ${when} ב-${toTime(next.open)}`, short }
  }
  return { open: false, label: 'סגור', short: '' }
}
