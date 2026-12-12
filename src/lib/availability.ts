import { useEffect, useSyncExternalStore } from 'react'
import { api, observable } from './api'
import type { BookingRequest, Span } from './model'

interface Availability { phase: 'loading' | 'ready' | 'error'; busy: Span[] }
const store = observable<Availability>({ phase: 'loading', busy: [] })

export async function refreshAvailability() {
  try {
    const { busy } = await api<{ busy: Span[] }>('/availability')
    store.set({ phase: 'ready', busy })
  } catch {
    // Keep showing the last good answer; the server re-checks every request anyway.
    if (store.get().phase !== 'ready') store.set({ phase: 'error', busy: [] })
  }
}

export const useAvailability = () => useSyncExternalStore(store.subscribe, store.get)

export function useAvailabilityPolling() {
  useEffect(() => {
    void refreshAvailability()
    const timer = setInterval(refreshAvailability, 30_000)
    return () => clearInterval(timer)
  }, [])
}

export async function submitRequest(request: BookingRequest) {
  try {
    await api('/bookings', 'POST', request)
  } finally {
    await refreshAvailability()
  }
}
