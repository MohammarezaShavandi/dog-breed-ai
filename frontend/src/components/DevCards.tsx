import { motion, MotionConfig } from 'framer-motion'
import { Github, Instagram, Mail } from 'lucide-react'
import { profile } from '../config/profile'
import { site } from '../config/site'
import { useLang } from '../i18n/LanguageProvider'
import { LocalLink } from './LocalLink'

const card = 'relative min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 to-white/0 p-6'
const pill = 'inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm transition hover:-translate-y-1 hover:border-amber-400 hover:text-amber-400'

export function DevCards() {
  const { lang } = useLang()
  const t = (en: string, fa: string) => (lang === 'fa' ? fa : en)
  const lines = ['$ pawlens --info', 'model    EfficientNet-B0', 'breeds   120', 'runs     in your browser', 'status   ready ✓']
  const enter = { initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true } }
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <motion.div className={card} {...enter}>
          <h2 className="font-display text-xl font-bold">{t('Source code', 'کد منبع')}</h2>
          <div dir="ltr" className="mt-4 overflow-hidden rounded-2xl bg-black/40 p-4 font-mono text-sm">
            <div className="mb-3 flex gap-1.5">{['bg-rose-400', 'bg-amber-400', 'bg-emerald-400'].map((c) => <span key={c} className={`h-3 w-3 rounded-full ${c}`} />)}</div>
            {lines.map((l, i) => (
              <motion.p key={l} className={`whitespace-pre ${i ? 'text-cream-200/80' : 'text-emerald-300'}`} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.35 }}>{l}</motion.p>
            ))}
            <span className="inline-block h-4 w-2 animate-pulse bg-amber-400" />
          </div>
          <a href={site.githubUrl} target="_blank" rel="noreferrer" className={`mt-4 ${pill}`}><Github className="h-4 w-4" aria-hidden />{t('View on GitHub', 'دیدن کد در گیت‌هاب')}</a>
        </motion.div>
        <motion.div className={`${card} flex flex-col items-center justify-center text-center`} {...enter} transition={{ delay: 0.15 }}>
          <div className="relative h-28 w-28">
            <motion.span className="absolute inset-0 rounded-full bg-[conic-gradient(#f59e0b,#f472b6,#38bdf8,#f59e0b)]" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 5, ease: 'linear' }} />
            <span className="absolute inset-1 grid place-items-center rounded-full bg-ink-900 font-display text-3xl font-bold text-amber-400">MS</span>
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold">{t(profile.name, 'محمدرضا شاوندی')}</h2>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <a className={pill} href={`mailto:${profile.email}`}><Mail className="h-4 w-4" aria-hidden />{t('Email', 'ایمیل')}</a>
            {profile.links.map((l) => <a key={l.url} className={pill} href={l.url} target="_blank" rel="noreferrer">{l.label === 'Instagram' ? <Instagram className="h-4 w-4" /> : <Github className="h-4 w-4" />}{l.label}</a>)}
          </div>
          <LocalLink to="/me" className="mt-5 text-amber-400 underline underline-offset-4">{t('More about me', 'بیشتر درباره‌ی من')}</LocalLink>
        </motion.div>
      </div>
    </MotionConfig>
  )
}
