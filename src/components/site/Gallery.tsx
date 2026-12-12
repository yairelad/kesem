import { CaretLeft, CaretRight, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { asset, photos, videos } from '../../config'
import { Segmented } from '../ui'
import { Item, Presence } from '../ui/motion'
import T from '../motion-primitives/animated-text'
import { LoadingImage } from '../loader/Loader'

const labels: Record<string, string> = { all: 'הכול', jewelry: 'תכשיטנות', yarn: 'צמר וסרטים', sewing: 'חוטי רקמה', art: 'יצירה', store: 'החנות' }

export default function Gallery() {
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const shown = photos.filter((p) => filter === 'all' || p.category === filter)
  const step = (n: number) => setOpen((i) => (i === null ? i : (i + n + shown.length) % shown.length))

  useEffect(() => {
    const d = dialog.current!
    if (open !== null && !d.open) d.showModal()
    if (open === null && d.open) d.close()
  }, [open])

  // The last picture stays in the dialog while it animates shut.
  const [last, setLast] = useState<number | null>(null)
  if (open !== null && open !== last) setLast(open)
  const index = open ?? last
  const current = index === null ? undefined : shown[index]
  const round = 'absolute grid size-11 place-items-center rounded-full bg-[#12242c]/70 text-white hover:bg-[#12242c]'
  return (
    <section id="gallery" className="page section max-w-wide!">
      <h2 className="heading"><T>מבט פנימה</T></h2>
      <div className="mt-5 max-w-3xl"><Segmented label="סינון תמונות" value={filter} onChange={setFilter} options={Object.entries(labels).map(([value, label]) => ({ value, label }))} /></div>
      <ul className="relative mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
        <Presence>
        {shown.map((p, i) => (
          <Item key={p.id}>
            <button type="button" onClick={() => setOpen(i)} className="zoom block w-full overflow-hidden rounded-lg shadow-md sm:rounded-xl">
              <LoadingImage src={asset(p.thumb)} alt={p.alt} loading="lazy" className="aspect-square w-full" />
            </button>
          </Item>
        ))}
        </Presence>
      </ul>
      {videos.length > 0 && <div className="mt-6 grid gap-3 md:grid-cols-2">{videos.map((v) => <video key={v.file} src={asset(v.file)} controls preload="metadata" className="rounded-xl shadow-lg" />)}</div>}
      <dialog ref={dialog} aria-label="תצוגת תמונה" onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && setOpen(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1) }}
        className="m-auto max-h-[94vh] w-[min(94vw,68rem)] max-w-none overflow-hidden rounded-xl bg-[#12242c] p-0 shadow-lg backdrop:bg-[#12242c]/85">
        {current && (
          <figure className="relative">
            <div key={current.file} className="pop">
            <LoadingImage key={current.file} src={asset(current.file)} alt={current.alt} className="h-[min(72vh,94vw)] w-full bg-transparent! text-white" imgClassName="object-contain" />
            </div>
            <figcaption className="px-6 py-3 text-white">{current.alt} · <bdi dir="ltr">{index! + 1}/{shown.length}</bdi></figcaption>
            <button type="button" autoFocus aria-label="סגירה" onClick={() => setOpen(null)} className={`${round} start-2 top-2`}><X className="size-5" /></button>
            <button type="button" aria-label="התמונה הקודמת" onClick={() => step(-1)} className={`${round} start-2 top-1/2`}><CaretRight className="size-5" /></button>
            <button type="button" aria-label="התמונה הבאה" onClick={() => step(1)} className={`${round} end-2 top-1/2`}><CaretLeft className="size-5" /></button>
          </figure>
        )}
      </dialog>
    </section>
  )
}
