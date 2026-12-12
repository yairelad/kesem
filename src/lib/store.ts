/** The dashboard's store. The server is the source of truth; every write returns the new state. */
import { useSyncExternalStore } from 'react'
import { toast } from 'react-toastify'
import { api, ApiError, observable } from './api'
import { STATUS_LABEL, type Priority, type State, type Status, type SupplierFields, type SupplyFields } from './model'

interface Admin { phase: 'loading' | 'login' | 'ready' | 'error'; state: State; error: string }
const empty: State = { bookings: [], clients: [], tasks: [], suppliers: [], supplies: [] }
const store = observable<Admin>({ phase: 'loading', state: empty, error: '' })
/** Bumped by every write, so a slower earlier read cannot overwrite newer data. */
let version = 0

const ready = (state: State) => store.set({ phase: 'ready', state, error: '' })
const signedOut = () => { version++; store.set({ phase: 'login', state: empty, error: '' }) }

/** Every call adds a toast of its own; one already on screen is never rewritten. */
export function notify(type: 'success' | 'info' | 'error' | 'warning', message: string, autoClose: number | false = type === 'success' || type === 'info' ? 2500 : 5000) {
  return toast(message, { type, autoClose })
}
/** The "cannot reach the server" toast stays up until the connection returns. */
let offline: ReturnType<typeof notify> | undefined
function clearOffline() {
  if (offline !== undefined) toast.dismiss(offline)
  offline = undefined
}
function expired() {
  clearOffline()
  notify('warning', 'פג תוקף ההתחברות. יש להתחבר מחדש.')
  signedOut()
}

export async function refresh() {
  const started = version
  try {
    const state = await api<State>('/admin/state')
    if (started !== version) return
    if (store.get().error) { clearOffline(); notify('success', 'החיבור לשרת חזר') }
    ready(state)
  } catch (err) {
    if (started !== version) return
    const current = store.get()
    // Before signing in, a refusal is simply the login screen.
    if ((err as ApiError).status === 401) return current.phase === 'ready' ? expired() : signedOut()
    // The background poll repeats, so only the first failure is announced.
    if (!current.error) offline = notify('error', (err as Error).message, false)
    store.set({ ...current, phase: current.phase === 'ready' ? 'ready' : 'error', error: (err as Error).message })
  }
}

export async function login(password: string) {
  try {
    const state = await api<State>('/admin/login', 'POST', { password })
    version++
    ready(state)
    clearOffline()
    notify('success', 'התחברת לניהול')
    return true
  } catch (err) {
    notify('error', (err as Error).message)
    return false
  }
}

export async function logout() {
  try { await api('/admin/logout', 'POST') } catch (err) {
    if ((err as ApiError).status !== 401) { notify('error', `היציאה נכשלה. ${(err as Error).message}`); return false }
  }
  clearOffline()
  signedOut()
  notify('success', 'יצאת מהמערכת')
  return true
}

/** Every change goes through here: it reports the outcome and answers whether it worked. */
async function write(done: string, path: string, method: string, body?: unknown) {
  try {
    const state = await api<State>(`/admin${path}`, method, body)
    version++
    ready(state)
    notify('success', done)
    return true
  } catch (err) {
    if ((err as ApiError).status === 401) expired()
    else notify('error', (err as Error).message)
    return false
  }
}

export const useAdmin = () => useSyncExternalStore(store.subscribe, store.get)
export const useBusinessStore = () => useAdmin().state

export const addBooking = (b: { name: string; phone: string; serviceId: string; date: string; start: string; status: Status }) => write('הביקור נשמר', '/bookings', 'POST', b)
export const setBookingStatus = (id: string, status: Status) => write(`הסטטוס עודכן: ${STATUS_LABEL[status]}`, `/bookings/${id}`, 'PATCH', { status })
export const addClient = (name: string, phone: string) => write('הלקוח נוסף', '/clients', 'POST', { name, phone })
export const setClientNotes = (id: string, notes: string) => write('ההערות נשמרו', `/clients/${id}`, 'PATCH', { notes })
export const removeClient = (id: string) => write('הלקוח והביקורים שלו נמחקו', `/clients/${id}`, 'DELETE')
export const addTask = (title: string, due: string, priority: Priority) => write('המשימה נוספה', '/tasks', 'POST', { title, due, priority })
export const setTaskDone = (id: string, done: boolean) => write(done ? 'המשימה הושלמה' : 'המשימה נפתחה מחדש', `/tasks/${id}`, 'PATCH', { done })
export const removeTask = (id: string) => write('המשימה נמחקה', `/tasks/${id}`, 'DELETE')
export const saveSupplier = (s: SupplierFields, id?: string) => write(id ? 'פרטי הספק נשמרו' : 'הספק נוסף', id ? `/suppliers/${id}` : '/suppliers', id ? 'PATCH' : 'POST', s)
export const removeSupplier = (id: string) => write('הספק נמחק', `/suppliers/${id}`, 'DELETE')
export const saveSupply = (s: SupplyFields, id?: string, done = id ? 'הפריט נשמר' : 'הפריט נוסף') => write(done, id ? `/supplies/${id}` : '/supplies', id ? 'PATCH' : 'POST', s)
/** Relative, so two quick taps (or two open dashboards) do not overwrite each other. */
export const adjustSupply = (id: string, delta: number) => write('הכמות עודכנה', `/supplies/${id}`, 'PATCH', { delta })
export const removeSupply = (id: string) => write('הפריט נמחק', `/supplies/${id}`, 'DELETE')
export const loadDemo = () => write('נתוני הדוגמה נטענו', '/demo', 'POST')
export const removeDemo = () => write('נתוני הדוגמה הוסרו', '/demo', 'DELETE')
export const hasDemo = (s: State) => [...s.bookings, ...s.clients, ...s.tasks, ...s.suppliers, ...s.supplies].some((r) => r.demo)
