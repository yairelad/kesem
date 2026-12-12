import { ArrowLeft, MapPin, Phone, Star } from '@phosphor-icons/react'
import type { PointerEvent } from 'react'
import { asset, config, links, maps } from '../../config'
import { isStill } from '../../lib/a11y'
import { buttonClass, cx } from '../ui'
import WazeIcon from '../ui/WazeIcon'
import T from '../motion-primitives/animated-text'

/** Roses in the four corners and four butterflies beside them, cut from a photo of the shop sign. Left and right are physical, as on the sign. */
const signArt = [
  ['flowers-tl', 'left-0 top-0 w-[1.3em]'],
  ['flowers-tr', 'right-0 top-0 w-[1.35em]'],
  ['flowers-bl', 'bottom-0 left-0 w-[1.2em]'],
  ['flowers-br', 'bottom-0 right-0 w-[1.35em]'],
  ['butterfly-1', 'left-[0.74em] top-[0.82em] w-[0.34em]'],
  ['butterfly-2', 'left-[0.16em] top-[0.92em] w-[0.42em]'],
  ['butterfly-3', 'right-[0.6em] top-[0.8em] w-[0.38em]'],
  ['butterfly-4', 'right-[0.12em] top-[1.08em] w-[0.38em]'],
]

const meadow = {
  src: asset('assets/art/hero-meadow.webp'),
  srcSet: `${asset('assets/art/hero-meadow-sm.webp')} 1100w, ${asset('assets/art/hero-meadow.webp')} 2200w`,
  sizes: '(max-width: 700px) 1100px, 100vw',
}
const signSrc = (name: string) => asset(`assets/art/sign/${name}.webp`)

const signImages = signArt.map(([name]) => ({ src: signSrc(name) }))
/** What the first screen needs before it is worth showing. */
export const heroImages = [meadow, ...signImages]

const SignArt = () => signArt.map(([name, place]) => <img key={name} src={signSrc(name)} alt="" className={place} />)

/** The hero buttons answer the hand: a light follows the pointer, and a press ripples out from where it landed. */
function follow(e: PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', `${e.clientX - box.left}px`)
  e.currentTarget.style.setProperty('--y', `${e.clientY - box.top}px`)
}
function ripple(e: PointerEvent<HTMLElement>) {
  follow(e)
  if (isStill()) return
  const wave = document.createElement('span')
  wave.className = 'hero-btn__wave'
  wave.setAttribute('aria-hidden', 'true')
  wave.addEventListener('animationend', () => wave.remove())
  e.currentTarget.append(wave)
}
const live = { onPointerMove: follow, onPointerDown: ripple }
// On phones the two map buttons share a row under the booking button.
const mapButton = cx(buttonClass('secondary', 'lg'), 'hero-btn hero-btn--nav max-sm:px-3! max-sm:text-base! max-[23rem]:col-span-2')

export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero__media" alt="" fetchPriority="high" {...meadow} />
      <div className="hero__scrim" aria-hidden />
      <div className="grid w-full max-w-prose grid-cols-[minmax(0,1fr)] justify-items-center gap-6 text-center [@media(max-height:46rem)]:gap-3">
        <div className="sign text-[clamp(min(2rem,10.5vw),min(10.5vw,11vh),5.5rem)]">
          <h1 id="hero-title"><T>{config.shortName}</T></h1>
          <SignArt />
        </div>
        <p className="lead max-w-[46ch] text-ink!"><T delay={0.2}>{`חומרי אומנות ויצירה, חרוזים וחלקי תכשיטנות, צמר, בדים, אביזרי תפירה ומתנות ב${maps.addressComponents.locality}.`}</T></p>
        <div className="grid w-full max-w-sm grid-cols-2 gap-3 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:justify-center">
          <a {...live} href="#booking" className={cx(buttonClass('primary', 'lg'), 'hero-btn hero-btn--go col-span-2')}>תיאום ביקור<ArrowLeft aria-hidden /></a>
          <a {...live} href={links.maps} target="_blank" rel="noreferrer" className={mapButton}><MapPin aria-hidden />הוראות הגעה</a>
          <a {...live} href={links.waze} target="_blank" rel="noreferrer" className={mapButton}><WazeIcon />ניווט ב-Waze</a>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-semibold">
          <a href="#reviews" className="inline-flex min-h-11 items-center gap-2 hover:underline">
            <Star weight="fill" className="size-5 text-tertiary" aria-hidden />
            <span><T delay={0.5}>{`${maps.rating} כוכבים · ${maps.userRatingCount} דירוגים בגוגל`}</T></span>
          </a>
          <a href={links.tel} className="inline-flex min-h-11 items-center gap-2 hover:underline"><Phone className="size-5" aria-hidden /><bdi dir="ltr"><T delay={0.7}>{maps.nationalPhoneNumber}</T></bdi></a>
        </div>
      </div>
    </section>
  )
}
