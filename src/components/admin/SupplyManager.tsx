import { Minus, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { isLow, MAX_QUANTITY, type Supplier, type Supply, type SupplyFields } from '../../lib/model'
import { adjustSupply, removeSupplier, removeSupply, saveSupplier, saveSupply, useBusinessStore } from '../../lib/store'
import { Badge, Button, Card, Field, Input, Segmented, Select, Textarea, showFirstInvalid } from '../ui'
import { countError, hasErrors, itemError, LIMIT, nameError, notesError, supplierPhoneError, unitError } from '../../lib/validation'
import { confirmAction } from '../ui/confirm'
import { Expand, Item, Presence } from '../ui/motion'
import { useUnsaved } from './unsaved'

function SupplyForm({ item, suppliers, onClose }: { item?: Supply; suppliers: Supplier[]; onClose: () => void }) {
  const [initial] = useState(() => ({
    name: item?.name ?? '', supplierId: item?.supplierId ?? '', unit: item?.unit ?? 'יחידות',
    quantity: String(item?.quantity ?? 0), minQuantity: String(item?.minQuantity ?? 1),
  }))
  const [f, setF] = useState(initial)
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const upd = (patch: Partial<typeof f>) => setF({ ...f, ...patch })
  const guard = useUnsaved(!saving && JSON.stringify(f) !== JSON.stringify(initial), () => { setF(initial); setTried(false); onClose() })
  const errors = {
    name: itemError(f.name), unit: unitError(f.unit),
    supplierId: f.supplierId && !suppliers.some((s) => s.id === f.supplierId) ? 'הספק שנבחר כבר לא קיים' : undefined,
    quantity: countError(f.quantity, 'כמות במלאי'), minQuantity: countError(f.minQuantity, 'סף ההזמנה'),
  }
  const wrong: Partial<typeof errors> = tried ? errors : {}

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (hasErrors(errors)) return showFirstInvalid(e.currentTarget)
    if (saving) return
    setSaving(true)
    const fields: SupplyFields = { ...f, quantity: Number(f.quantity), minQuantity: Number(f.minQuantity), ordered: item?.ordered ?? false }
    if (await saveSupply(fields, item?.id)) onClose()
    else setSaving(false)
  }

  return (
    <Card>
      <form ref={guard} onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="שם הפריט" error={wrong.name}>{(id, d) => <Input id={id} aria-describedby={d} autoFocus value={f.name} maxLength={LIMIT.name} onChange={(e) => upd({ name: e.target.value })} />}</Field>
        <Field label="ספק" error={wrong.supplierId}>{(id, d) => <Select id={id} aria-describedby={d} value={f.supplierId} onChange={(e) => upd({ supplierId: e.target.value })}><option value="">ללא ספק</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>}</Field>
        <Field label="יחידה" error={wrong.unit}>{(id, d) => <Input id={id} aria-describedby={d} value={f.unit} maxLength={LIMIT.unit} onChange={(e) => upd({ unit: e.target.value })} />}</Field>
        <Field label="כמות במלאי" error={wrong.quantity}>{(id, d) => <Input id={id} aria-describedby={d} type="number" min={0} max={MAX_QUANTITY} step={1} inputMode="numeric" value={f.quantity} onChange={(e) => upd({ quantity: e.target.value })} />}</Field>
        <Field label="להזמין כשנשארו" error={wrong.minQuantity}>{(id, d) => <Input id={id} aria-describedby={d} type="number" min={0} max={MAX_QUANTITY} step={1} inputMode="numeric" value={f.minQuantity} onChange={(e) => upd({ minQuantity: e.target.value })} />}</Field>
        <div className="grid gap-2 sm:col-span-2 lg:col-span-3">
          <div className="flex gap-2"><Button type="submit" disabled={saving}>{item ? 'שמירת שינויים' : 'הוספת פריט'}</Button><Button variant="ghost" onClick={onClose}>ביטול</Button></div>
        </div>
      </form>
    </Card>
  )
}

function SupplierForm({ supplier, onClose }: { supplier?: Supplier; onClose: () => void }) {
  const [initial] = useState(() => ({ name: supplier?.name ?? '', phone: supplier?.phone ?? '', notes: supplier?.notes ?? '' }))
  const [f, setF] = useState(initial)
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const upd = (patch: Partial<typeof f>) => setF({ ...f, ...patch })
  const guard = useUnsaved(!saving && JSON.stringify(f) !== JSON.stringify(initial), () => { setF(initial); setTried(false); onClose() })
  const errors = { name: nameError(f.name, 'שם הספק'), phone: supplierPhoneError(f.phone), notes: notesError(f.notes, LIMIT.supplierNotes) }
  const wrong: Partial<typeof errors> = tried ? errors : {}

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (hasErrors(errors)) return showFirstInvalid(e.currentTarget)
    if (saving) return
    setSaving(true)
    if (await saveSupplier(f, supplier?.id)) onClose()
    else setSaving(false)
  }

  return (
    <Card>
      <form ref={guard} onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
        <Field label="שם הספק" error={wrong.name}>{(id, d) => <Input id={id} aria-describedby={d} autoFocus value={f.name} maxLength={LIMIT.name} onChange={(e) => upd({ name: e.target.value })} />}</Field>
        <Field label="טלפון (לא חובה)" error={wrong.phone}>{(id, d) => <Input id={id} aria-describedby={d} type="tel" dir="ltr" value={f.phone} maxLength={LIMIT.phone} onChange={(e) => upd({ phone: e.target.value })} />}</Field>
        <div className="sm:col-span-2"><Field label="הערות (לא חובה)" error={wrong.notes}>{(id, d) => <Textarea id={id} aria-describedby={d} rows={2} maxLength={LIMIT.supplierNotes} value={f.notes} onChange={(e) => upd({ notes: e.target.value })} />}</Field></div>
        <div className="grid gap-2 sm:col-span-2">
          <div className="flex gap-2"><Button type="submit" disabled={saving}>{supplier ? 'שמירת שינויים' : 'הוספת ספק'}</Button><Button variant="ghost" onClick={onClose}>ביטול</Button></div>
        </div>
      </form>
    </Card>
  )
}

function Stock() {
  const { supplies, suppliers } = useBusinessStore()
  const [filter, setFilter] = useState<'all' | 'low'>('all')
  const [editing, setEditing] = useState<string | null>(null) // an item id, or 'new'
  const low = supplies.filter(isLow)
  const shown = [...(filter === 'low' ? low : supplies)].sort((a, b) => Number(isLow(b)) - Number(isLow(a)) || a.name.localeCompare(b.name, 'he'))
  const edited = supplies.find((s) => s.id === editing)

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div><Segmented label="סינון מלאי" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'כל הפריטים' }, { value: 'low', label: `להזמנה (${low.length})` }]} /></div>
        <Button className="ms-auto" onClick={() => setEditing('new')}><Plus className="size-5" aria-hidden />פריט חדש</Button>
      </div>
      <Expand gap={16}>{(editing === 'new' || edited) && <SupplyForm key={editing} item={edited} suppliers={suppliers} onClose={() => setEditing(null)} />}</Expand>
      <Card>
        {!shown.length ? <p className="text-muted">{supplies.length ? 'אין פריטים להזמנה.' : 'עדיין אין פריטי מלאי.'}</p> : (
          <ul className="relative divide-y-2 divide-line">
            <Presence>
            {shown.map((item) => {
              const supplier = suppliers.find((s) => s.id === item.supplierId)
              return (
                <Item key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-48 flex-1">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-muted">{supplier?.name ?? 'ללא ספק'}{supplier?.phone && <> · <a className="underline" href={`tel:${supplier.phone}`}><bdi dir="ltr">{supplier.phone}</bdi></a></>} · סף הזמנה: {item.minQuantity}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {item.demo && <Badge>דוגמה</Badge>}
                    {isLow(item) && <Badge tone="warn">{item.quantity ? 'מלאי נמוך' : 'אזל'}</Badge>}
                    {item.ordered && <Badge tone="ok">הוזמן</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" aria-label={`הפחתת כמות, ${item.name}`} disabled={!item.quantity} onClick={() => void adjustSupply(item.id, -1)}><Minus className="size-4" /></Button>
                    <span className="min-w-20 text-center tabular-nums" aria-live="polite"><strong key={item.quantity} className="pop inline-block">{item.quantity}</strong> <span className="text-sm text-muted">{item.unit}</span></span>
                    <Button variant="ghost" aria-label={`הוספת כמות, ${item.name}`} disabled={item.quantity >= MAX_QUANTITY} onClick={() => void adjustSupply(item.id, 1)}><Plus className="size-4" /></Button>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="secondary" onClick={() => void saveSupply({ ...item, supplierId: item.supplierId ?? '', ordered: !item.ordered }, item.id, item.ordered ? 'סימון ההזמנה בוטל' : 'הפריט סומן כהוזמן')}>{item.ordered ? 'ביטול הסימון' : 'סימון כהוזמן'}</Button>
                    <Button variant="ghost" aria-label={`עריכת ${item.name}`} onClick={() => setEditing(item.id)}><PencilSimple className="size-5" /></Button>
                    <Button variant="ghost" aria-label={`מחיקת ${item.name}`} onClick={() => confirmAction(`למחוק את הפריט "${item.name}"?`).then((ok) => { if (ok) void removeSupply(item.id) })}><Trash className="size-5" /></Button>
                  </div>
                </Item>
              )
            })}
            </Presence>
          </ul>
        )}
      </Card>
    </div>
  )
}

function Suppliers() {
  const { supplies, suppliers } = useBusinessStore()
  const [editing, setEditing] = useState<string | null>(null)
  const edited = suppliers.find((s) => s.id === editing)

  return (
    <div className="grid gap-4">
      <Button className="justify-self-end" onClick={() => setEditing('new')}><Plus className="size-5" aria-hidden />ספק חדש</Button>
      <Expand gap={16}>{(editing === 'new' || edited) && <SupplierForm key={editing} supplier={edited} onClose={() => setEditing(null)} />}</Expand>
      <Card>
        {!suppliers.length ? <p className="text-muted">עדיין אין ספקים.</p> : (
          <ul className="relative divide-y-2 divide-line">
            <Presence>
            {[...suppliers].sort((a, b) => a.name.localeCompare(b.name, 'he')).map((s) => {
              const items = supplies.filter((i) => i.supplierId === s.id)
              const low = items.filter(isLow)
              return (
                <Item key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-48 flex-1">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-sm text-muted">{s.phone && <><a className="underline" href={`tel:${s.phone}`}><bdi dir="ltr">{s.phone}</bdi></a> · </>}{items.length} פריטים</p>
                    {s.notes && <p className="text-sm">{s.notes}</p>}
                    {low.length > 0 && <p className="text-sm">להזמנה: {low.map((i) => i.name).join(', ')}</p>}
                  </div>
                  {s.demo && <Badge>דוגמה</Badge>}
                  <div className="flex gap-1">
                    <Button variant="ghost" aria-label={`עריכת ${s.name}`} onClick={() => setEditing(s.id)}><PencilSimple className="size-5" /></Button>
                    <Button variant="ghost" aria-label={`מחיקת ${s.name}`} onClick={() => confirmAction(`למחוק את הספק "${s.name}"? הפריטים שלו יישארו ללא ספק.`).then((ok) => { if (ok) void removeSupplier(s.id) })}><Trash className="size-5" /></Button>
                  </div>
                </Item>
              )
            })}
            </Presence>
          </ul>
        )}
      </Card>
    </div>
  )
}

export default function SupplyManager() {
  const [view, setView] = useState<'stock' | 'suppliers'>('stock')
  return (
    <div className="grid gap-4">
      <div><Segmented label="מלאי וספקים" value={view} onChange={setView} options={[{ value: 'stock', label: 'מלאי' }, { value: 'suppliers', label: 'ספקים' }]} /></div>
      <div key={view} className="enter">{view === 'stock' ? <Stock /> : <Suppliers />}</div>
    </div>
  )
}
