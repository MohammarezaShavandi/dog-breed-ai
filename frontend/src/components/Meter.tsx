import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '../utils/format'

/** Segmented meter (energy, grooming). Segments fill in one after another when scrolled into view. */
export function Meter({ label, level, max, valueLabel, className }: { label: string; level: number; max: number; valueLabel: string; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <div className={className} role="img" aria-label={`${label}: ${valueLabel}`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-mist-600">{label}</span>
        <span className="font-medium text-ink-900">{valueLabel}</span>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: max }, (_, i) => (
          <motion.span
            key={i}
            className={cn('h-2 flex-1 origin-left rounded-full rtl:origin-right', i < level ? 'bg-amber-500' : 'bg-ink-900/10')}
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.1, ease: 'easeOut' }}
          />
        ))}
      </div>
    </div>
  )
}
