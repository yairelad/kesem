import { randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { config } from '../src/config'
import { MAX_QUANTITY, PRIORITIES, STATUS_LABEL, type Status, type Task } from '../src/lib/model'
import { dateError, LIMIT, nameError, notesError, passwordError, titleError } from '../src/lib/validation'
import { createAuth, rateLimiter } from './auth'
import { busySpans, createAdminBooking, createPublicBooking } from './bookings'
import { openDatabase } from './db'
import { loadDemo, removeDemo } from './demo'
import { staticSite } from './static'
import { supplierFields, supplyFields } from './supplies'
import * as v from './validate'

const env = process.env
const password = env.ADMIN_PASSWORD ?? ''
if (password.length < 12) {
  console.error('ADMIN_PASSWORD must be set and at least 12 characters long. See .env.example.')
  process.exit(1)
}
const host = env.HOST ?? '127.0.0.1'
const port = Number(env.PORT ?? 3001)
const trustProxy = env.TRUST_PROXY === 'true'
// The header the proxy in front overwrites with the visitor's address.
const ipHeader = env.CLIENT_IP_HEADER ?? 'x-real-ip'
const site = env.STATIC_DIR ? staticSite(env.STATIC_DIR) : undefined

const db = openDatabase(env.DB_PATH ?? 'data/kesem.db')
const auth = createAuth(db, password, env.COOKIE_SECURE === 'true')
auth.reset()

const HOUR = 60 * 60 * 1000
const loginPerIp = rateLimiter(5, HOUR / 4)
const loginGlobal = rateLimiter(50, HOUR / 4)
const bookingPerIp = rateLimiter(Number(env.BOOKINGS_PER_HOUR ?? 10), HOUR)

function clientIp(req: IncomingMessage) {
  const forwarded = trustProxy ? req.headers[ipHeader] : undefined
  return (typeof forwarded === 'string' && forwarded) || req.socket.remoteAddress || 'unknown'
}

function send(res: ServerResponse, status: number, data: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers })
  res.end(JSON.stringify(data))
}

/** Writes must be same-origin JSON, which a form on another site cannot produce. */
async function readBody(req: IncomingMessage): Promise<v.Body> {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new v.HttpError(415, 'נדרש תוכן JSON')
  const origin = req.headers.origin
  if (origin && URL.parse(origin)?.host !== req.headers.host) throw new v.HttpError(403, 'מקור הבקשה נדחה')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > 16_384) throw new v.HttpError(413, 'הבקשה גדולה מדי')
    chunks.push(chunk as Buffer)
  }
  let parsed: unknown
  try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') } catch { throw new v.HttpError(400, 'JSON לא תקין') }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new v.HttpError(400, 'JSON לא תקין')
  return parsed as v.Body
}

const mustChange = (result: { changes: number | bigint }) => {
  if (!Number(result.changes)) throw new v.HttpError(404, 'הרשומה לא נמצאה')
}

/** Owner-only writes. The caller has already checked the session. */
function adminWrite(method: string, resource: string, id: string | undefined, body: v.Body) {
  switch (`${method} ${resource}${id ? '/:id' : ''}`) {
    case 'POST bookings':
      return createAdminBooking(db, body)
    case 'PATCH bookings/:id':
      return mustChange(db.run('UPDATE bookings SET status = ? WHERE id = ?', v.oneOf(body.status, Object.keys(STATUS_LABEL) as Status[], 'status'), id!))
    case 'POST clients': {
      const name = v.field(body, 'name', nameError)
      const phone = v.ownerPhone(body)
      if (db.all('SELECT 1 FROM clients WHERE phone = ?', phone).length) throw new v.HttpError(409, 'כבר קיים לקוח עם המספר הזה.')
      return db.insert('clients', { id: randomUUID(), name, phone, notes: '', createdAt: new Date().toISOString() })
    }
    case 'PATCH clients/:id':
      return mustChange(db.run('UPDATE clients SET notes = ? WHERE id = ?', v.field(body, 'notes', (s) => notesError(s, LIMIT.clientNotes)), id!))
    case 'DELETE clients/:id':
      return mustChange(db.run('DELETE FROM clients WHERE id = ?', id!)) // bookings cascade
    case 'POST tasks': {
      const task: Task = {
        id: randomUUID(), title: v.field(body, 'title', titleError), due: v.field(body, 'due', dateError),
        priority: v.oneOf(body.priority, PRIORITIES, 'priority'), done: false, createdAt: new Date().toISOString(),
      }
      return db.insert('tasks', task)
    }
    case 'PATCH tasks/:id': {
      const done = v.flag(body, 'done')
      return mustChange(db.run('UPDATE tasks SET done = ?, completedAt = ? WHERE id = ?', Number(done), done ? new Date().toISOString() : null, id!))
    }
    case 'DELETE tasks/:id':
      return mustChange(db.run('DELETE FROM tasks WHERE id = ?', id!))
    case 'POST suppliers':
      return db.insert('suppliers', { ...supplierFields(body), id: randomUUID(), createdAt: new Date().toISOString() })
    case 'PATCH suppliers/:id': {
      const s = supplierFields(body)
      return mustChange(db.run('UPDATE suppliers SET name = ?, phone = ?, notes = ? WHERE id = ?', s.name, s.phone, s.notes, id!))
    }
    case 'DELETE suppliers/:id':
      return mustChange(db.run('DELETE FROM suppliers WHERE id = ?', id!)) // its items stay, without a supplier
    case 'POST supplies': {
      const s = supplyFields(db, body)
      return db.insert('supplies', { ...s, supplierId: s.supplierId || undefined, id: randomUUID(), createdAt: new Date().toISOString() })
    }
    case 'PATCH supplies/:id': {
      if (body.delta !== undefined) {
        const delta = v.integer(body, 'delta', -MAX_QUANTITY)
        if (!delta) throw new v.HttpError(400, 'ערך לא תקין בשדה: delta')
        return mustChange(db.run('UPDATE supplies SET quantity = MIN(?, MAX(0, quantity + ?)) WHERE id = ?', MAX_QUANTITY, delta, id!))
      }
      const s = supplyFields(db, body)
      return mustChange(db.run('UPDATE supplies SET name = ?, supplierId = ?, unit = ?, quantity = ?, minQuantity = ?, ordered = ? WHERE id = ?',
        s.name, s.supplierId || null, s.unit, s.quantity, s.minQuantity, Number(s.ordered), id!))
    }
    case 'DELETE supplies/:id':
      return mustChange(db.run('DELETE FROM supplies WHERE id = ?', id!))
    case 'POST demo':
      return db.transaction(() => loadDemo(db))
    case 'DELETE demo':
      return db.transaction(() => removeDemo(db))
    default:
      throw new v.HttpError(404, 'לא נמצא')
  }
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const method = req.method ?? 'GET'
  const path = (req.url ?? '/').split('?')[0]
  const ip = clientIp(req)

  if (site && (method === 'GET' || method === 'HEAD') && !path.startsWith('/api/')) return site(req, res)
  if (method === 'GET' && path === '/api/health') return send(res, 200, { ok: true })
  if (method === 'GET' && path === '/api/availability') return send(res, 200, { busy: busySpans(db) })
  if (method === 'POST' && path === '/api/bookings') {
    const body = await readBody(req)
    bookingPerIp.check(ip)
    createPublicBooking(db, body)
    bookingPerIp.hit(ip) // only accepted requests count against the visitor
    return send(res, 201, { ok: true })
  }

  if (!config.features.enableAdminDashboard || !path.startsWith('/api/admin/')) throw new v.HttpError(404, 'לא נמצא')

  if (method === 'POST' && path === '/api/admin/login') {
    const body = await readBody(req)
    loginPerIp.check(ip)
    loginGlobal.check('all')
    v.field(body, 'password', passwordError)
    const cookie = auth.login(body.password as string)
    if (!cookie) {
      loginPerIp.hit(ip)
      loginGlobal.hit('all')
      throw new v.HttpError(401, 'סיסמה שגויה')
    }
    loginPerIp.clear(ip)
    return send(res, 200, db.state(), { 'Set-Cookie': cookie })
  }

  if (!auth.isAuthenticated(req)) throw new v.HttpError(401, 'נדרשת התחברות')
  if (method === 'GET' && path === '/api/admin/state') return send(res, 200, db.state())

  const body = await readBody(req)
  if (method === 'POST' && path === '/api/admin/logout') return send(res, 200, { ok: true }, { 'Set-Cookie': auth.logout(req) })
  const [, , , resource, id, extra] = path.split('/')
  if (extra !== undefined) throw new v.HttpError(404, 'לא נמצא')
  adminWrite(method, resource, id, body)
  return send(res, 200, db.state())
}

const server = createServer((req, res) => {
  handle(req, res).catch((err) => {
    if (err instanceof v.HttpError) return send(res, err.status, { error: err.message })
    console.error(err)
    if (!res.headersSent) send(res, 500, { error: 'שגיאת שרת' })
  })
})
server.requestTimeout = 15_000
server.listen(port, host, () => console.log(`API listening on http://${host}:${port}`))

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close()
    server.closeAllConnections()
    db.close()
    process.exit(0)
  })
}
