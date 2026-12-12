// End-to-end tests against the built server. Run with: npm test
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const entry = fileURLToPath(new URL('../dist-server/index.js', import.meta.url))
const password = randomBytes(18).toString('hex')
const port = 3900 + Math.floor(Math.random() * 90)
const base = `http://127.0.0.1:${port}`
const dir = mkdtempSync(join(tmpdir(), 'kesem-test-'))
const env = { ...process.env, ADMIN_PASSWORD: password, PORT: String(port), HOST: '127.0.0.1', DB_PATH: join(dir, 'test.db'), TRUST_PROXY: 'true', BOOKINGS_PER_HOUR: '4', COOKIE_SECURE: 'false' }
let server

async function start() {
  server = spawn(process.execPath, [entry], { env, stdio: ['ignore', 'pipe', 'inherit'] })
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => d.toString().includes('listening') && resolve())
    server.once('exit', (code) => reject(new Error(`server exited ${code}`)))
  })
}
async function stop() {
  if (server.exitCode !== null) return
  const exited = new Promise((r) => server.once('exit', r))
  server.kill()
  await exited
}
before(start)
after(async () => { await stop(); rmSync(dir, { recursive: true, force: true }) })

async function call(path, { method = 'GET', body, cookie, ip = '10.0.0.1', headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'X-Real-IP': ip, ...(method !== 'GET' && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }), ...headers },
    body: method === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body ?? {}),
  })
  return { status: res.status, data: await res.json(), cookie: res.headers.get('set-cookie') }
}

/** The first date at least `min` days ahead that falls on the weekday (0 = Sunday). */
function upcoming(weekday, min = 3) {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + min)
  while (d.getUTCDay() !== weekday) d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}
const plus = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
const sunday = upcoming(0)
const request = (patch = {}) => ({ name: 'בדיקה', phone: '050-123-4567', notes: 'הערה', serviceId: 'yarn', start: '10:00', dates: [sunday], kind: 'slot', ...patch })
const book = (patch, options = {}) => call('/api/bookings', { method: 'POST', body: request(patch), ...options })
const signIn = async (ip = '10.9.9.9') => (await call('/api/admin/login', { method: 'POST', body: { password }, ip })).cookie.split(';')[0]

test('dashboard data and writes require a session', async () => {
  for (const [method, path] of [['GET', '/api/admin/state'], ['POST', '/api/admin/tasks'], ['DELETE', '/api/admin/clients/x'], ['POST', '/api/admin/demo']]) {
    assert.equal((await call(path, { method })).status, 401, `${method} ${path}`)
  }
  assert.equal((await call('/api/admin/state', { cookie: 'kesem_admin=forged' })).status, 401)
})

test('server refuses invalid public requests', async () => {
  const friday = upcoming(5)
  const cases = [
    [{ dates: [friday] }, 409], [{ start: '08:00' }, 409], [{ start: '15:45' }, 409], [{ dates: ['2020-01-05'] }, 409],
    [{ dates: [plus(sunday, 700)] }, 400], [{ dates: ['2027-02-30'] }, 400], [{ phone: '123' }, 400], [{ name: 'x' }, 400],
    [{ serviceId: 'nope' }, 400], [{ dates: [sunday, plus(sunday, 7)] }, 400],
    [{ kind: 'recurring', cadence: 'weekly', dates: [sunday, plus(sunday, 1)] }, 400],
    [{ notes: 'x'.repeat(20_000) }, 413],
  ]
  for (const [patch, status] of cases) assert.equal((await book(patch)).status, status, JSON.stringify(patch).slice(0, 80))
  assert.equal((await call('/api/bookings', { method: 'POST', body: 'not json' })).status, 400)
  assert.equal((await book({}, { headers: { Origin: 'https://evil.example' } })).status, 403)
  assert.equal((await book({}, { headers: { 'Content-Type': 'text/plain' } })).status, 415)
})

test('a visitor request reaches the dashboard, blocks the slot and leaks nothing', async () => {
  assert.equal((await book({ status: 'confirmed', source: 'admin' })).status, 201)
  assert.equal((await book({ phone: '0529999999' }, { ip: '10.0.0.2' })).status, 409, 'same slot')

  const open = await call('/api/availability')
  assert.deepEqual(open.data.busy, [{ date: sunday, start: '10:00', durationMin: 30 }])

  const { data } = await call('/api/admin/state', { cookie: await signIn() })
  assert.equal(data.bookings.length, 1)
  assert.equal(data.bookings[0].status, 'pending', 'visitor cannot self-confirm')
  assert.equal(data.bookings[0].source, 'public')
  assert.equal(data.clients[0].phone, '0501234567')
})

test('recurring series, rename protection and per-visitor limit', async () => {
  const ip = '10.0.0.3'
  const dates = [sunday, plus(sunday, 7), plus(sunday, 14)]
  assert.equal((await book({ name: 'שם אחר', kind: 'recurring', cadence: 'weekly', start: '11:00', dates }, { ip })).status, 201)
  const { data } = await call('/api/admin/state', { cookie: await signIn() })
  assert.equal(data.clients.length, 1)
  assert.equal(data.clients[0].name, 'בדיקה')
  assert.equal(data.bookings.filter((b) => b.contactName === 'שם אחר').length, 3)
  for (const start of ['12:00', '12:30', '13:00']) assert.equal((await book({ start }, { ip })).status, 201)
  assert.equal((await book({ start: '13:30' }, { ip })).status, 429)
})

test('owner can manage bookings, clients, tasks and sample data', async () => {
  const cookie = await signIn()
  const admin = (path, method, body) => call(`/api/admin${path}`, { method, body, cookie })

  let { data } = await call('/api/admin/state', { cookie })
  const target = data.bookings.find((b) => b.start === '10:00')
  assert.equal((await admin(`/bookings/${target.id}`, 'PATCH', { status: 'cancelled' })).status, 200)
  assert.ok(!(await call('/api/availability')).data.busy.some((b) => b.start === '10:00'), 'cancelling frees the slot')
  assert.equal((await admin('/bookings/missing', 'PATCH', { status: 'cancelled' })).status, 404)
  assert.equal((await admin(`/bookings/${target.id}`, 'PATCH', { status: 'bogus' })).status, 400)

  const overlap = { name: 'ידני', phone: '0521111111', serviceId: 'art', date: sunday, start: '11:00', status: 'confirmed' }
  assert.equal((await admin('/bookings', 'POST', overlap)).status, 200, 'owner may override a conflict')

  data = (await admin('/tasks', 'POST', { title: 'משימה', due: sunday, priority: 'high' })).data
  data = (await admin(`/tasks/${data.tasks[0].id}`, 'PATCH', { done: true })).data
  assert.equal(data.tasks[0].done, true)
  assert.ok(data.tasks[0].completedAt)
  data = (await admin(`/tasks/${data.tasks[0].id}`, 'DELETE')).data
  assert.equal(data.tasks.length, 0)

  assert.equal((await admin('/clients', 'POST', { name: 'כפול', phone: '0521111111' })).status, 409)
  const manual = data.clients.find((c) => c.phone === '0521111111')
  data = (await admin(`/clients/${manual.id}`, 'PATCH', { notes: 'פרטי' })).data
  assert.equal(data.clients.find((c) => c.id === manual.id).notes, 'פרטי')
  data = (await admin(`/clients/${manual.id}`, 'DELETE')).data
  assert.ok(!data.bookings.some((b) => b.clientId === manual.id), 'bookings go with the client')

  const real = data.bookings.length
  data = (await admin('/demo', 'POST')).data
  assert.ok(data.bookings.length > real)
  assert.equal((await admin('/demo', 'POST')).status, 200, 'loading twice is safe')
  data = (await admin('/demo', 'DELETE')).data
  assert.equal(data.bookings.length, real)
  assert.ok(!data.clients.some((c) => c.demo))
})

test('owner can manage suppliers and supplies', async () => {
  const cookie = await signIn()
  const admin = (path, method, body) => call(`/api/admin${path}`, { method, body, cookie })
  assert.equal((await call('/api/admin/supplies', { method: 'POST' })).status, 401)

  let { data } = await admin('/suppliers', 'POST', { name: 'ספק', phone: '', notes: '' })
  const supplierId = data.suppliers[0].id
  assert.equal((await admin('/suppliers', 'POST', { name: 'ספק', phone: 'abc', notes: '' })).status, 400)

  const item = { name: 'צמר', supplierId, unit: 'פקעות', quantity: 3, minQuantity: 5, ordered: false }
  for (const patch of [{ quantity: -1 }, { quantity: 1.5 }, { quantity: '3' }, { supplierId: 'nope' }, { ordered: 1 }]) {
    assert.equal((await admin('/supplies', 'POST', { ...item, ...patch })).status, 400, JSON.stringify(patch))
  }
  data = (await admin('/supplies', 'POST', item)).data
  const id = data.supplies[0].id
  assert.equal(data.supplies[0].ordered, false)

  data = (await admin(`/supplies/${id}`, 'PATCH', { delta: -10 })).data
  assert.equal(data.supplies[0].quantity, 0, 'never below zero')
  data = (await admin(`/supplies/${id}`, 'PATCH', { ...item, quantity: 8, ordered: true })).data
  assert.deepEqual([data.supplies[0].quantity, data.supplies[0].ordered], [8, true])
  assert.equal((await admin('/supplies/missing', 'PATCH', { delta: 1 })).status, 404)

  data = (await admin(`/suppliers/${supplierId}`, 'DELETE')).data
  assert.equal(data.supplies.length, 1, 'items outlive their supplier')
  assert.equal(data.supplies[0].supplierId, undefined)

  data = (await admin('/demo', 'POST')).data
  assert.ok(data.supplies.some((s) => s.demo))
  data = (await admin('/demo', 'DELETE')).data
  assert.equal(data.supplies.length, 1)
  assert.equal(data.suppliers.length, 0)
  assert.equal((await admin(`/supplies/${id}`, 'DELETE')).data.supplies.length, 0)
})

test('the server applies the same input rules as the dashboard', async () => {
  const cookie = await signIn()
  const admin = (path, method, body) => call(`/api/admin${path}`, { method, body, cookie })
  const visit = { name: 'לקוח', phone: '0523334444', serviceId: 'art', date: sunday, start: '10:30', status: 'confirmed' }
  const task = { title: 'משימה', due: sunday, priority: 'low' }
  const supplier = { name: 'ספק', phone: '', notes: '' }
  const refused = [
    ['/bookings', { ...visit, name: '12345' }], ['/bookings', { ...visit, phone: '052abc3334444' }], ['/bookings', { ...visit, date: '1999-01-01' }],
    ['/bookings', { ...visit, date: '2999-01-01' }], ['/bookings', { ...visit, start: '23:45' }], ['/bookings', { ...visit, start: '25:00' }],
    ['/clients', { name: '  ', phone: '0523334444' }], ['/clients', { name: 'שם\nשורה', phone: '0523334444' }],
    ['/tasks', { ...task, title: '!!' }], ['/tasks', { ...task, title: 'x'.repeat(141) }], ['/tasks', { ...task, due: '2999-01-01' }],
    ['/suppliers', { ...supplier, phone: '---' }], ['/suppliers', { ...supplier, notes: 'a\u0000b' }],
    ['/supplies', { name: '--', supplierId: '', unit: 'יח', quantity: 1, minQuantity: 1, ordered: false }],
    ['/supplies', { name: 'דבק', supplierId: '', unit: 'יח', quantity: 1000000, minQuantity: 1, ordered: false }],
  ]
  for (const [path, body] of refused) {
    const res = await admin(path, 'POST', body)
    assert.equal(res.status, 400, `${path} ${JSON.stringify(body).slice(0, 90)}`)
    assert.ok(res.data.error)
  }
  for (const password of ['', 'x'.repeat(201), 42]) assert.equal((await call('/api/admin/login', { method: 'POST', body: { password }, ip: '10.7.7.7' })).status, 400)
})

test('data survives a restart, sessions do not', async () => {
  const cookie = await signIn()
  const before = (await call('/api/admin/state', { cookie })).data.bookings.length
  await stop()
  await start()
  assert.equal((await call('/api/admin/state', { cookie })).status, 401)
  assert.equal((await call('/api/admin/state', { cookie: await signIn() })).data.bookings.length, before)
})

test('logout ends the session and the cookie is protected', async () => {
  const login = await call('/api/admin/login', { method: 'POST', body: { password } })
  assert.match(login.cookie, /HttpOnly/)
  assert.match(login.cookie, /SameSite=Strict/)
  const cookie = login.cookie.split(';')[0]
  assert.equal((await call('/api/admin/logout', { method: 'POST', cookie })).status, 200)
  assert.equal((await call('/api/admin/state', { cookie })).status, 401)
})

test('password guessing is throttled', async () => {
  const ip = '10.6.6.6'
  const guess = (attempt) => call('/api/admin/login', { method: 'POST', body: { password: attempt }, ip })
  for (let i = 0; i < 5; i++) assert.equal((await guess('wrong')).status, 401)
  assert.equal((await guess(password)).status, 429)
})
