import type { ReactNode } from 'react'
import { cn, np } from '../utils/format'
import { CountUp } from './CountUp'

export function StatTile({
  label, value, hint, dark = false, count,
}: { label: string; value: string; hint?: string; dark?: boolean; count?: { value: number; format: (n: number) => string } }) {
  const missing = value === np()
  const body: ReactNode = count && !missing ? <CountUp value={count.value} format={count.format} /> : value
  return (
    <div className={cn('rounded-xl2 border p-5 transition-transform duration-300 hover:-translate-y-1', dark ? 'border-cream-50/10 bg-cream-50/5' : 'border-ink-900/10 bg-cream-50 shadow-soft')}>
      <p className={cn('text-sm', dark ? 'text-cream-200/70' : 'text-mist-600')}>{label}</p>
      <p className={cn('mt-2 font-display font-semibold tracking-tight', missing ? 'text-base' : 'text-3xl', missing ? 'text-mist-500' : dark ? 'text-cream-50' : 'text-ink-900')}>{body}</p>
      {hint && <p className={cn('mt-1 text-xs', dark ? 'text-cream-200/60' : 'text-mist-500')}>{hint}</p>}
    </div>
  )
}
