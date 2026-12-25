import { animate, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

/** Counts from 0 to a real value the first time it scrolls into view. */
export function CountUp({ value, format, duration = 1.3 }: { value: number; format: (n: number) => string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? value : 0)

  useEffect(() => {
    if (!inView) return
    if (reduce) {
      setShown(value)
      return
    }
    const controls = animate(0, value, { duration, ease: 'easeOut', onUpdate: (v: number) => setShown(v) })
    return () => controls.stop()
  }, [inView, value, reduce, duration])

  return <span ref={ref}>{format(shown)}</span>
}
