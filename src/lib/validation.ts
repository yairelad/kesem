/**
 * The dashboard's input rules, used by the forms and by the API, so both refuse the same things.
 * Each check returns the message to show, or undefined when the value is fine.
 */
import { isValidPhone, isValidSupplierPhone, MAX_QUANTITY } from './model'
import { addDays, nowInBusiness, toMinutes } from './time'

export const LIMIT = { name: 80, title: 140, unit: 20, clientNotes: 2000, supplierNotes: 1000, phone: 20, password: 200, search: 80 }
/** How far back a visit or task may be recorded, and how far ahead planned. */
export const DAYS_BACK = 365
export const DAYS_AHEAD = 730

type Check = string | undefined

/** Control characters, other than tab and line breaks. */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const LINE_BREAK = /[\r\n\t]/

function line(value: string, what: string, min: number, max: number): Check {
  const v = value.trim()
  if (!v) return `יש למלא ${what}`
  if (v.length < min) return `${what}: לפחות ${min} תווים`
  if (v.length > max) return `${what}: עד ${max} תווים`
  if (CONTROL.test(v) || LINE_BREAK.test(v)) return `${what}: יש תווים לא חוקיים`
}

/** A person or business: needs at least one letter. */
export const nameError = (v: string, what = 'שם') => line(v, what, 2, LIMIT.name) ?? (/\p{L}/u.test(v) ? undefined : `${what}: חייבת להיות לפחות אות אחת`)
const worded = (v: string, what: string, min: number, max: number) => line(v, what, min, max) ?? (/[\p{L}\p{N}]/u.test(v) ? undefined : `${what}: יש להזין אותיות או ספרות`)
export const itemError = (v: string) => worded(v, 'שם הפריט', 1, LIMIT.name)
export const titleError = (v: string) => worded(v, 'תיאור המשימה', 2, LIMIT.title)
export const unitError = (v: string) => worded(v, 'יחידה', 1, LIMIT.unit)

export function notesError(v: string, max: number): Check {
  if (v.trim().length > max) return `הערות: עד ${max} תווים`
  if (CONTROL.test(v)) return 'הערות: יש תווים לא חוקיים'
}

/** Digits with the usual separators, and a plus only at the start. */
const PHONE_SHAPE = /^\+?[\d() -]+$/

export function phoneError(v: string): Check {
  const p = v.trim()
  if (!p) return 'יש להזין מספר טלפון'
  if (p.length > LIMIT.phone || !PHONE_SHAPE.test(p) || !isValidPhone(p)) return 'יש להזין מספר טלפון ישראלי תקין'
}

/** Optional, and possibly foreign. */
export function supplierPhoneError(v: string): Check {
  const p = v.trim()
  if (!p) return
  const digits = p.replace(/\D/g, '').length
  if (!isValidSupplierPhone(p) || !PHONE_SHAPE.test(p) || digits < 7 || digits > 15) return 'טלפון: 7 עד 15 ספרות, ואפשר רווחים, מקפים וסוגריים'
}

export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function dateRange() {
  const today = nowInBusiness().date
  return { min: addDays(today, -DAYS_BACK), max: addDays(today, DAYS_AHEAD) }
}

export function dateError(v: string): Check {
  if (!isDate(v)) return 'יש לבחור תאריך תקין'
  const { min, max } = dateRange()
  if (v < min || v > max) return 'התאריך מחוץ לטווח: עד שנה אחורה ושנתיים קדימה'
}

export const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

export function timeError(v: string, durationMin: number): Check {
  if (!isTime(v)) return 'יש לבחור שעה תקינה'
  if (toMinutes(v) + durationMin > 24 * 60) return 'הביקור חייב להסתיים באותו היום'
}

/** A stock count as typed. */
export function countError(v: string, what: string): Check {
  if (!/^\d+$/.test(v.trim()) || Number(v) > MAX_QUANTITY) return `${what}: מספר שלם בין 0 ל-${MAX_QUANTITY.toLocaleString('he-IL')}`
}

export function passwordError(v: string): Check {
  if (!v) return 'יש להזין סיסמה'
  if (v.length > LIMIT.password) return 'הסיסמה ארוכה מדי'
}

export const hasErrors = (errors: Record<string, Check>) => Object.values(errors).some(Boolean)
