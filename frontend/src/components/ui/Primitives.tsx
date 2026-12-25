import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'framer-motion'
import type { ReactNode } from 'react'
import { useLang } from '../../i18n/LanguageProvider'
import { cn } from '../../utils/format'

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-6xl px-5 sm:px-8', className)}>{children}</div>
}

export function Section({
  id, tone = 'cream', className, children,
}: { id?: string; tone?: 'cream' | 'paper' | 'ink'; className?: string; children: ReactNode }) {
  const tones = { cream: 'bg-cream-100 text-ink-900', paper: 'bg-cream-50 text-ink-900', ink: 'bg-ink-950 text-cream-50' }
  return (
    <section id={id} className={cn('py-16 sm:py-24', tones[tone], className)}>
      <Container>{children}</Container>
    </section>
  )
}

export function SectionHeading({
  title, children, light, className,
}: { title: string; children?: ReactNode; light?: boolean; className?: string }) {
  return (
    <div className={cn('mb-10 max-w-2xl', className)}>
      <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      {children && <p className={cn('mt-3 text-base leading-relaxed sm:text-lg', light ? 'text-cream-200/80' : 'text-mist-600')}>{children}</p>}
    </div>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-xl2 border border-ink-900/10 bg-cream-50 p-6 shadow-soft', className)}>{children}</div>
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'amber' | 'sage' | 'warn'; children: ReactNode }) {
  const tones = {
    neutral: 'bg-ink-900/10 text-ink-700',
    amber: 'bg-amber-400/25 text-ink-900',
    sage: 'bg-sage-100 text-sage-600',
    warn: 'bg-amber-500/20 text-amber-600',
  }
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone])}>{children}</span>
}

const noticeStyles = {
  info: { box: 'border-ink-900/15 bg-ink-900/5 text-ink-800', Icon: Info },
  warn: { box: 'border-amber-500/40 bg-amber-400/15 text-ink-900', Icon: AlertTriangle },
  error: { box: 'border-red-700/30 bg-red-50 text-red-900', Icon: XCircle },
  success: { box: 'border-sage-500/40 bg-sage-100 text-sage-600', Icon: CheckCircle2 },
} as const

export function Notice({
  kind = 'info', title, children, action,
}: { kind?: keyof typeof noticeStyles; title?: string; children?: ReactNode; action?: ReactNode }) {
  const { box, Icon } = noticeStyles[kind]
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-xl border p-4 text-sm', box)}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn('leading-relaxed', title && 'mt-1')}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-lg bg-ink-900/10', className)} />
}

type From = 'up' | 'start' | 'end' | 'scale'

/** Enters when first scrolled into view. `start`/`end` follow the reading direction. Plain when the user prefers reduced motion. */
export function Reveal({
  children, delay = 0, className, from = 'up',
}: { children: ReactNode; delay?: number; className?: string; from?: From }) {
  const reduce = useReducedMotion()
  const { dir } = useLang()
  if (reduce) return <div className={className}>{children}</div>
  const sign = dir === 'rtl' ? -1 : 1
  const initial = {
    up: { opacity: 0, y: 18 },
    start: { opacity: 0, x: -28 * sign },
    end: { opacity: 0, x: 28 * sign },
    scale: { opacity: 0, scale: 0.94 },
  }[from]
  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

const groupVariants: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }
const itemVariants: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }

/** Children (use StaggerItem) fade up one after another the first time the group scrolls into view. */
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={groupVariants} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} variants={itemVariants}>{children}</motion.div>
}
