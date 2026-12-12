import { Trash } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import type { Priority } from '../../lib/model'
import { addTask, removeTask, setTaskDone, useBusinessStore } from '../../lib/store'
import { formatShort, nowInBusiness } from '../../lib/time'
import { dateError, dateRange, hasErrors, LIMIT, titleError } from '../../lib/validation'
import { Badge, Button, Card, cx, Field, Input, Segmented, Select, type Tone, showFirstInvalid } from '../ui'
import { confirmAction } from '../ui/confirm'
import { Item, Presence } from '../ui/motion'
import { useUnsaved } from './unsaved'

const PRIORITY: Record<Priority, { label: string; tone: Tone; rank: number }> = {
  high: { label: 'דחוף', tone: 'bad', rank: 0 }, normal: { label: 'רגיל', tone: 'neutral', rank: 1 }, low: { label: 'נמוך', tone: 'neutral', rank: 2 },
}
const SUGGESTIONS = ['לאשר הגעה', 'לשלוח הצעת מחיר', 'לחזור ללקוח אחרי ביקור']

export default function TaskManager() {
  const { tasks } = useBusinessStore()
  const today = nowInBusiness().date
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(today)
  const [priority, setPriority] = useState<Priority>('normal')
  const [filter, setFilter] = useState<'open' | 'done' | 'all'>('open')
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const errors = { title: titleError(title), due: dateError(due) }
  const wrong: Partial<typeof errors> = tried ? errors : {}
  const range = dateRange()
  const clear = () => { setTitle(''); setDue(today); setPriority('normal'); setTried(false) }
  const guard = useUnsaved(!saving && (!!title.trim() || due !== today || priority !== 'normal'), clear)
  const shown = tasks
    .filter((t) => filter === 'all' || t.done === (filter === 'done'))
    .sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due) || PRIORITY[a.priority].rank - PRIORITY[b.priority].rank)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (hasErrors(errors)) return showFirstInvalid(e.currentTarget)
    if (saving) return
    setSaving(true)
    if (await addTask(title, due, priority)) clear()
    setSaving(false)
  }

  return (
    <div className="grid gap-4">
      <Card>
        <form ref={guard} onSubmit={submit} noValidate className="grid items-start gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
          <Field label="משימה חדשה" error={wrong.title}>{(id, d) => <Input id={id} aria-describedby={d} list="task-ideas" maxLength={LIMIT.title} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <Field label="לביצוע עד" error={wrong.due}>{(id, d) => <Input id={id} aria-describedby={d} type="date" min={range.min} max={range.max} value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
          <Field label="עדיפות">{(id) => <Select id={id} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{Object.entries(PRIORITY).map(([v, p]) => <option key={v} value={v}>{p.label}</option>)}</Select>}</Field>
          <Button type="submit" disabled={saving} className="sm:mt-7">הוספה</Button>
          <datalist id="task-ideas">{SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
        </form>
      </Card>
      <div><Segmented label="סינון משימות" value={filter} onChange={setFilter} options={[{ value: 'open', label: 'פתוחות' }, { value: 'done', label: 'הושלמו' }, { value: 'all', label: 'הכול' }]} /></div>
      <Card>
        {!shown.length ? <p className="text-muted">אין משימות להצגה.</p> : (
          <ul className="relative divide-y-2 divide-line">
            <Presence>
            {shown.map((t) => (
              <Item key={t.id} className="flex flex-wrap items-center gap-3 py-2">
                <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" className="check" checked={t.done} onChange={() => void setTaskDone(t.id, !t.done)} />
                  <span className={cx(t.done && 'text-muted line-through')}>{t.title}</span>
                </label>
                <Badge tone={PRIORITY[t.priority].tone}>{PRIORITY[t.priority].label}</Badge>
                {!t.done && t.due < today ? <Badge tone="warn">באיחור · {formatShort(t.due)}</Badge> : <span className="text-sm text-muted">{formatShort(t.due)}</span>}
                <Button variant="ghost" aria-label={`מחיקת המשימה ${t.title}`} onClick={() => confirmAction(`למחוק את המשימה "${t.title}"?`).then((ok) => { if (ok) void removeTask(t.id) })}><Trash className="size-5" /></Button>
              </Item>
            ))}
            </Presence>
          </ul>
        )}
      </Card>
    </div>
  )
}
