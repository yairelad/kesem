import { useStill } from '../../lib/a11y'
import { TextEffect } from './text-effect'

/** Public-site copy that fades in word by word when it first scrolls into view. Plain text for reduced motion. */
export default function T({ children, delay = 0 }: { children: string; delay?: number }) {
  if (useStill()) return children
  return <TextEffect as="span" preset="fade-in-blur" speedReveal={1.5} delay={delay}>{children}</TextEffect>
}
