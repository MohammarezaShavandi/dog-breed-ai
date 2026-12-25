import { motion, useInView, useReducedMotion, useScroll, useTransform, type Variants } from 'framer-motion'
import { ArrowRight, Cpu, EyeOff, Gauge, ListOrdered, PawPrint, ScanSearch, Upload } from 'lucide-react'
import { useRef } from 'react'
import { ApiStatus } from '../components/ApiStatus'
import { BreedCard } from '../components/BreedCard'
import { BreedImage } from '../components/BreedImage'
import { CountUp } from '../components/CountUp'
import { FaqItem } from '../components/FaqItem'
import { JsonLd } from '../components/JsonLd'
import { LocalLink } from '../components/LocalLink'
import { Marquee } from '../components/Marquee'
import { PhotoFrame } from '../components/PhotoFrame'
import { StatTile } from '../components/StatTile'
import { ButtonLink } from '../components/ui/Button'
import { Card, Container, Section, SectionHeading, Stagger, StaggerItem } from '../components/ui/Primitives'
import { site } from '../config/site'
import { breedBySlug, breedName, breedPath, breedText, breeds } from '../data/breeds'
import { useModelReport } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLang } from '../i18n/LanguageProvider'
import { SITE_URL, pageMeta } from '../seo/meta'
import { decimal, integer, np, percent } from '../utils/format'

const heroContainer: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }
const rise: Variants = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } } }
const word: Variants = { hidden: { y: '115%' }, show: { y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }

const FEATURED = ['golden-retriever', 'siberian-husky', 'pug', 'samoyed', 'border-collie', 'french-bulldog']
  .map((s) => breedBySlug.get(s)).filter((b): b is NonNullable<typeof b> => Boolean(b))
/** First sentence without a regex lookbehind (unsupported in Safari before 16.4, where it would break the whole bundle). */
const firstSentence = (text: string) => {
  const m = text.match(/^[\s\S]*?[.!؟](?=\s|$)/)
  return m ? m[0] : text
}
const STRIP_A = breeds.filter((_, i) => i % 3 === 0)
const STRIP_B = breeds.filter((_, i) => i % 3 === 1)

const STEP_ICONS = [Upload, ScanSearch, ListOrdered] as const
const FEATURE_ICONS = [Gauge, ListOrdered, Cpu, EyeOff] as const

function Timeline() {
  const { t } = useLang()
  const ref = useRef<HTMLOListElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const reduce = useReducedMotion()
  return (
    <ol ref={ref} className="relative grid gap-6 md:grid-cols-3">
      <span aria-hidden className="absolute inset-x-[16.6%] top-6 hidden h-0.5 bg-ink-900/10 md:block">
        <motion.span className="block h-full origin-left bg-amber-500 rtl:origin-right" initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: inView ? 1 : 0 }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
      </span>
      {([1, 2, 3] as const).map((n, i) => {
        const Icon = STEP_ICONS[i]
        return (
          <motion.li
            key={n}
            className="relative rounded-xl2 border border-ink-900/10 bg-cream-50 p-6 shadow-soft transition-transform duration-300 hover:-translate-y-1.5"
            initial={reduce ? false : { opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.3 + i * 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between">
              <span className="relative z-10 grid h-12 w-12 place-items-center rounded-2xl bg-ink-900 text-amber-400 shadow-lift"><Icon className="h-5 w-5" aria-hidden /></span>
              <span className="font-display text-sm font-semibold text-mist-500">{t('home.how.step', { n: integer(n) })}</span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold">{t(`home.how.s${n}.t`)}</h3>
            <p className="mt-2 leading-relaxed text-mist-600">{t(`home.how.s${n}.d`)}</p>
          </motion.li>
        )
      })}
    </ol>
  )
}

export default function Home() {
  const { lang, t } = useLang()
  usePageMeta(pageMeta('/', lang))
  const { data: report } = useModelReport()
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const parallax = useTransform(scrollY, [0, 700], [0, 70])
  const ev = report?.evaluation
  const nb = report?.reported_in_notebook
  const bench = report?.inference?.benchmark
  const nClasses = report?.model?.num_classes ?? breeds.length

  const headline = [
    ...t('home.hero.a').split(' ').filter(Boolean).map((w) => ({ w, accent: false })),
    ...t('home.hero.accent').split(' ').filter(Boolean).map((w) => ({ w, accent: true })),
    ...t('home.hero.b').split(' ').filter(Boolean).map((w) => ({ w, accent: false })),
  ]

  const accuracyAnswer = ev
    ? t('home.faq.a1.eval', { n: integer(ev.num_samples), p: percent(ev.accuracy) }) + (ev.top5_accuracy ? t('home.faq.a1.top5', { p: percent(ev.top5_accuracy) }) : '')
    : nb ? t('home.faq.a1.nb', { p: percent(nb.final_test_accuracy), n: integer(nb.num_samples) }) : t('home.faq.a1.none', { np: np() })
  const faq: [string, string][] = [
    [t('home.faq.q1'), accuracyAnswer + t('home.faq.a1.tail')],
    [t('home.faq.q2'), t('home.faq.a2')],
    [t('home.faq.q3'), t('home.faq.a3')],
    [t('home.faq.q4'), t('home.faq.a4')],
    [t('home.faq.q5'), t('home.faq.a5')],
  ]
  const [big, ...rest] = FEATURED

  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, inLanguage: lang, ...(SITE_URL ? { url: SITE_URL } : {}) }} />
      <section className="relative isolate overflow-hidden bg-ink-950 text-cream-50">
        <div aria-hidden className="bg-grid absolute inset-0 -z-10 opacity-40" />
        <div aria-hidden className="absolute -top-40 end-[-8%] -z-10 h-[540px] w-[540px] rounded-full bg-amber-500/10 blur-3xl" />
        {[['end-[6%] top-16', '0s', 'h-10 w-10'], ['start-[44%] bottom-10', '1.8s', 'h-8 w-8'], ['end-[30%] top-[55%]', '3.2s', 'h-6 w-6']].map(([pos, delay, size]) => (
          <PawPrint key={pos} aria-hidden className={`pointer-events-none absolute animate-float text-amber-500/20 ${pos} ${size}`} style={{ animationDelay: delay }} />
        ))}
        <Container className="grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_1fr]">
          <motion.div variants={heroContainer} initial="hidden" animate="show">
            <motion.div variants={rise}><ApiStatus /></motion.div>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl" aria-label={headline.map((h) => h.w).join(' ')}>
              {headline.map((h, i) => (
                <span key={i} className="me-[0.25em] inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden>
                  <motion.span variants={word} className={`inline-block ${h.accent ? 'text-amber-400' : ''}`}>{h.w}</motion.span>
                </span>
              ))}
            </h1>
            <motion.p variants={rise} className="mt-6 max-w-xl text-lg leading-relaxed text-cream-200/85">{t('home.hero.desc')}</motion.p>
            <motion.div variants={rise} className="mt-9 flex flex-wrap gap-3">
              <ButtonLink to="/detect" size="lg">{t('home.cta.try')} <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden /></ButtonLink>
              <ButtonLink to="/model" size="lg" variant="outlineLight">{t('home.cta.explore')}</ButtonLink>
            </motion.div>
            <motion.dl variants={rise} aria-label={t('home.hero.statsAria')} className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-cream-50/10 pt-6">
              <div><dd className="font-display text-3xl font-semibold text-amber-400"><CountUp value={nClasses} format={integer} /></dd><dt className="text-sm text-cream-200/70">{t('home.hero.stat.breeds')}</dt></div>
              {ev && <div><dd className="font-display text-3xl font-semibold text-amber-400"><CountUp value={ev.accuracy} format={(n) => percent(n, 1)} /></dd><dt className="text-sm text-cream-200/70">{t('home.hero.stat.accuracy')}</dt></div>}
              {bench && <div><dd className="font-display text-3xl font-semibold text-amber-400"><CountUp value={bench.mean_ms} format={(n) => decimal(n, 1, ` ${t('unit.ms')}`)} /></dd><dt className="text-sm text-cream-200/70">{t('home.hero.stat.latency')}</dt></div>}
            </motion.dl>
          </motion.div>
          <motion.div
            style={reduce ? undefined : { y: parallax }}
            initial={{ opacity: 0, scale: 0.92, rotate: lang === 'fa' ? -2 : 2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="lg:justify-self-end"
          >
            <PhotoFrame src={site.images.hero} alt={t('home.hero.photoAlt')} reticle eager className="aspect-[4/5] w-full shadow-lift" />
          </motion.div>
        </Container>
      </section>

      <section className="space-y-4 bg-cream-50 py-10" aria-label={t('home.strip.aria')}>
        <Container className="mb-5 flex items-end justify-between gap-4">
          <p className="font-display text-xl font-semibold">{t('home.strip.title')}</p>
          <LocalLink to="/breeds" className="shrink-0 text-sm font-medium underline decoration-amber-500 decoration-2 underline-offset-4">{t('home.strip.browse')}</LocalLink>
        </Container>
        <Marquee items={STRIP_A} />
        <Marquee items={STRIP_B} reverse />
      </section>

      <Section>
        <SectionHeading title={t('home.how.title')}>{t('home.how.sub')}</SectionHeading>
        <Timeline />
      </Section>

      <Section tone="paper">
        <SectionHeading title={t('home.featured.title')}>{t('home.featured.sub')}</SectionHeading>
        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {big && (
            <StaggerItem className="sm:col-span-2 lg:row-span-2">
              <LocalLink to={breedPath(big)} className="group relative block h-full min-h-[320px] overflow-hidden rounded-xl2 border border-ink-900/10 bg-ink-900 shadow-soft transition-shadow duration-300 hover:shadow-lift">
                <BreedImage breed={big} eager className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 via-ink-950/50 to-transparent p-6 pt-20 text-cream-50">
                  <p className="font-display text-2xl font-semibold">{breedName(big, lang)}</p>
                  <p className="mt-1 max-w-md text-sm text-cream-200/90">{firstSentence(breedText(big, lang).description)}</p>
                </div>
              </LocalLink>
            </StaggerItem>
          )}
          {rest.map((b) => <StaggerItem key={b.slug}><BreedCard breed={b} /></StaggerItem>)}
        </Stagger>
      </Section>

      <Section>
        <SectionHeading title={t('home.features.title')}>{t('home.features.sub')}</SectionHeading>
        <Stagger className="grid gap-5 sm:grid-cols-2">
          {([1, 2, 3, 4] as const).map((n) => {
            const Icon = FEATURE_ICONS[n - 1]
            return (
              <StaggerItem key={n}>
                <Card className="group h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-400/25 text-amber-600 transition-colors group-hover:bg-amber-500 group-hover:text-ink-950"><Icon className="h-5 w-5" aria-hidden /></span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{t(`home.f${n}.t`)}</h3>
                  <p className="mt-1.5 leading-relaxed text-mist-600">{t(`home.f${n}.d`)}</p>
                </Card>
              </StaggerItem>
            )
          })}
        </Stagger>
      </Section>

      <Section tone="ink">
        <SectionHeading title={t('home.hl.title')} light>{t('home.hl.sub', { np: np() })}</SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile dark label={t('home.hl.accuracy')} value={percent(ev?.accuracy)} count={ev ? { value: ev.accuracy, format: (n) => percent(n) } : undefined}
            hint={ev ? t('home.hl.accuracyHint', { n: integer(ev.num_samples) }) : nb ? t('home.hl.accuracyHintNb', { p: percent(nb.final_test_accuracy) }) : t('home.hl.accuracyHintNone')} />
          <StatTile dark label={t('home.hl.breeds')} value={integer(nClasses)} count={{ value: nClasses, format: integer }} hint={t('home.hl.breedsHint')} />
          <StatTile dark label={t('home.hl.params')} value={integer(report?.model?.num_parameters)} count={report?.model ? { value: report.model.num_parameters, format: integer } : undefined} hint={report?.model?.arch} />
          <StatTile dark label={t('home.hl.latency')} value={decimal(bench?.mean_ms, 1, ` ${t('unit.ms')}`)} hint={t('home.hl.latencyHint')} />
        </div>
        <div className="mt-8"><ButtonLink to="/model" variant="outlineLight">{t('home.hl.more')} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden /></ButtonLink></div>
      </Section>

      <Section tone="paper">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <SectionHeading title={t('home.faq.title')} className="mb-0" />
          <div className="space-y-3">{faq.map(([q, a]) => <FaqItem key={q} q={q}>{a}</FaqItem>)}</div>
        </div>
      </Section>

      <section className="relative overflow-hidden bg-amber-500 py-16 text-ink-950">
        <PawPrint aria-hidden className="pointer-events-none absolute -bottom-6 end-8 h-40 w-40 rotate-12 text-ink-950/10" />
        <Container className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t('home.band.title')}</h2>
            <p className="mt-2 max-w-xl text-ink-800">{t('home.band.text')}</p>
          </div>
          <ButtonLink to="/detect" size="lg" variant="dark">{t('home.cta.try')} <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden /></ButtonLink>
        </Container>
      </section>
    </>
  )
}
