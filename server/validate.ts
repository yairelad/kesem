import { isValidPhone, MAX_QUANTITY, normalizePhone } from '../src/lib/model'
import { isDate, isTime, phoneError, supplierPhoneError } from '../src/lib/validation'

export class HttpError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
const bad = (message: string) => new HttpError(400, message)

export type Body = Record<string, unknown>

export function text(body: Body, key: string, { min = 0, max }: { min?: number; max: number }) {
  const value = body[key]
  if (typeof value !== 'string') throw bad(`שדה חסר או לא תקין: ${key}`)
  const trimmed = value.trim()
  if (trimmed.length < min || trimmed.length > max) throw bad(`אורך לא תקין בשדה: ${key}`)
  return trimmed
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], key: string): T {
  if (!allowed.includes(value as T)) throw bad(`ערך לא תקין בשדה: ${key}`)
  return value as T
}

export function date(value: unknown) {
  if (!isDate(value)) throw bad('תאריך לא תקין')
  return value
}
export function time(value: unknown) {
  if (typeof value !== 'string' || !isTime(value)) throw bad('שעה לא תקינה')
  return value
}
export function phone(body: Body) {
  const raw = text(body, 'phone', { min: 1, max: 20 })
  if (!isValidPhone(raw)) throw bad('מספר טלפון לא תקין')
  return normalizePhone(raw)
}

/** A string that passes one of the rules shared with the dashboard's forms. */
export function field(body: Body, key: string, rule: (value: string) => string | undefined) {
  const value = body[key]
  if (typeof value !== 'string') throw bad(`שדה חסר או לא תקין: ${key}`)
  const message = rule(value)
  if (message) throw bad(message)
  return value.trim()
}
export const ownerPhone = (body: Body) => normalizePhone(field(body, 'phone', phoneError))
export const supplierPhone = (body: Body) => field(body, 'phone', supplierPhoneError)
export function integer(body: Body, key: string, min = 0) {
  const value = body[key]
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > MAX_QUANTITY) throw bad(`ערך לא תקין בשדה: ${key}`)
  return value
}
export function flag(body: Body, key: string) {
  const value = body[key]
  if (typeof value !== 'boolean') throw bad(`ערך לא תקין בשדה: ${key}`)
  return value
}
