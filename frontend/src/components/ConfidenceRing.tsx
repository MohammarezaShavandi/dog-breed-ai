import { motion, useReducedMotion } from 'framer-motion'
import { useT } from '../i18n/LanguageProvider'
import { percent } from '../utils/format'
import { CountUp } from './CountUp'

const R = 46
const C = 2 * Math.PI * R

/** Circular gauge of the model's top-1 probability (0 to 1). */
export function ConfidenceRing({ value }: { value: number }) {
  const reduce = useReducedMotion()
  const t = useT()
  return (
    <div className="relative h-32 w-32 shrink-0" role="img" aria-label={t('ring.aria', { p: percent(value) })}>
      <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
        <circle cx="55" cy="55" r={R} fill="none" stroke="#0B1322" strokeOpacity="0.1" strokeWidth="9" />
        <motion.circle
          cx="55" cy="55" r={R} fill="none" stroke="#E39A2D" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={C}
          initial={{ strokeDashoffset: reduce ? C * (1 - value) : C }}
          animate={{ strokeDashoffset: C * (1 - value) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center leading-none">
          <p className="font-display text-2xl font-semibold text-ink-900"><CountUp value={value} format={(n) => percent(n, 0)} duration={1.1} /></p>
          <p className="mt-1 text-[11px] text-mist-500">{t('ring.label')}</p>
        </div>
      </div>
    </div>
  )
}
