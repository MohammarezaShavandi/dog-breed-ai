import { BreedCare } from '../components/BreedCare'
import { ArrowLeft, ArrowRight, Home, MapPin, Ruler, Smile } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { BreedCard } from '../components/BreedCard'
import { BreedImage } from '../components/BreedImage'
import { JsonLd } from '../components/JsonLd'
import { LocalLink } from '../components/LocalLink'
import { Meter } from '../components/Meter'
import { ButtonLink } from '../components/ui/Button'
import { Badge, Card, Container, Notice, Reveal, Stagger, StaggerItem } from '../components/ui/Primitives'
import { ENERGY_LEVEL, GROOMING_LEVEL, breedBySlug, breedName, breedPath, breedText, breeds, relatedBreeds } from '../data/breeds'
import { usePageMeta } from '../hooks/usePageMeta'
import { localize } from '../i18n'
import { useLang } from '../i18n/LanguageProvider'
import { SITE_URL, breedMeta, pageMeta } from '../seo/meta'

export default function BreedDetail() {
  const { lang, t } = useLang()
  const { slug } = useParams<{ slug: string }>()
  const breed = slug ? breedBySlug.get(slug) : undefined
  usePageMeta(breed ? breedMeta(breed, lang) : pageMeta('/breeds', lang))

  if (!breed) {
    return (
      <Container className="py-24 text-center">
        <h1 className="font-display text-3xl font-semibold">{t('breed.notfound.title')}</h1>
        <p className="mt-2 text-mist-600">{t('breed.notfound.body')}</p>
        <ButtonLink to="/breeds" className="mt-6">{t('breed.notfound.btn')}</ButtonLink>
      </Container>
    )
  }

  const name = breedName(breed, lang)
  const text = breedText(breed, lang)
  const sep = lang === 'fa' ? '، ' : ', '
  const i = breeds.findIndex((b) => b.slug === breed.slug)
  const prev = breeds[(i - 1 + breeds.length) % breeds.length]
  const next = breeds[(i + 1) % breeds.length]
  const related = relatedBreeds(breed, 3)
  const abs = (p: string) => (SITE_URL ? `${SITE_URL}${localize(lang, p)}` : localize(lang, p))
  const living = `${t(`living.${breed.living}`)}${breed.weather !== '-' ? `${sep}${t(`weather.${breed.weather}`).toLowerCase()}` : ''}`
  const facts = [
    { Icon: MapPin, label: t('breed.fact.origin'), value: text.origin },
    { Icon: Ruler, label: t('breed.fact.size'), value: t(`size.${breed.size}`) },
    { Icon: Smile, label: t('breed.fact.temperament'), value: text.temperament.join(sep) },
    { Icon: Home, label: t('breed.fact.living'), value: living },
  ]

  return (
    <Container className="py-10 sm:py-14">
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('nav.home'), item: abs('/') },
          { '@type': 'ListItem', position: 2, name: t('nav.breeds'), item: abs('/breeds') },
          { '@type': 'ListItem', position: 3, name, item: abs(breedPath(breed)) },
        ],
      }} />
      <nav aria-label={t('breed.crumb')} className="mb-6 text-sm text-mist-600">
        <LocalLink to="/breeds" className="inline-flex items-center gap-1.5 hover:text-ink-900"><ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden /> {t('breed.all')}</LocalLink>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        <Reveal from="scale" className="lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-xl2 shadow-lift"><BreedImage breed={breed} eager className="aspect-[4/3] transition-transform duration-700 hover:scale-105" /></div>
          <p className="mt-2 text-xs text-mist-500">{t('breed.ref', { name })}</p>
        </Reveal>
        <div>
          <Reveal>
            <Badge tone={breed.wild ? 'warn' : 'amber'}>{breed.wild ? t('breed.wildBadge') : t('breed.badge', { size: t(`size.${breed.size}`).toLowerCase() })}</Badge>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{name}</h1>
            <p className="mt-4 text-lg leading-relaxed text-ink-700">{text.description}</p>
            <ul className="mt-5 flex flex-wrap gap-2">{text.temperament.map((x) => <li key={x}><Badge tone="sage">{x}</Badge></li>)}</ul>
            {breed.wild && <div className="mt-5"><Notice kind="warn">{t('breed.wildNotice')}</Notice></div>}
          </Reveal>
          <Reveal delay={0.1} className="mt-6">
            <Card>
              <div className="grid gap-5 sm:grid-cols-2">
                <Meter label={t('breed.meter.energy')} level={ENERGY_LEVEL[breed.energy]} max={4} valueLabel={t(`energy.${breed.energy}`)} />
                <Meter label={t('breed.meter.grooming')} level={GROOMING_LEVEL[breed.grooming]} max={3} valueLabel={t(`grooming.${breed.grooming}`)} />
              </div>
              <p className="mt-4 text-xs text-mist-500">{t('breed.meter.note')}</p>
            </Card>
          </Reveal>
        </div>
      </div>

      <Stagger className="mt-12 grid gap-4 sm:grid-cols-2">
        {facts.map(({ Icon, label, value }) => (
          <StaggerItem key={label}>
            <Card className="h-full transition-transform duration-300 hover:-translate-y-1">
              <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-900 text-amber-400"><Icon className="h-4 w-4" aria-hidden /></span><span className="text-sm text-mist-600">{label}</span></div>
              <p className="mt-3 font-display text-lg font-semibold">{value}</p>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
      <Reveal className="mt-4"><Card><h2 className="font-display text-lg font-semibold">{t('breed.fact.look')}</h2><p className="mt-2 text-ink-700">{text.physical}.</p></Card></Reveal>
      <BreedCare breed={breed} />

      {related.length > 0 && (
        <section className="mt-14" aria-labelledby="related">
          <h2 id="related" className="font-display text-2xl font-semibold tracking-tight">{t('breed.related')}</h2>
          <p className="mt-1 text-mist-600">{t('breed.related.sub')}</p>
          <Stagger className="mt-6 grid gap-5 sm:grid-cols-3">{related.map((b) => <StaggerItem key={b.slug}><BreedCard breed={b} /></StaggerItem>)}</Stagger>
        </section>
      )}

      <Reveal className="mt-14">
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl2 bg-ink-950 p-8 text-cream-50 sm:flex-row sm:items-center">
          <div><h2 className="font-display text-2xl font-semibold">{t('breed.cta.title', { name })}</h2><p className="mt-1 text-cream-200/80">{t('breed.cta.text')}</p></div>
          <ButtonLink to="/detect" size="lg">{t('breed.cta.btn')} <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden /></ButtonLink>
        </div>
      </Reveal>

      <nav aria-label={t('breed.nav')} className="mt-10 flex justify-between gap-4 text-sm font-medium">
        <LocalLink to={breedPath(prev)} className="inline-flex items-center gap-2 hover:text-amber-600"><ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden /> {breedName(prev, lang)}</LocalLink>
        <LocalLink to={breedPath(next)} className="inline-flex items-center gap-2 hover:text-amber-600">{breedName(next, lang)} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden /></LocalLink>
      </nav>
      <p className="mt-8 text-xs text-mist-500">{t('breed.disclaimer')}</p>
    </Container>
  )
}
