export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(12_000),
    })
  } catch {
    throw new ApiError(0, 'אין חיבור לשרת. בדקו את החיבור ונסו שוב.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) throw new ApiError(res.status, data?.error ?? 'השרת אינו זמין כרגע.')
  return data as T
}

/** A minimal observable value for useSyncExternalStore. */
export function observable<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next: T) { value = next; listeners.forEach((l) => l()) },
    subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } },
  }
}
