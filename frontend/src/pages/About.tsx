import { ArrowDown, ArrowRight, Github, Mail } from 'lucide-react'
import { Badge, Card, Container, Reveal, Section, SectionHeading, Stagger, StaggerItem } from '../components/ui/Primitives'
import { LocalLink } from '../components/LocalLink'
import { profile } from '../config/profile'
import { site } from '../config/site'
import { useModelReport } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLang } from '../i18n/LanguageProvider'
import { pageMeta } from '../seo/meta'
import { np } from '../utils/format'

function Node({ title, lines, delay = 0 }: { title: string; lines: string[]; delay?: number }) {
  return (
    <Reveal delay={delay} from="scale" className="flex-1">
      <div className="h-full rounded-xl2 border border-ink-900/10 bg-cream-50 p-4 text-center shadow-soft transition-transform duration-300 hover:-translate-y-1">
        <p dir="auto" className="font-display font-semibold">{title}</p>
        {lines.map((l) => <p key={l} dir="auto" className="mt-1 text-sm text-mist-600">{l}</p>)}
      </div>
    </Reveal>
  )
}

const Arrow = () => (
  <>
    <ArrowRight className="mx-auto hidden h-5 w-5 shrink-0 text-amber-600 md:block rtl:-scale-x-100" aria-hidden />
    <ArrowDown className="mx-auto h-5 w-5 text-amber-600 md:hidden" aria-hidden />
  </>
)

export default function About() {
  const { lang, t } = useLang()
  usePageMeta(pageMeta('/about', lang))
  const { data: report } = useModelReport()
  const arch = report?.model?.arch
  const tech = [arch ?? 'Transfer learning', report?.environment?.torch ? 'PyTorch' : report?.environment?.tensorflow ? 'TensorFlow / Keras' : null, 'ONNX Runtime', 'FastAPI', 'Pydantic', 'React', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'Vite', 'Vercel', 'Docker'].filter((x): x is string => Boolean(x))

  return (
    <>
      <Section tone="paper">
        <Reveal>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t('about.title')}</h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-mist-600">{t('about.intro', { name: site.name })}</p>
        </Reveal>
      </Section>

      <Section>
        <SectionHeading title={t('about.obj.title')} />
        <Stagger className="grid gap-4 md:grid-cols-2">
          {([1, 2, 3, 4] as const).map((n) => (
            <StaggerItem key={n}><Card className="h-full transition-transform duration-300 hover:-translate-y-1"><span className="font-display text-sm font-semibold text-amber-600">0{n}</span><p className="mt-2 leading-relaxed">{t(`about.obj${n}`)}</p></Card></StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section tone="paper">
        <SectionHeading title={t('about.arch.title')}>{t('about.arch.sub')}</SectionHeading>
        <div className="space-y-4">
          <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
            <Node title={t('about.node.browser')} lines={[t('about.node.browserD1'), t('about.node.browserD2')]} /><Arrow />
            <Node title={t('about.node.api')} lines={[t('about.node.apiD1'), t('about.node.apiD2')]} delay={0.1} /><Arrow />
            <Node title={t('about.node.onnx')} lines={[t('about.node.onnxD1'), t('about.node.onnxD2')]} delay={0.2} />
          </div>
          <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
            <Node title={t('about.node.train')} lines={[t('about.node.trainD')]} /><Arrow />
            <Node title={t('about.node.eval')} lines={[t('about.node.evalD')]} delay={0.1} /><Arrow />
            <Node title={t('about.node.report')} lines={[t('about.node.reportD1'), t('about.node.reportD2')]} delay={0.2} />
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading title={t('about.dev.title')} />
        <Stagger className="grid gap-4 md:grid-cols-2">
          {([1, 2, 3, 4] as const).map((n) => (
            <StaggerItem key={n}><Card className="h-full"><p className="font-display font-semibold"><span className="me-2 text-amber-600">{n}</span>{t(`about.dev${n}.t`)}</p><p className="mt-1.5 text-mist-600">{t(`about.dev${n}.d`)}</p></Card></StaggerItem>
          ))}
        </Stagger>
        <h3 className="mt-12 font-display text-xl font-semibold">{t('about.tech.title')}</h3>
        <ul dir="ltr" className={`mt-4 flex flex-wrap gap-2 ${lang === 'fa' ? 'justify-end' : ''}`}>{tech.map((x) => <li key={x}><Badge tone="amber">{x}</Badge></li>)}</ul>
      </Section>

      <Section tone="ink">
        <Container className="px-0 sm:px-0">
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 className="font-display text-3xl font-semibold">{t('about.src.title')}</h2>
              {site.githubUrl ? (
                <a href={site.githubUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-amber-400 underline underline-offset-4"><Github className="h-5 w-5" aria-hidden /> <span dir="ltr">{site.githubUrl}</span></a>
              ) : <p className="mt-4 text-cream-200/80">{t('about.src.np', { np: np(), file: 'src/config/site.ts' })}</p>}
            </div>
            <div>
              <h2 className="font-display text-3xl font-semibold">{t('nav.me')}</h2>
              <p className="mt-2"><LocalLink to="/me" className="text-amber-400 underline underline-offset-4">{t('about.dev.more')}</LocalLink></p>
              <dl className="mt-4 space-y-2 text-cream-200/90">
                <div><dt className="inline text-cream-200/60">{t('about.dev.name')}</dt><dd dir="auto" className="inline">{profile.name || np()}</dd></div>
                <div><dt className="inline text-cream-200/60">{t('about.dev.role')}</dt><dd dir="auto" className="inline">{profile.headline || np()}</dd></div>
                <div className="flex items-center gap-2"><Mail className="h-4 w-4" aria-hidden />{profile.email ? <a dir="ltr" className="text-amber-400 underline underline-offset-4" href={`mailto:${profile.email}`}>{profile.email}</a> : <span>{t('about.dev.email', { np: np() })}</span>}</div>
                {profile.links.map((l) => <div key={l.url}><a className="text-amber-400 underline underline-offset-4" href={l.url} target="_blank" rel="noreferrer">{l.label}</a></div>)}
              </dl>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
