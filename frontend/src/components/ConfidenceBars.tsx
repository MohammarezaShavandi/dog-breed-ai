import { motion, useReducedMotion } from 'framer-motion'
import { labelFor } from '../data/breeds'
import { useLang } from '../i18n/LanguageProvider'
import type { BreedPrediction } from '../types/api'
import { cn, percent } from '../utils/format'

/** Horizontal bars of the model's top predictions. Widths are the real probabilities. */
export function ConfidenceBars({ items }: { items: BreedPrediction[] }) {
  const reduce = useReducedMotion()
  const { lang, t } = useLang()
  return (
    <ol className="space-y-3" aria-label={t('bars.aria')}>
      {items.map((p, i) => (
        <li key={p.class_id}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className={cn('truncate', i === 0 ? 'font-semibold text-ink-900' : 'text-ink-700')}>{labelFor(p.breed, lang)}</span>
            <span className="tabular-nums text-mist-600">{percent(p.confidence)}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-ink-900/10" role="presentation">
            <motion.div
              className={cn('h-full origin-left rounded-full rtl:origin-right', i === 0 ? 'bg-amber-500' : 'bg-ink-600/60')}
              style={{ width: `${Math.max(p.confidence * 100, 0.8)}%` }}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.8, delay: 0.25 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}
