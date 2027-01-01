import { Check } from 'lucide-react'
import { cn } from '../utils/format'

/** Three-step progress indicator (upload, analyse, result). `current` is 1 to 3; steps before it show a check mark. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mx-auto flex w-full max-w-lg items-center justify-center gap-2 sm:gap-3" aria-label={steps.join(', ')}>
      {steps.map((label, i) => {
        const n = i + 1
        const done = n < current
        const on = n === current
        return (
          <li key={label} className="flex flex-1 last:flex-none items-center gap-2 sm:gap-3" aria-current={on ? 'step' : undefined}>
            <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors duration-300', done ? 'bg-sage-500 text-cream-50' : on ? 'bg-amber-500 text-ink-950' : 'bg-ink-900/10 text-mist-500')}>
              {done ? <Check className="h-4 w-4" aria-hidden /> : n}
            </span>
            <span className={cn('hidden text-sm sm:inline', on ? 'font-medium text-ink-900' : 'text-mist-500')}>{label}</span>
            {n < steps.length && <span className={cn('h-0.5 flex-1 rounded-full transition-colors duration-500', done ? 'bg-sage-500' : 'bg-ink-900/10')} aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}
