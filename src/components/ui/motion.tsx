/** Enter and leave animations for things React adds and removes. Simple entrances are CSS classes (interactions.css). */
import { AnimatePresence, motion, useIsPresent, type HTMLMotionProps } from 'motion/react'
import { useStill } from '../../lib/a11y'
import { useState, type ReactNode } from 'react'

const spring = { type: 'spring' as const, duration: 0.4, bounce: 0.15 }

/**
 * Opens and closes a panel or message by height. `gap` is the parent's grid gap in pixels,
 * taken back while closed so the neighbours do not jump when the panel is removed.
 */
export function Expand({ children, gap }: { children: ReactNode; gap?: number }) {
  return <AnimatePresence initial={false}>{children ? <Panel key="panel" gap={gap}>{children}</Panel> : null}</AnimatePresence>
}

function Panel({ children, gap = 0 }: { children: ReactNode; gap?: number }) {
  const still = useStill()
  const present = useIsPresent()
  const [settled, setSettled] = useState(false)
  const closed = { height: 0, opacity: 0, marginBottom: -gap }
  return (
    // Clipped only while moving, so shadows and focus rings are whole once it is open.
    <motion.div className={settled && present ? undefined : 'overflow-hidden'} initial={closed} exit={closed}
      animate={{ height: 'auto', opacity: 1, marginBottom: 0 }} onAnimationComplete={() => setSettled(true)}
      transition={still ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  )
}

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

/** A `Presence` entry that is not a list item. */
export function Block(props: HTMLMotionProps<'div'>) {
  return <motion.div {...item(useStill())} {...props} />
}
