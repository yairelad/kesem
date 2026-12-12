import { services } from '../src/config'
import type { Booking, Client, Task } from '../src/lib/model'
import { hasRoom } from '../src/lib/slots'
import { addDays, hoursFor, nowInBusiness, toTime } from '../src/lib/time'
import type { Database } from './db'

export function removeDemo(db: Database) {
  db.run('DELETE FROM bookings WHERE demo = 1')
  db.run('DELETE FROM tasks WHERE demo = 1')
  db.run('DELETE FROM supplies WHERE demo = 1')
  // Likewise a sample supplier that a real item now points to.
  db.run('DELETE FROM suppliers WHERE demo = 1 AND id NOT IN (SELECT supplierId FROM supplies WHERE supplierId IS NOT NULL)')
  // A sample client that has since received a real booking is kept.
  db.run('DELETE FROM clients WHERE demo = 1 AND id NOT IN (SELECT clientId FROM bookings)')
}

/** Clearly labelled sample records so the owner can try the dashboard. Never loaded automatically. */
export function loadDemo(db: Database) {
  removeDemo(db)
  const existing = db.state()
  const today = nowInBusiness().date
  const stamp = (offset: number) => `${addDays(today, offset)}T09:00:00.000Z`

  const clients: Client[] = [1, 2, 3, 4, 5].map((n) => ({
    id: `demo-c${n}`, name: `לקוח לדוגמה ${n}`, phone: `050000000${n}`, notes: '', createdAt: stamp(-n * 5), demo: true,
  }))
  for (const c of clients) if (!existing.clients.some((e) => e.id === c.id || e.phone === c.phone)) db.insert('clients', c)
  const ids = new Set(db.state().clients.map((c) => c.id))
  const usable = clients.filter((c) => ids.has(c.id))

  for (let offset = -21, i = 0; usable.length && offset <= 21; offset++) {
    const date = addDays(today, offset)
    const [period] = hoursFor(date)
    if (!period) continue
    for (let k = 0; k < Math.abs(offset * 7) % 4; k++, i++) {
      const client = usable[i % usable.length]
      const start = toTime(period.open + 60 + k * 120)
      if (!hasRoom(existing.bookings, date, start, 30)) continue // never collide with real records
      const booking: Booking = {
        id: `demo-b${i}`, kind: 'slot', serviceId: services[i % services.length].id, date, start, durationMin: 30,
        clientId: client.id, contactName: client.name, notes: '', source: 'admin', createdAt: stamp(Math.min(offset, 0)), demo: true,
        status: offset < 0 ? (i % 9 === 0 ? 'cancelled' : 'completed') : i % 3 === 0 ? 'pending' : 'confirmed',
      }
      db.insert('bookings', booking)
    }
  }

  const kept = new Set(db.state().suppliers.map((s) => s.id))
  for (const n of [1, 2]) {
    if (!kept.has(`demo-s${n}`)) db.insert('suppliers', { id: `demo-s${n}`, name: `ספק לדוגמה ${n}`, phone: `040000000${n}`, notes: '', createdAt: stamp(-40), demo: true })
  }
  const items: [string, string, number, number][] = [['צמר אקריליק', 'פקעות', 4, 10], ['חרוזי זכוכית', 'שקיות', 25, 8], ['סרט סאטן', 'גלילים', 0, 5], ['דבק יצירה', 'יחידות', 12, 6]]
  items.forEach(([name, unit, quantity, minQuantity], i) => {
    db.insert('supplies', { id: `demo-i${i}`, name: `${name} (דוגמה)`, supplierId: `demo-s${(i % 2) + 1}`, unit, quantity, minQuantity, ordered: i === 0, createdAt: stamp(-20), demo: true })
  })

  const titles = ['לאשר הגעה', 'לשלוח הצעת מחיר', 'לחזור ללקוח אחרי ביקור', 'להזמין מלאי מספק', 'לעדכן חלון ראווה', 'לסדר מדף צמר']
  titles.forEach((title, i) => {
    const task: Task = {
      id: `demo-t${i}`, title: `${title} (דוגמה)`, due: addDays(today, i - 2), priority: (['high', 'normal', 'low'] as const)[i % 3],
      done: i % 2 === 0, completedAt: i % 2 === 0 ? stamp(-i * 4) : undefined, createdAt: stamp(-30), demo: true,
    }
    db.insert('tasks', task)
  })
}
