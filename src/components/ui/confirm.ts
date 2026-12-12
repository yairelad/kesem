import { buttonClass, cx } from '.'

/** An animated stand-in for window.confirm. Escape and the cancel button resolve to false. */
export function confirmAction(message: string, action = 'מחיקה', cancel = 'ביטול') {
  return new Promise<boolean>((resolve) => {
    const dialog = document.createElement('dialog')
    dialog.className = 'm-auto w-[min(92vw,26rem)] rounded-lg border-2 border-line bg-surface p-6 text-ink shadow-lg backdrop:bg-[#12242c]/60'
    const form = document.createElement('form')
    form.method = 'dialog'
    form.className = 'grid gap-5'
    const text = document.createElement('p')
    text.id = 'confirm-message'
    text.className = 'font-semibold'
    text.textContent = message
    const row = document.createElement('div')
    row.className = 'flex justify-end gap-2'
    const button = (label: string, value: string, className: string) => {
      const b = document.createElement('button')
      b.value = value
      b.className = className
      b.textContent = label
      row.append(b)
      return b
    }
    button(cancel, '', buttonClass('ghost')).autofocus = true
    button(action, 'ok', cx(buttonClass(), 'bg-bad! hover:bg-bad!'))
    form.append(text, row)
    dialog.append(form)
    dialog.setAttribute('aria-labelledby', text.id)
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'ok')
      setTimeout(() => dialog.remove(), 300)
    })
    document.body.append(dialog)
    dialog.showModal()
  })
}
