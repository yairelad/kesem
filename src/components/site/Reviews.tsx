import { Star } from '@phosphor-icons/react'
import { asset, links, maps, reviews } from '../../config'
import { buttonClass, Card } from '../ui'
import T from '../motion-primitives/animated-text'
import { LoadingImage } from '../loader/Loader'

const five = [0, 1, 2, 3, 4]
const stars = five.map((i) => <Star key={i} weight="fill" className="size-[min(1.75rem,9vw)] shrink-0 text-tertiary" />)

export default function Reviews() {
  return (
    <section id="reviews" className="page section">
      <div className="grid overflow-hidden rounded-xl bg-peach md:grid-cols-[2fr_3fr]">
        <LoadingImage src={asset('assets/art/bloom-panel.webp')} alt="" loading="lazy" className="h-56 w-full md:h-full md:min-h-[26rem]" />
        <div className="grid content-center justify-items-center gap-4 px-6 py-12 text-center">
          <h2 className="heading"><T>{`${maps.userRatingCount} דירוגים בגוגל`}</T></h2>
          <p className="font-display text-7xl leading-none"><T delay={0.2}>{String(maps.rating)}</T></p>
          <div className="relative w-max" role="img" aria-label={`${maps.rating} כוכבים`}>
            <div className="flex opacity-30">{stars}</div>
            <div className="absolute inset-y-0 start-0 flex overflow-hidden" style={{ width: `${(maps.rating / 5) * 100}%` }}>{stars}</div>
          </div>
          <a href={links.maps} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>קריאת הביקורות בגוגל מפות</a>
        </div>
      </div>
      {reviews.length > 0 && (
        <ul className="mt-6 grid gap-6 md:grid-cols-3">
          {reviews.map((r, i) => <li key={i}><Card><p className="font-semibold">{r.authorAttribution?.displayName} · {r.rating} ★</p><p className="mt-2 text-muted"><T>{r.text?.text ?? ''}</T></p></Card></li>)}
        </ul>
      )}
    </section>
  )
}
