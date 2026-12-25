import { motion, useReducedMotion } from 'framer-motion'

export interface FlowStep { id: string; label: string; detail: string }

/** Input-to-prediction flow. Nodes and the connecting line appear in sequence when scrolled into view. */
export function ArchitectureFlow({ steps }: { steps: FlowStep[] }) {
  const reduce = useReducedMotion()
  return (
    <ol className="relative space-y-3 ps-9">
      <motion.span
        aria-hidden
        className="absolute bottom-6 start-[11px] top-6 w-px origin-top bg-gradient-to-b from-amber-500 to-ink-900/20"
        initial={reduce ? false : { scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
      />
      {steps.map((s, i) => (
        <motion.li
          key={s.id}
          className="relative rounded-xl border border-ink-900/10 bg-cream-50 p-4 shadow-soft"
          initial={reduce ? false : { opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45, delay: i * 0.08, ease: 'easeOut' }}
        >
          <span className="absolute -start-9 top-4 grid h-6 w-6 place-items-center rounded-full bg-ink-900 text-xs font-semibold text-amber-400" aria-hidden>{i + 1}</span>
          <p className="font-display font-semibold text-ink-900">{s.label}</p>
          <p className="mt-0.5 text-sm text-mist-600">{s.detail}</p>
        </motion.li>
      ))}
    </ol>
  )
}
