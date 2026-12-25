import { motion, useReducedMotion } from 'framer-motion'
import { PawPrint } from 'lucide-react'
import { useState } from 'react'
import { useT } from '../i18n/LanguageProvider'
import { cn } from '../utils/format'

/** Photo with a scanning-reticle overlay. If the image file is missing it shows a neutral placeholder. */
export function PhotoFrame({
  src, alt, className, reticle = false, eager = false,
}: { src: string; alt: string; className?: string; reticle?: boolean; eager?: boolean }) {
  const t = useT()
  const [failed, setFailed] = useState(false)
  const reduce = useReducedMotion()
  return (
    <div className={cn('relative overflow-hidden rounded-xl2 bg-ink-800', className)}>
      {failed ? (
        <div className="flex h-full min-h-[240px] w-full flex-col items-center justify-center gap-3 p-6 text-center text-cream-200/70">
          <PawPrint className="h-10 w-10 text-amber-500" aria-hidden />
          <p className="text-sm" dir="auto">{import.meta.env.DEV ? `public${src}` : t('photo.soon')}</p>
        </div>
      ) : (
        <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      )}
      {reticle && !failed && (
        <>
          <Corner className="start-4 top-4" />
          <Corner className="end-4 top-4 rotate-90 rtl:-rotate-90" />
          <Corner className="bottom-4 end-4 rotate-180" />
          <Corner className="bottom-4 start-4 -rotate-90 rtl:rotate-90" />
          {!reduce && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-x-6 h-px bg-amber-400/80 shadow-[0_0_12px_2px_rgba(237,174,73,.55)]"
              initial={{ top: '12%' }}
              animate={{ top: ['12%', '86%', '12%'] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </>
      )}
    </div>
  )
}

function Corner({ className }: { className: string }) {
  return (
    <svg className={cn('pointer-events-none absolute h-8 w-8 text-amber-400', className)} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
      <path d="M2 30V10a8 8 0 0 1 8-8h20" />
    </svg>
  )
}
