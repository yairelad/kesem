/** Data shapes and pure helpers shared by the browser app and the API server. */
export type Status = 'pending' | 'confirmed' | 'completed' | 'cancelled'
export type Priority = 'high' | 'normal' | 'low'
export type Cadence = 'once' | 'weekly' | 'biweekly' | 'monthly'
export interface Booking {
  id: string; kind: 'slot' | 'recurring'; seriesId?: string; cadence?: Cadence
  serviceId: string; date: string; start: string; durationMin: number
  clientId: string; contactName: string; notes: string; status: Status; source: 'public' | 'admin'; createdAt: string; demo?: boolean
}
export interface Client { id: string; name: string; phone: string; notes: string; createdAt: string; demo?: boolean }
export interface Task { id: string; title: string; due: string; priority: Priority; done: boolean; completedAt?: string; createdAt: string; demo?: boolean }
export interface Supplier { id: string; name: string; phone: string; notes: string; createdAt: string; demo?: boolean }
export interface Supply { id: string; name: string; supplierId?: string; unit: string; quantity: number; minQuantity: number; ordered: boolean; createdAt: string; demo?: boolean }
export type SupplierFields = Pick<Supplier, 'name' | 'phone' | 'notes'>
/** An empty supplierId means no supplier. */
export type SupplyFields = Pick<Supply, 'name' | 'unit' | 'quantity' | 'minQuantity' | 'ordered'> & { supplierId: string }
export const MAX_QUANTITY = 999_999
export const isLow = (s: Supply) => s.quantity <= s.minQuantity
/** Suppliers may be abroad or have no phone, so this is looser than the customer rule. */
export const isValidSupplierPhone = (p: string) => /^[\d+() -]{0,20}$/.test(p.trim())
export interface State { bookings: Booking[]; clients: Client[]; tasks: Task[]; suppliers: Supplier[]; supplies: Supply[] }
/** An occupied stretch of time. Carries no personal data. */
export interface Span { date: string; start: string; durationMin: number; status?: Status }

export interface BookingRequest {
  name: string; phone: string; notes: string; serviceId: string; start: string
  dates: string[]; kind: Booking['kind']; cadence?: Cadence
}

export const STATUS_LABEL: Record<Status, string> = { pending: 'ממתין', confirmed: 'מאושר', completed: 'הושלם', cancelled: 'בוטל' }
export const CADENCE_LABEL: Record<Cadence, string> = { once: 'חד-פעמי', weekly: 'כל שבוע', biweekly: 'כל שבועיים', monthly: 'כל חודש' }
export const PRIORITIES: Priority[] = ['high', 'normal', 'low']

export const normalizePhone = (p: string) => p.replace(/[^\d+]/g, '').replace(/^\+?972/, '0')
export const isValidPhone = (p: string) => /^0\d{8,9}$/.test(normalizePhone(p))
