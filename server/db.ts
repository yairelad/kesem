import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { Booking, Client, State, Supplier, Supply, Task } from '../src/lib/model'

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, notes TEXT NOT NULL, createdAt TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, seriesId TEXT, cadence TEXT, serviceId TEXT NOT NULL, date TEXT NOT NULL, start TEXT NOT NULL,
  durationMin INTEGER NOT NULL, clientId TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE, contactName TEXT NOT NULL,
  notes TEXT NOT NULL, status TEXT NOT NULL, source TEXT NOT NULL, createdAt TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS bookings_date ON bookings(date);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, due TEXT NOT NULL, priority TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0,
  completedAt TEXT, createdAt TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, notes TEXT NOT NULL, createdAt TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS supplies (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, supplierId TEXT REFERENCES suppliers(id) ON DELETE SET NULL, unit TEXT NOT NULL,
  quantity INTEGER NOT NULL, minQuantity INTEGER NOT NULL, ordered INTEGER NOT NULL DEFAULT 0, createdAt TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (tokenHash TEXT PRIMARY KEY, expiresAt INTEGER NOT NULL);
`

type Table = 'bookings' | 'clients' | 'tasks' | 'suppliers' | 'supplies'
const FLAGS = new Set(['demo', 'done', 'ordered'])

export function openDatabase(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec(SCHEMA)

  const run = (sql: string, ...args: SQLInputValue[]) => db.prepare(sql).run(...args)
  const all = (sql: string, ...args: SQLInputValue[]) => db.prepare(sql).all(...args) as Record<string, unknown>[]

  /** SQLite rows to app objects: NULL becomes absent, 0/1 flags become booleans. */
  const read = <T>(table: Table) =>
    all(`SELECT * FROM ${table} ORDER BY createdAt, rowid`).map((row) => {
      const out: Record<string, unknown> = {}
      for (const [k, v] of Object.entries(row)) if (v !== null) out[k] = FLAGS.has(k) ? v === 1 : v
      if (!out.demo) delete out.demo
      return out as T
    })

  function insert(table: Table, record: Booking | Client | Task | Supplier | Supply) {
    const entries = Object.entries(record).filter(([, v]) => v !== undefined)
    const values = entries.map(([, v]) => (typeof v === 'boolean' ? Number(v) : (v as SQLInputValue)))
    run(`INSERT INTO ${table} (${entries.map(([k]) => k).join(', ')}) VALUES (${entries.map(() => '?').join(', ')})`, ...values)
  }

  function transaction<T>(fn: () => T) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }

  const state = (): State => ({
    bookings: read<Booking>('bookings'), clients: read<Client>('clients'), tasks: read<Task>('tasks'),
    suppliers: read<Supplier>('suppliers'), supplies: read<Supply>('supplies'),
  })

  return { run, all, insert, transaction, state, close: () => db.close() }
}
export type Database = ReturnType<typeof openDatabase>
