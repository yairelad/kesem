/** Enter and leave animations for things React adds and removes. Simple entrances are CSS classes (interactions.css). */
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react'
import { useStill } from '../../lib/a11y'
import type { ReactNode } from 'react'

const spring = { type: 'spring' as const, duration: 0.4, bounce: 0.15 }

/** Wraps a list of `Item`s: new ones rise in, removed ones slide out and the rest close ranks. The list needs `relative`. */
export const Presence = ({ children }: { children: ReactNode }) => <AnimatePresence initial={false} mode="popLayout">{children}</AnimatePresence>

const item = (still: boolean | null) => ({
  layout: still ? false : ('position' as const),
  initial: { opacity: 0, scale: 0.94 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
  transition: still ? { duration: 0 } : spring,
})

/** One list entry inside `Presence`. popLayout needs the ref, which React 19 passes along with the props. */
export function Item(props: HTMLMotionProps<'li'>) {
  return <motion.li {...item(useStill())} {...props} />
}
