import { motion, useReducedMotion, type Variants } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { ENERGY_LEVEL, GROOMING_LEVEL, breedByName, breedName, breedPath, breedText } from '../data/breeds'
import { useLang } from '../i18n/LanguageProvider'
import type { PredictionResponse } from '../types/api'
import { decimal, np, percent } from '../utils/format'
import { BreedImage } from './BreedImage'
import { ConfidenceBars } from './ConfidenceBars'
import { ConfidenceRing } from './ConfidenceRing'
import { LocalLink } from './LocalLink'
import { Meter } from './Meter'
import { Badge, Card, Notice } from './ui/Primitives'

const group: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.18 } } }
const item: Variants = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } }

export function ResultPanel({ imageUrl, result }: { imageUrl: string; result: PredictionResponse }) {
  const { lang, t } = useLang()
  const reduce = useReducedMotion()
  const breed = breedByName.get(result.predicted_breed)
  const name = breed ? breedName(breed, lang) : result.predicted_breed
  const text = breed ? breedText(breed, lang) : null
  const sep = lang === 'fa' ? '، ' : ', '
  return (
    <motion.div variants={group} initial={reduce ? false : 'hidden'} animate="show" className="space-y-5">
      <motion.div variants={item}>
        <Card className="overflow-hidden p-0">
          <div className="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <img src={imageUrl} alt={t('result.uploadedAlt')} className="h-64 w-full object-cover md:h-full" />
            <div className="p-6 sm:p-8">
              <Badge tone="amber">{t('result.badge')}</Badge>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">{name}</h2>
              <div className="mt-4 flex items-center gap-5">
                <ConfidenceRing value={result.confidence} />
                <p className="text-sm leading-relaxed text-mist-600">{t('result.prob', { ms: decimal(result.inference_time_ms, 0, ` ${t('unit.ms')}`) })}</p>
              </div>
              <div className="mt-6"><ConfidenceBars items={result.top_predictions} /></div>
            </div>
          </div>
        </Card>
      </motion.div>

      {result.low_confidence && (
        <motion.div variants={item}>
          <Notice kind="warn" title={t('result.low.title')}>{t('result.low.body', { p: percent(result.low_confidence_threshold, 0) })}</Notice>
        </motion.div>
      )}

      <motion.div variants={item}>
        <Card className="overflow-hidden p-0">
          {breed && text ? (
            <div className="grid sm:grid-cols-[minmax(0,260px)_1fr]">
              <div>
                <BreedImage breed={breed} className="h-full min-h-[190px]" />
                <p className="bg-ink-900 px-3 py-1.5 text-xs text-cream-200/80">{t('result.typical', { name })}</p>
              </div>
              <div className="p-6">
                <h3 className="font-display text-xl font-semibold text-ink-900">{t('result.about', { name })}</h3>
                <p className="mt-2 leading-relaxed text-ink-700">{text.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  <li><Badge>{t('result.origin', { v: text.origin })}</Badge></li>
                  <li><Badge>{t('result.sizeBadge', { v: t(`size.${breed.size}`) })}</Badge></li>
                  {text.temperament.map((x) => <li key={x}><Badge tone="sage">{x}</Badge></li>)}
                </ul>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Meter label={t('breed.meter.energy')} level={ENERGY_LEVEL[breed.energy]} max={4} valueLabel={t(`energy.${breed.energy}`)} />
                  <Meter label={t('breed.meter.grooming')} level={GROOMING_LEVEL[breed.grooming]} max={3} valueLabel={t(`grooming.${breed.grooming}`)} />
                </div>
                <p className="mt-4 text-sm text-mist-600"><span className="font-medium text-ink-800">{t('result.living')}</span> {t(`living.${breed.living}`)}{breed.weather !== '-' ? `${sep}${t(`weather.${breed.weather}`).toLowerCase()}` : ''}.</p>
                <LocalLink to={breedPath(breed)} className="mt-4 inline-flex items-center gap-1.5 font-medium text-ink-900 underline decoration-amber-500 decoration-2 underline-offset-4">
                  {t('result.meet', { name })} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                </LocalLink>
              </div>
            </div>
          ) : (
            <div className="p-6"><h3 className="font-display text-lg font-semibold">{t('result.about', { name })}</h3><p className="mt-2 text-mist-600">{t('result.profileNP', { np: np() })}</p></div>
          )}
        </Card>
      </motion.div>
      <motion.p variants={item} className="text-xs text-mist-500">{t('result.disclaimer')}</motion.p>
    </motion.div>
  )
}
