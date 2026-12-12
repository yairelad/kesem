import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Database } from './db'
import { HttpError } from './validate'

const COOKIE = 'kesem_admin'
const SESSION_MS = 12 * 60 * 60 * 1000
const sha256 = (value: string) => createHash('sha256').update(value).digest()

/** Fixed-window counter, kept in memory: a restart resets it. */
export function rateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>()
  const entry = (key: string) => {
    const now = Date.now()
    if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
    let e = hits.get(key)
    if (!e || e.resetAt <= now) hits.set(key, (e = { count: 0, resetAt: now + windowMs }))
    return e
  }
  return {
    check(key: string) {
      if (entry(key).count >= limit) throw new HttpError(429, 'יותר מדי ניסיונות. נסו שוב מאוחר יותר.')
    },
    hit(key: string) { entry(key).count++ },
    clear(key: string) { hits.delete(key) },
  }
}

export function createAuth(db: Database, password: string, secureCookie: boolean) {
  const expected = sha256(password)
  const token = (req: IncomingMessage) =>
    req.headers.cookie?.split(';').map((c) => c.trim().split('=')).find(([k]) => k === COOKIE)?.[1]
  const cookie = (value: string, maxAge: number) =>
    `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureCookie ? '; Secure' : ''}`
  const hashOf = (value: string) => sha256(value).toString('hex')

  return {
    /** Returns the Set-Cookie value, or null when the password is wrong. */
    login(attempt: string) {
      if (!timingSafeEqual(sha256(attempt), expected)) return null
      const value = randomBytes(32).toString('hex')
      db.run('DELETE FROM sessions WHERE expiresAt <= ?', Date.now())
      db.run('INSERT INTO sessions (tokenHash, expiresAt) VALUES (?, ?)', hashOf(value), Date.now() + SESSION_MS)
      return cookie(value, SESSION_MS / 1000)
    },
    isAuthenticated(req: IncomingMessage) {
      const value = token(req)
      return !!value && db.all('SELECT 1 FROM sessions WHERE tokenHash = ? AND expiresAt > ?', hashOf(value), Date.now()).length > 0
    },
    logout(req: IncomingMessage) {
      const value = token(req)
      if (value) db.run('DELETE FROM sessions WHERE tokenHash = ?', hashOf(value))
      return cookie('', 0)
    },
    /** Sessions do not survive a restart, so changing the password locks everyone out. */
    reset: () => db.run('DELETE FROM sessions'),
  }
}
