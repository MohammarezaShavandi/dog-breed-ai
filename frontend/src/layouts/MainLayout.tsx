import { Fx } from '../components/Fx'
import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { Footer } from '../components/Footer'
import { LangPrefs } from '../components/LangPrefs'
import { Navbar } from '../components/Navbar'
import { ScrollProgress } from '../components/ScrollProgress'
import { Skeleton } from '../components/ui/Primitives'
import { useT } from '../i18n/LanguageProvider'

function PageFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-5 py-16 sm:px-8" aria-busy="true">
      <Skeleton className="h-10 w-1/2" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

export function MainLayout() {
  const t = useT()
  const { pathname } = useLocation()
  const outlet = useOutlet()
  useEffect(() => { window.scrollTo({ top: 0 }) }, [pathname])
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-amber-500 focus:px-4 focus:py-2 focus:text-ink-950">
        {t('nav.skip')}
      </a>
      <ScrollProgress />
      <LangPrefs />
      <Navbar />
      <main id="main" className="flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.26, ease: 'easeOut' }}>
            <Suspense fallback={<PageFallback />}>{outlet}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      <Fx />
      <Footer />
    </div>
  )
}
