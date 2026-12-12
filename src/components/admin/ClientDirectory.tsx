import { MagnifyingGlass } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { serviceName } from '../../config'
import { CADENCE_LABEL, normalizePhone, STATUS_LABEL, type Client } from '../../lib/model'
import { addClient, removeClient, setClientNotes, useBusinessStore } from '../../lib/store'
import { formatShort, nowInBusiness } from '../../lib/time'
import { hasErrors, LIMIT, nameError, notesError, phoneError } from '../../lib/validation'
import { Badge, Button, Card, cx, Field, Input, Textarea, showFirstInvalid } from '../ui'
import { confirmAction } from '../ui/confirm'
import { Item, Presence } from '../ui/motion'
import { useUnsaved } from './unsaved'

/** Saved explicitly, so the background refresh never overwrites what is being typed. */
function Notes({ client }: { client: Client }) {
  const [draft, setDraft] = useState(client.notes)
  const [saving, setSaving] = useState(false)
  // Only typing counts: a note changed on another device is not an unsaved edit here.
  const [typed, setTyped] = useState(false)
  const error = notesError(draft, LIMIT.clientNotes)
  const guard = useUnsaved(typed && !saving && draft.trim() !== client.notes, () => { setDraft(client.notes); setTyped(false) })
  async function save() {
    if (saving || error) return
    setSaving(true)
    if (await setClientNotes(client.id, draft)) setTyped(false)
    setSaving(false)
  }
  return (
    <div ref={guard} className="grid gap-2">
      <Field label="הערות פרטיות" error={error}>{(id, d) => <Textarea id={id} aria-describedby={d} rows={3} maxLength={LIMIT.clientNotes} value={draft} onChange={(e) => { setDraft(e.target.value); setTyped(true) }} />}</Field>
      <div><Button variant="secondary" disabled={saving || !!error || draft.trim() === client.notes} onClick={save}>שמירת הערות</Button></div>
    </div>
  )
}

export default function ClientDirectory() {
  const { clients, bookings } = useBusinessStore()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const taken = clients.find((c) => c.phone === normalizePhone(phone))
  const errors = { name: nameError(name), phone: phoneError(phone) ?? (taken ? `המספר כבר רשום ללקוח ${taken.name}` : undefined) }
  const wrong: Partial<typeof errors> = tried ? errors : {}
  const today = nowInBusiness().date
  const clear = () => { setName(''); setPhone(''); setTried(false) }
  const guard = useUnsaved(!saving && !!(name.trim() || phone.trim()), clear)
  const q = query.trim()
  const shown = clients.filter((c) => !q || c.name.includes(q) || c.phone.includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'he'))
  const client = clients.find((c) => c.id === selected)
  const history = bookings.filter((b) => b.clientId === client?.id).sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start))
  const upcoming = history.filter((b) => b.kind === 'recurring' && b.date >= today && b.status !== 'cancelled').reverse()

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (hasErrors(errors)) return showFirstInvalid(e.currentTarget)
    if (saving) return
    setSaving(true)
    if (await addClient(name, phone)) clear()
    setSaving(false)
  }

  return (
    <div className="grid gap-4">
      <Card>
        <form ref={guard} onSubmit={submit} noValidate className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Field label="לקוח חדש: שם" error={wrong.name}>{(id, d) => <Input id={id} aria-describedby={d} value={name} maxLength={LIMIT.name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="טלפון" error={wrong.phone}>{(id, d) => <Input id={id} aria-describedby={d} type="tel" dir="ltr" value={phone} maxLength={LIMIT.phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
          <Button type="submit" disabled={saving} className="sm:mt-7">הוספה</Button>
        </form>
      </Card>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <label className="flex items-center gap-2 rounded-full border-2 border-control bg-surface px-4 shadow-sm focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/30">
            <MagnifyingGlass className="size-5 shrink-0 text-muted" aria-hidden />
            <input type="search" aria-label="חיפוש לפי שם או טלפון" placeholder="חיפוש לפי שם או טלפון" value={query} maxLength={LIMIT.search} onChange={(e) => setQuery(e.target.value.replace(/[\u0000-\u001F\u007F<>]/g, ''))} className="min-h-12 w-full min-w-0 bg-transparent outline-none placeholder:text-muted" />
          </label>
          {!shown.length ? <p className="mt-3 text-muted">{clients.length ? 'לא נמצאו לקוחות.' : 'עדיין אין לקוחות. הם נוספים אוטומטית מכל ביקור שנשמר.'}</p> : (
            <ul className="relative mt-3 max-h-96 overflow-auto">
              <Presence>
              {shown.map((c) => (
                <Item key={c.id}>
                  <button type="button" aria-pressed={c.id === selected} onClick={() => setSelected(c.id)} className={cx('press-soft flex w-full flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-start', c.id === selected ? 'bg-peach' : 'hover:bg-sunken')}>
                    <span className="font-semibold">{c.name}</span>
                    <span className="text-sm text-muted"><bdi dir="ltr">{c.phone}</bdi> · {bookings.filter((b) => b.clientId === c.id).length} ביקורים</span>
                  </button>
                </Item>
              ))}
              </Presence>
            </ul>
          )}
        </Card>
        {client ? (
          <div key={client.id} className="enter min-w-0">
          <Card className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl">{client.name}</h3>{client.demo && <Badge>דוגמה</Badge>}
              <a className="ms-auto underline" href={`tel:${client.phone}`}><bdi dir="ltr">{client.phone}</bdi></a>
            </div>
            <p>{upcoming.length ? `ביקור קבוע (${CADENCE_LABEL[upcoming[0].cadence ?? 'once']}): ${upcoming.length} מועדים קרובים, הבא ב-${formatShort(upcoming[0].date)}` : 'אין ביקור קבוע פעיל.'}</p>
            <Notes key={client.id} client={client} />
            <h4 className="font-semibold">היסטוריית ביקורים</h4>
            {!history.length ? <p className="text-muted">אין ביקורים.</p> : (
              <ul className="max-h-72 divide-y-2 divide-line overflow-auto">
                {history.map((b) => <li key={b.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span>{formatShort(b.date)} · <bdi dir="ltr">{b.start}</bdi> · {serviceName(b.serviceId)}</span><span className="text-muted">{STATUS_LABEL[b.status]}</span></li>)}
              </ul>
            )}
            <Button variant="ghost" className="justify-self-start text-bad" onClick={() => confirmAction(`למחוק לצמיתות את ${client.name} ואת כל הביקורים שלו?`).then((ok) => { if (ok) void removeClient(client.id).then((done) => { if (done) setSelected(null) }) })}>מחיקת לקוח וביקורים</Button>
          </Card>
          </div>
        ) : <p className="p-4 text-muted">בחרו לקוח כדי לראות פרטים והיסטוריה.</p>}
      </div>
    </div>
  )
}
