import { useState, type FormEvent } from 'react'
import { isValidPhone } from '../../lib/model'
import { Button, Field, Input, Textarea, showFirstInvalid } from '../ui'

export interface Contact { name: string; phone: string; notes: string }

export default function ContactForm({ ready, summary, onSubmit }: { ready: boolean; summary: string; onSubmit: (c: Contact) => Promise<void> }) {
  const [c, setC] = useState<Contact>({ name: '', phone: '', notes: '' })
  const [tried, setTried] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const nameError = tried && c.name.trim().length < 2 ? 'יש להזין שם' : undefined
  const phoneError = tried && !isValidPhone(c.phone) ? 'יש להזין מספר טלפון ישראלי תקין' : undefined

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    setError('')
    if (c.name.trim().length < 2 || !isValidPhone(c.phone)) return showFirstInvalid(e.currentTarget)
    if (sending || !ready) return
    setSending(true)
    try { await onSubmit(c) } catch (err) { setError((err as Error).message) } finally { setSending(false) }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-3">
      <p className="rounded-md bg-sky px-4 py-3 font-semibold" aria-live="polite"><span key={summary} className="enter block">{summary}</span></p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="שם מלא" error={nameError}>{(id, d) => <Input id={id} aria-describedby={d} autoComplete="name" maxLength={80} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />}</Field>
        <Field label="טלפון" error={phoneError}>{(id, d) => <Input id={id} aria-describedby={d} type="tel" dir="ltr" className="text-right" autoComplete="tel" maxLength={20} value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />}</Field>
      </div>
      <Field label="מה אתם מחפשים? (לא חובה)">{(id) => <Textarea id={id} rows={2} maxLength={500} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} />}</Field>
      {error && <p role="alert" className="text-bad">{error}</p>}
      <p className="text-sm text-muted">השם, הטלפון וההערה נשלחים לחנות ונשמרים אצלה לצורך תיאום הביקור.</p>
      <Button type="submit" disabled={!ready || sending}>{sending ? 'שולח…' : 'שליחת הבקשה'}</Button>
    </form>
  )
}
