import { useRef, useState } from 'react'
import { cx } from '../ui'

export interface Bar { key: string; label: string; tooltip: string; value: number }
interface Props {
  title: string
  bars: Bar[]
  /** Selected window as inclusive indices; enables drag-to-select. */
  selection?: [number, number]
  onSelect?: (range: [number, number]) => void
  tickEvery?: number
}

/** Single-series column chart. Flows right to left with the page, so time reads in Hebrew order. */
export default function BarChart({ title, bars, selection, onSelect, tickEvery = 1 }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const anchor = useRef<number | null>(null)
  const max = Math.max(1, ...bars.map((b) => b.value))

  const indexAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return Math.min(bars.length - 1, Math.max(0, Math.floor(((r.right - e.clientX) / r.width) * bars.length)))
  }

  return (
    <figure className="min-w-0">
      <figcaption className="flex flex-wrap justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted" aria-live="polite">{hover === null || !bars[hover] ? `שיא: ${Math.max(0, ...bars.map((b) => b.value))}` : bars[hover].tooltip}</span>
      </figcaption>
      <div className={cx('mt-3 flex h-40 items-stretch border-b-2 border-line', onSelect && 'cursor-crosshair touch-pan-y select-none')}
        aria-hidden
        onPointerDown={(e) => { if (!onSelect) return; e.currentTarget.setPointerCapture(e.pointerId); anchor.current = indexAt(e); onSelect([anchor.current, anchor.current]) }}
        onPointerMove={(e) => {
          const i = indexAt(e)
          setHover(i)
          if (onSelect && anchor.current !== null) onSelect([Math.min(anchor.current, i), Math.max(anchor.current, i)])
        }}
        onPointerUp={() => { anchor.current = null }}
        onPointerCancel={() => { anchor.current = null }}
        onPointerLeave={() => setHover(null)}>
        {bars.map((b, i) => (
          <div key={b.key} className={cx('flex min-w-0 flex-1 items-end justify-center px-[0.5px] transition-colors sm:px-px', selection && i >= selection[0] && i <= selection[1] && 'bg-peach', hover === i && 'bg-sunken')}>
            <div className={cx('grow-in w-full max-w-6 rounded-t-[4px] bg-bar transition-[height,opacity] duration-300', selection && (i < selection[0] || i > selection[1]) && 'opacity-35')} style={{ height: `${(b.value / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex text-xs text-muted" aria-hidden>
        {bars.map((b, i) => <span key={b.key} className="relative h-4 min-w-0 flex-1">{i % tickEvery === 0 && <bdi dir="ltr" className="absolute start-0 whitespace-nowrap">{b.label}</bdi>}</span>)}
      </div>
      <details className="mt-2 text-sm">
        <summary className="text-muted">הצגה כטבלה</summary>
        <div className="mt-2 max-h-52 overflow-auto">
          <table className="w-full"><tbody>{bars.map((b) => <tr key={b.key} className="border-b-2 border-line"><th scope="row" className="py-1 text-start font-normal"><bdi dir="ltr">{b.label}</bdi></th><td className="text-end tabular-nums">{b.value}</td></tr>)}</tbody></table>
        </div>
      </details>
    </figure>
  )
}
