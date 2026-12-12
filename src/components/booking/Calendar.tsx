import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useState } from 'react'
import { addDays, addMonths, DAY_NAMES, formatLong, formatMonth, nowInBusiness, startOfWeek } from '../../lib/time'
import { cx } from '../ui'

interface Props {
  isDisabled: (date: string) => boolean
  selected: string | null
  rangeEnd?: string | null
  marked?: string[]
  maxDate: string
  onPick: (date: string) => void
}
const SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']

export default function Calendar({ isDisabled, selected, rangeEnd, marked = [], maxDate, onPick }: Props) {
  const today = nowInBusiness().date
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`)
  const next = addMonths(month, 1)!
  const first = startOfWeek(month)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i)).filter((d) => startOfWeek(d) < next)
  const nav = 'grid size-11 place-items-center rounded-full hover:bg-sunken disabled:opacity-30'

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        {/* RTL: "previous" sits on the right and points right. */}
        <button type="button" className={nav} aria-label="החודש הקודם" disabled={month <= today} onClick={() => setMonth(addMonths(month, -1)!)}><CaretRight className="size-5" /></button>
        <p className="font-display text-lg" aria-live="polite">{formatMonth(month)}</p>
        <button type="button" className={nav} aria-label="החודש הבא" disabled={next > maxDate} onClick={() => setMonth(next)}><CaretLeft className="size-5" /></button>
      </div>
      <div key={month} className="fade grid grid-cols-7 gap-1 text-center">
        {SHORT.map((d, i) => <span key={d} className="text-sm text-muted" title={DAY_NAMES[i]}>{d}</span>)}
        {cells.map((d) => {
          if (d < month || d >= next) return <span key={d} />
          const off = d < today || d > maxDate || isDisabled(d)
          const isEnd = d === selected || d === rangeEnd
          const inRange = !!selected && !!rangeEnd && d > selected && d < rangeEnd
          return (
            <button key={d} type="button" disabled={off} onClick={() => onPick(d)} aria-label={formatLong(d)} aria-pressed={isEnd}
              className={cx('relative grid h-11 w-full place-items-center rounded-md tabular-nums',
                isEnd ? 'pop bg-brand font-bold text-brand-ink' : inRange ? 'bg-peach' : off ? 'text-muted opacity-40' : 'hover:bg-sunken',
                d === today && !isEnd && 'ring-1 ring-inset ring-brand')}>
              {Number(d.slice(8))}
              {marked.includes(d) && !isEnd && <span className="absolute bottom-1 size-1.5 rounded-full bg-brand" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
