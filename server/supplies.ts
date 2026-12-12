import type { SupplierFields, SupplyFields } from '../src/lib/model'
import { itemError, LIMIT, nameError, notesError, unitError } from '../src/lib/validation'
import type { Database } from './db'
import * as v from './validate'

export const supplierFields = (body: v.Body): SupplierFields => ({
  name: v.field(body, 'name', (s) => nameError(s, 'שם הספק')), phone: v.supplierPhone(body), notes: v.field(body, 'notes', (s) => notesError(s, LIMIT.supplierNotes)),
})

export function supplyFields(db: Database, body: v.Body): SupplyFields {
  const supplierId = v.text(body, 'supplierId', { max: 60 })
  if (supplierId && !db.all('SELECT 1 FROM suppliers WHERE id = ?', supplierId).length) throw new v.HttpError(400, 'ספק לא מוכר')
  return {
    supplierId, name: v.field(body, 'name', itemError), unit: v.field(body, 'unit', unitError),
    quantity: v.integer(body, 'quantity'), minQuantity: v.integer(body, 'minQuantity'), ordered: v.flag(body, 'ordered'),
  }
}
