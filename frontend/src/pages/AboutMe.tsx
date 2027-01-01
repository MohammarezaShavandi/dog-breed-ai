import {
  ExternalLink,
  Github,
  Instagram,
  FileText,
  Mail,
  MapPin,
  GraduationCap,
  BrainCircuit,
  Code2,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { JsonLd } from '../components/JsonLd'
import { Badge, Card, Container, Reveal, Stagger, StaggerItem } from '../components/ui/Primitives'
import { profile } from '../config/profile'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLang } from '../i18n/LanguageProvider'
import { SITE_URL, pageMeta } from '../seo/meta'

export default function AboutMe() {
  const { lang } = useLang()
  const p = profile
  const L = (en: string, _fa: string) => en
  const base = pageMeta('/me', lang)
  const [photoFailed, setPhotoFailed] = useState(false)

  const description = p.bio.filter(Boolean).join(' ').slice(0, 300) || base.description

  usePageMeta({
    ...base,
    title: `${p.name} | ${p.headline || 'About Me'}`,
    description,
  })

  const initials = p.name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const skillsCount = p.skills.reduce((total, group) => total + group.items.length, 0)

  return (
    <div dir="ltr" lang="en">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: p.name,
          description,
          jobTitle: p.headline,
          ...(SITE_URL ? { url: `${SITE_URL}${lang === 'fa' ? '/fa' : ''}/me` } : {}),
          ...(p.photo && SITE_URL ? { image: `${SITE_URL}${p.photo}` } : {}),
          ...(p.links.length ? { sameAs: p.links.map((link) => link.url) } : {}),
          ...(p.education.length
            ? {
                alumniOf: p.education.map((item) => ({
                  '@type': 'EducationalOrganization',
                  name: item.org,
                })),
              }
            : {}),
          knowsAbout: p.skills.flatMap((group) => group.items),
        }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-950 text-cream-50">
        <div aria-hidden className="bg-grid absolute inset-0 opacity-30" />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl"
        />

        <Container className="relative py-20 sm:py-28">
          <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[auto_1fr]">
            <Reveal from="scale">
              {p.photo && !photoFailed ? (
                <img
                  src={p.photo}
                  alt={`Portrait of ${p.name}`}
                  width={240}
                  height={240}
                  onError={() => setPhotoFailed(true)}
                  className="mx-auto h-48 w-48 rounded-full border-4 border-amber-500 object-cover shadow-lift sm:h-60 sm:w-60"
                />
              ) : (
                <div
                  className="mx-auto grid h-48 w-48 place-items-center rounded-full border-4 border-amber-500 bg-ink-800 font-display text-6xl font-semibold text-amber-400 shadow-lift sm:h-60 sm:w-60"
                  aria-label={p.name}
                >
                  {initials}
                </div>
              )}
            </Reveal>

            <Reveal delay={0.1} from="end">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm text-amber-300">
                <Sparkles className="h-4 w-4" />
                <span>{L('About Me', 'درباره‌ی من')}</span>
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
                {p.name}
              </h1>

              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-amber-400 sm:text-xl">
                {p.headline}
              </p>

              {p.location && (
                <p className="mt-4 flex items-center gap-2 text-sm text-cream-200/70">
                  <MapPin className="h-4 w-4" />
                  {p.location}
                </p>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                {p.email && (
                  <a
                    href={`mailto:${p.email}`}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-amber-500 px-5 text-sm font-semibold text-ink-950 transition hover:bg-amber-400"
                  >
                    <Mail className="h-4 w-4" />
                    {L('Contact Me', 'بهم پیام بده')}
                  </a>
                )}

                {p.cvUrl && (
                  <a
                    href={p.cvUrl}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-cream-50/30 px-5 text-sm transition hover:bg-cream-50/10"
                  >
                    <FileText className="h-4 w-4" />
                    Download CV
                  </a>
                )}

                {p.links.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-cream-50/30 px-5 text-sm transition hover:bg-cream-50/10"
                  >
                    {link.label}
                    {link.label === 'Instagram' ? <Instagram className="h-4 w-4" /> : link.label === 'GitHub' ? <Github className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
                  </a>
                ))}
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <Container className="py-16 sm:py-20">

        {/* Introduction */}
        <section className="mx-auto max-w-4xl">
          <Reveal>
            <div className="mb-5 flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
                <BrainCircuit className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium uppercase tracking-wider text-amber-600">
                  {L('Introduction', 'آشنایی')}
                </p>
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  {L('About Me', 'درباره‌ی من')}
                </h2>
              </div>
            </div>

            <div className="space-y-5 border-s-2 border-amber-500/40 ps-6">
              {p.bio.map((paragraph, index) => (
                <p
                  key={index}
                  dir="auto"
                  className="text-base leading-8 text-ink-700 sm:text-lg"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </Reveal>
        </section>

        {/* Highlights */}
        <Reveal>
          <section className="mt-16 grid gap-4 sm:grid-cols-2">
            <Card className="flex items-center gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-lg font-bold">{L('Computer Science', 'علوم کامپیوتر')}</p>
                <p className="text-sm text-mist-600">{L('Kharazmi University', 'دانشگاه خوارزمی')}</p>
              </div>
            </Card>

            <Card className="flex items-center gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
                <Code2 className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-lg font-bold">{L(`${skillsCount}+ Skills`, `بیش از ${skillsCount} مهارت`)}</p>
                <p className="text-sm text-mist-600">{L('Technologies & Tools', 'فناوری‌ها و ابزارها')}</p>
              </div>
            </Card>
          </section>
        </Reveal>

        {/* Skills */}
        {p.skills.length > 0 && (
          <section className="mt-20">
            <Reveal>
              <div className="mb-8">
                <p className="text-sm font-medium uppercase tracking-wider text-amber-600">
                  {L('Technical Expertise', 'تخصص فنی')}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
                  {L('Skills & Technologies', 'مهارت‌ها و فناوری‌ها')}
                </h2>
                <p className="mt-3 max-w-2xl leading-relaxed text-mist-600">
                  {L('Technologies and tools I use while learning, experimenting, and building projects.', 'ابزارهایی که موقع یادگیری و ساختن پروژه‌ها ازشون استفاده می‌کنم.')}
                </p>
              </div>
            </Reveal>

            <Stagger className="grid gap-5 sm:grid-cols-2">
              {p.skills.map((group, index) => (
                <StaggerItem key={group.group}>
                  <Card className="h-full transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500/10 text-amber-600">
                        {index === 0 ? (
                          <Code2 className="h-5 w-5" />
                        ) : index === 1 || index === 2 ? (
                          <BrainCircuit className="h-5 w-5" />
                        ) : (
                          <Sparkles className="h-5 w-5" />
                        )}
                      </div>
                      <h3 dir="auto" className="font-display font-semibold">
                        {group.group}
                      </h3>
                    </div>

                    <ul className="flex flex-wrap gap-2">
                      {group.items.map((skill) => (
                        <li key={skill} dir="ltr">
                          <Badge tone="amber">{skill}</Badge>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        )}

        {/* Education */}
        {p.education.length > 0 && (
          <section className="mt-20">
            <Reveal>
              <div className="mb-8">
                <p className="text-sm font-medium uppercase tracking-wider text-amber-600">
                  {L('Academic Background', 'سابقه‌ی تحصیلی')}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
                  {L('Education', 'تحصیلات')}
                </h2>
              </div>
            </Reveal>

            <div className="space-y-4">
              {p.education.map((item) => (
                <Reveal key={`${item.title}-${item.org}`}>
                  <Card className="flex gap-4 sm:gap-6">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
                      <GraduationCap className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 dir="auto" className="font-display text-lg font-bold">
                        {item.title}
                      </h3>
                      <p dir="auto" className="mt-1 font-medium text-amber-700">
                        {item.org}
                      </p>
                      {item.period && (
                        <p className="mt-1 text-sm text-mist-500">{item.period}</p>
                      )}
                      {item.description && (
                        <p dir="auto" className="mt-3 leading-relaxed text-mist-600">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </Card>
                </Reveal>
              ))}
            </div>
          </section>
        )}

      </Container>
    </div>
  )
}
