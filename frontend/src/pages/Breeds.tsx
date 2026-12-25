import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { BreedCard } from '../components/BreedCard'
import { Button } from '../components/ui/Button'
import { Container, Notice } from '../components/ui/Primitives'
import { SIZES, breeds, type BreedSize } from '../data/breeds'
import { useBreeds } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLang } from '../i18n/LanguageProvider'
import { pageMeta } from '../seo/meta'
import { cn, integer } from '../utils/format'

const PAGE = 24

export default function Breeds() {
  const { lang, t } = useLang()
  usePageMeta(pageMeta('/breeds', lang))
  const { data: api } = useBreeds()
  const [query, setQuery] = useState('')
  const [size, setSize] = useState<BreedSize | 'All'>('All')
  const [visible, setVisible] = useState(PAGE)
  useEffect(() => setVisible(PAGE), [query, size])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return breeds.filter((b) =>
      (size === 'All' || b.size === size) &&
      (!q || [b.name, b.fa.name, b.en.origin, b.fa.origin, ...b.en.temperament, ...b.fa.temperament].some((x) => x.toLowerCase().includes(q))))
  }, [query, size])

  return (
    <Container className="py-12 sm:py-16">
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t('breeds.title')}</h1>
      <p className="mt-3 max-w-2xl text-lg text-mist-600">{t('breeds.sub')}</p>
      {api && api.num_classes !== breeds.length && (
        <div className="mt-6"><Notice kind="warn" title={t('breeds.mismatch.title')}>{t('breeds.mismatch.body', { api: api.num_classes, local: breeds.length })}</Notice></div>
      )}

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-500" aria-hidden />
          <input
            type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={t('breeds.search.ph')} aria-label={t('breeds.search.aria')}
            className="h-12 w-full rounded-full border border-ink-900/15 bg-cream-50 pe-4 ps-11 text-ink-900 placeholder:text-mist-500 transition-shadow focus:shadow-soft"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('breeds.filter.aria')}>
          {(['All', ...SIZES] as const).map((s) => (
            <button
              key={s} aria-pressed={size === s} onClick={() => setSize(s)}
              className={cn('relative rounded-full border px-4 py-2 text-sm font-medium transition-colors', size === s ? 'border-ink-900 text-cream-50' : 'border-ink-900/20 text-ink-700 hover:bg-ink-900/5')}
            >
              {size === s && <motion.span layoutId="size-pill" className="absolute inset-0 rounded-full bg-ink-900" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative">{t(`size.${s}`)}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-mist-600" aria-live="polite">{t('breeds.count', { shown: integer(shown.length), total: integer(breeds.length) })}</p>
      {shown.length === 0 ? (
        <p className="mt-6 text-mist-600">{t('breeds.none')}</p>
      ) : (
        <ul key={`${size}-${query}`} className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.slice(0, visible).map((b, i) => (
            <li key={b.slug} className="animate-fade-up" style={{ animationDelay: `${Math.min(i % PAGE, 9) * 40}ms` }}>
              <BreedCard breed={b} eager={i < 3} />
            </li>
          ))}
        </ul>
      )}
      {shown.length > visible && (
        <div className="mt-8 flex justify-center"><Button variant="outline" onClick={() => setVisible((v) => v + PAGE)}>{t('breeds.more', { n: integer(shown.length - visible) })}</Button></div>
      )}
      <p className="mt-10 text-xs text-mist-500">{t('breeds.note')}</p>
    </Container>
  )
}
