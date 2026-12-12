import { cx } from '../ui'

export default function TimeGrid({ slots, value, onPick }: { slots: { time: string; available: boolean }[]; value: string | null; onPick: (t: string) => void }) {
  if (!slots.length) return <p className="text-muted">לא נותרו שעות בתאריך הזה. בחרו יום אחר.</p>
  return (
    <div className="stagger grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">
      {slots.map((s) => (
        <button key={s.time} type="button" dir="ltr" disabled={!s.available} aria-pressed={value === s.time} onClick={() => onPick(s.time)}
          className={cx('min-h-11 rounded-full border-2 tabular-nums', value === s.time ? 'pop border-brand bg-brand font-bold text-brand-ink' : 'border-line bg-surface hover:border-brand', !s.available && 'line-through opacity-40')}>
          {s.time}
        </button>
      ))}
    </div>
  )
}
