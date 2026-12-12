import { useEffect, useId, useRef, useState, type IframeHTMLAttributes, type ImgHTMLAttributes } from 'react'
import { cx } from '../ui'
import './pencil.css'
import pencil from './pencil.svg?raw'

/** The pencil animation. With a label it is announced to screen readers; without one it is decoration. */
export default function Loader({ label, className }: { label?: string; className?: string }) {
  const clip = `pencil-eraser-${useId().replace(/[^\w-]/g, '')}`
  const svg = pencil.replace('id="pencil-eraser"', `id="${clip}"`).replace('url(#pencil-eraser)', `url(#${clip})`)
  return (
    <div className={cx('loader', className)} {...(label ? { role: 'status', 'aria-label': label } : { 'aria-hidden': true })}>
      <div aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  )
}

/** An image in a sized frame, with the pencil until it has loaded. `className` sizes the frame. */
export function LoadingImage({ className, imgClassName, src, ...img }: ImgHTMLAttributes<HTMLImageElement> & { src: string; imgClassName?: string }) {
  const ref = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState<string | null>(null)
  const done = loaded === src
  // A cached image can be complete before React hears its load event.
  useEffect(() => { if (ref.current?.complete) setLoaded(src) }, [src])
  return (
    <span className={cx('media', className)}>
      {!done && <Loader />}
      <img {...img} ref={ref} src={src} onLoad={() => setLoaded(src)} onError={() => setLoaded(src)}
        className={cx('absolute inset-0 size-full transition-opacity duration-300', done ? 'opacity-100' : 'opacity-0', imgClassName ?? 'object-cover')} />
    </span>
  )
}

/** An embedded frame (the map), with the pencil until it has loaded. */
export function LoadingFrame({ className, title, ...frame }: IframeHTMLAttributes<HTMLIFrameElement> & { title: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className={cx('media', className)}>
      {!done && <Loader label={`טוען: ${title}`} />}
      <iframe {...frame} title={title} onLoad={() => setDone(true)} className={cx('absolute inset-0 size-full [color-scheme:light]', !done && 'opacity-0')} />
    </div>
  )
}
