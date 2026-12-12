import { motion } from 'motion/react'
import { isStill, useStill } from '../../lib/a11y'
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react'
import { useId } from 'react'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

const buttonBase = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 font-semibold tracking-[0.02em] hover:-translate-y-0.5 active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50'
const variants = {
  primary: 'border-transparent bg-brand px-6 text-brand-ink shadow-sm hover:bg-brand-hover hover:shadow-md',
  secondary: 'border-secondary bg-surface px-6 text-secondary hover:border-secondary-fill hover:bg-secondary-fill hover:text-white',
  ghost: 'border-transparent px-3.5 text-ink hover:text-brand',
}
type Variant = keyof typeof variants
export const buttonClass = (variant: Variant = 'primary', size: 'md' | 'lg' = 'md') =>
  cx(buttonBase, variants[variant], size === 'lg' ? 'min-h-13 px-8 text-lg' : 'text-[0.9375rem]')

export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={cx(buttonClass(variant), className)} {...props} />
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-lg border-2 border-line bg-surface p-4 shadow-md sm:p-8', className)}>{children}</div>
}

const tones = { neutral: 'bg-sunken text-ink', ok: 'bg-ok-bg text-ok', warn: 'bg-warn-bg text-warn', bad: 'bg-bad-bg text-bad', brand: 'bg-peach text-ink' }
export type Tone = keyof typeof tones
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-sm font-semibold', tones[tone])}>{children}</span>
}

const control = 'min-h-12 w-full min-w-0 rounded-lg border-2 border-control bg-surface px-4 text-ink transition-colors placeholder:text-muted focus:border-brand aria-[describedby]:border-bad aria-[describedby]:bg-bad-bg'

export function Field({ label, error, children }: { label: string; error?: string; children: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="grid min-w-0 content-start gap-1">
      <label htmlFor={id} className="text-sm font-semibold tracking-[0.02em]">{label}</label>
      {children(id, error ? `${id}-err` : undefined)}
      {error && <p id={`${id}-err`} className="enter text-sm text-bad">{error}</p>}
    </div>
  )
}
// A field is described only by its error, so a description means it is invalid.
const invalid = (describedBy?: string) => (describedBy ? true : undefined)
export const Input = ({ className, ...p }: ComponentProps<'input'>) => <input aria-invalid={invalid(p['aria-describedby'])} className={cx(control, className)} {...p} />
export const Select = ({ className, ...p }: ComponentProps<'select'>) => <select aria-invalid={invalid(p['aria-describedby'])} className={cx(control, className)} {...p} />
export const Textarea = ({ className, ...p }: ComponentProps<'textarea'>) => <textarea aria-invalid={invalid(p['aria-describedby'])} className={cx(control, 'py-3', className)} {...p} />

/** After a refused submit: brings the first field that shows an error to the middle of the screen and focuses it. */
export function showFirstInvalid(form: EventTarget & Element) {
  // A tick later, so React has put the error messages on the page.
  setTimeout(() => {
    const control = form.querySelector<HTMLElement>('[aria-describedby$="-err"]')
    if (!control) return
    const still = isStill()
    control.focus({ preventScroll: true })
    control.scrollIntoView({ block: 'center', behavior: still ? 'instant' : 'smooth' })
  })
}

/** Text tabs with a coral underline that slides to the active choice. */
export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; icon?: ReactNode; short?: string }[]; value: T; onChange: (v: T) => void }) {
  // Options with icons become an even row of icon-over-word buttons on phones.
  const iconic = options.some((o) => o.icon)
  const underline = useId()
  const still = useStill()
  return (
    <div role="group" aria-label={label} className={cx('border-b-2 border-line sm:gap-x-6', iconic ? 'grid auto-cols-fr grid-flow-col gap-x-1 sm:flex sm:flex-wrap' : 'flex flex-wrap gap-x-3')}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} aria-label={o.short ? o.label : undefined} onClick={() => onChange(o.value)}
          className={cx(iconic && 'flex min-h-14 flex-col items-center justify-center gap-0.5 sm:min-h-11 sm:flex-row sm:gap-2', 'relative -mb-0.5 min-h-11 min-w-8 whitespace-nowrap border-b-2 border-transparent px-0.5 text-sm font-semibold sm:px-1 sm:text-[0.9375rem]', o.value === value ? 'text-brand' : 'text-muted hover:text-ink')}>
          {o.icon}
          {o.short ? <><span className="text-xs sm:hidden">{o.short}</span><span className="hidden sm:inline">{o.label}</span></> : o.label}
          {o.value === value && <motion.span layoutId={underline} transition={still ? { duration: 0 } : { type: 'spring', duration: 0.4, bounce: 0.2 }} className="absolute inset-x-0 -bottom-0.5 h-1 rounded-full bg-brand" aria-hidden />}
        </button>
      ))}
    </div>
  )
}

/** The pinwheel-bloom mark from the design pack. */
export function Bloom({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 385.48 385.48" fill="currentColor" className={className} aria-hidden="true">
      <path d="M385.39,180.12c-.97-14.46-9.01-28.2-20.52-36.85-27.39-20.57-60.54-6.23-87.55,6.08-20.86,9.5-41.71,19.01-62.55,28.55-5.79,2.65-11.58,5.31-17.37,7.98-1.71.79-3.77,0-4.45-1.75v-.03c1.72-56.59,19.7-94.24,28.55-113.64,2.64-5.79,4.15-12.08,4.63-18.42C228.09,26.11,207.97-1.78,180.12.09c-14.46.97-28.2,9.01-36.85,20.52-20.57,27.39-6.23,60.54,6.08,87.55,9.5,20.86,19.01,41.71,28.55,62.55,2.65,5.79,5.31,11.58,7.98,17.37.79,1.71,0,3.77-1.75,4.45h-.03c-56.59-1.72-94.24-19.7-113.64-28.55-5.79-2.64-12.08-4.14-18.42-4.63C26.11,157.39-1.78,177.51.09,205.36c.97,14.46,9.01,28.2,20.52,36.85,27.39,20.57,60.54,6.23,87.55-6.08,20.86-9.5,41.71-19.01,62.55-28.55,5.79-2.65,11.58-5.31,17.37-7.98,1.71-.79,3.77,0,4.45,1.75v.03c-1.72,56.59-19.7,94.24-28.55,113.64-2.64,5.79-4.15,12.08-4.63,18.42-1.97,25.93,18.15,53.82,46.01,51.95,14.46-.97,28.2-9.01,36.85-20.52,20.57-27.39,6.23-60.54-6.08-87.55-9.5-20.86-19.01-41.71-28.55-62.55-2.65-5.79-5.31-11.58-7.98-17.37-.79-1.71,0-3.77,1.75-4.45h.03c56.59,1.72,94.24,19.7,113.64,28.55,5.79,2.64,12.08,4.14,18.42,4.63,25.93,1.97,53.82-18.15,51.95-46.01Z" />
    </svg>
  )
}

export function Brand({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-3 text-ink">
      <Bloom className="size-7 shrink-0 text-brand sm:size-8" />
      <span className="font-display text-xl tracking-[0.02em] sm:text-2xl">{name}</span>
    </span>
  )
}

export function BloomDivider() {
  return (
    <div role="presentation" className="page flex max-w-wide! items-center gap-4 text-tertiary before:h-0.5 before:flex-1 before:rounded-full before:bg-line-strong after:h-0.5 after:flex-1 after:rounded-full after:bg-line-strong">
      <Bloom className="size-7" />
    </div>
  )
}
