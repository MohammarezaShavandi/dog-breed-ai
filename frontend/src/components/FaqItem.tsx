import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { cn } from '../utils/format'

export function FaqItem({ q, children }: { q: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className={cn('rounded-xl2 border border-ink-900/10 bg-cream-100 transition-shadow', open && 'shadow-soft')}>
      <button
        className="flex w-full items-center justify-between gap-4 rounded-xl2 p-5 text-start font-display text-lg font-semibold"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {q}
        <ChevronDown className={cn('h-5 w-5 shrink-0 transition-transform duration-300', open && 'rotate-180')} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            role="region"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-5 leading-relaxed text-mist-600">{children}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
