import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils/format'
import { LocalLink } from '../LocalLink'

type Variant = 'primary' | 'dark' | 'outline' | 'outlineLight' | 'ghost'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-150 active:scale-[0.98] ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ' +
  'disabled:cursor-not-allowed disabled:opacity-50'
const variants: Record<Variant, string> = {
  primary: 'bg-amber-500 text-ink-950 hover:bg-amber-400 hover:shadow-[0_8px_24px_-8px_rgba(227,154,45,.7)]',
  dark: 'bg-ink-900 text-cream-50 hover:bg-ink-700',
  outline: 'border border-ink-900/20 text-ink-900 hover:bg-ink-900/5',
  outlineLight: 'border border-cream-50/30 text-cream-50 hover:bg-cream-50/10',
  ghost: 'text-ink-700 hover:bg-ink-900/5',
}
const sizes = { md: 'h-11 px-5 text-sm', lg: 'h-12 px-6 text-base' }

interface Common {
  variant?: Variant
  size?: keyof typeof sizes
  className?: string
  children: ReactNode
}

export function Button({
  variant = 'primary', size = 'md', className, children, ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </button>
  )
}

export function ButtonLink({
  to, variant = 'primary', size = 'md', className, children,
}: Common & { to: string }) {
  return (
    <LocalLink to={to} className={cn(base, variants[variant], sizes[size], className)}>
      {children}
    </LocalLink>
  )
}
