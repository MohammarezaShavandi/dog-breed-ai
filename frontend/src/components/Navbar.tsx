import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useT } from '../i18n/LanguageProvider'
import { cn } from '../utils/format'
import { LanguageToggle } from './LanguageToggle'
import { LocalNavLink } from './LocalLink'
import { Logo } from './Logo'
import { ButtonLink } from './ui/Button'

const links = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/detect', key: 'nav.detect' },
  { to: '/breeds', key: 'nav.breeds' },
  { to: '/model', key: 'nav.model' },
  { to: '/about', key: 'nav.project' },
  { to: '/me', key: 'nav.me' },
] as const

const mobileClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-xl px-3 py-2.5 text-base font-medium transition-colors', isActive ? 'bg-cream-50/10 text-amber-400' : 'text-cream-100/80 hover:text-cream-50')

export function Navbar() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header className={cn('sticky top-0 z-40 border-b backdrop-blur transition-all duration-300', scrolled ? 'border-cream-50/10 bg-ink-950/90 shadow-lift' : 'border-transparent bg-ink-950/70')}>
      <div className={cn('mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 transition-all duration-300 sm:px-8', scrolled ? 'h-14' : 'h-16')}>
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label={t('nav.main')}>
          {links.map((l) => (
            <LocalNavLink key={l.to} to={l.to} end={'end' in l} className="relative rounded-full px-3.5 py-2 text-sm font-medium text-cream-100/80 transition-colors hover:text-cream-50">
              {({ isActive }: { isActive: boolean }) => (
                <>
                  {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-cream-50/10" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                  <span className={cn('relative', isActive && 'text-amber-400')}>{t(l.key)}</span>
                </>
              )}
            </LocalNavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <LanguageToggle />
          <ButtonLink to="/detect" size="md">{t('nav.cta')}</ButtonLink>
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageToggle />
          <button
            className="rounded-lg p-2 text-cream-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"
            aria-label={open ? t('nav.close') : t('nav.open')}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-cream-50/10 lg:hidden"
            aria-label={t('nav.mobile')}
          >
            <div className="flex flex-col gap-1 px-5 py-4">
              {links.map((l) => (
                <LocalNavLink key={l.to} to={l.to} end={'end' in l} className={mobileClass} onClick={() => setOpen(false)}>{t(l.key)}</LocalNavLink>
              ))}
              <div className="mt-2 grid" onClick={() => setOpen(false)}><ButtonLink to="/detect" className="mt-2">{t('nav.cta')}</ButtonLink></div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
