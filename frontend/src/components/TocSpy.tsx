import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { cn } from '../utils/format'

export interface TocItem { id: string; label: string }

/** Sticky table of contents that highlights the section currently in view. */
export function TocSpy({ items, title, ariaLabel }: { items: TocItem[]; title: string; ariaLabel: string }) {
  const [active, setActive] = useState(items[0]?.id ?? '')
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => e !== null)
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (visible[0]) setActive(visible[0].target.id)
    }, { rootMargin: '-15% 0px -70% 0px' })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [items])
  return (
    <nav aria-label={ariaLabel} className="sticky top-14 z-30 -mx-4 min-w-0 bg-cream-100/95 px-4 pt-2 backdrop-blur lg:top-24 lg:mx-0 lg:bg-transparent lg:px-0 lg:pt-0">
      <p className="mb-3 hidden text-sm font-semibold text-mist-600 lg:block">{title}</p>
      <ol className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:border-s lg:border-ink-900/10 lg:pb-0">
        {items.map((it, i) => (
          <li key={it.id} className="shrink-0">
            <a
              href={`#${it.id}`}
              aria-current={active === it.id ? 'true' : undefined}
              className={cn('relative block whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors lg:rounded-none lg:px-4 lg:py-1.5', active === it.id ? 'font-medium text-ink-900' : 'text-mist-600 hover:text-ink-900')}
            >
              {active === it.id && <motion.span layoutId="toc-mark" className="absolute inset-0 -z-0 rounded-full bg-amber-400/25 lg:inset-y-0 lg:-start-px lg:end-auto lg:w-0.5 lg:rounded-none lg:bg-amber-500" />}
              <span className="relative">{i + 1}. {it.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
