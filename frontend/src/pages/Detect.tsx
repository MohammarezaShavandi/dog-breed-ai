import { DetectShowcase } from '../components/DetectShowcase'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Loader2, PawPrint, RefreshCw, Sparkles, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { DropZone } from '../components/DropZone'
import { ResultPanel } from '../components/ResultPanel'
import { Stepper } from '../components/Stepper'
import { useModelProgress } from '../hooks/useModelProgress'
import { Button } from '../components/ui/Button'
import { Container, Notice, Skeleton } from '../components/ui/Primitives'
import { useHealth } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePrediction } from '../hooks/usePrediction'
import { errorText } from '../i18n/errors'
import { useLang } from '../i18n/LanguageProvider'
import { pageMeta } from '../seo/meta'
import { cn, integer } from '../utils/format'
import { ACCEPT } from '../utils/validation'

export default function Detect() {
  const { lang, t } = useLang()
  usePageMeta(pageMeta('/detect', lang))
  const p = usePrediction()
  const health = useHealth()
  const downloaded = useModelProgress()
  const replaceRef = useRef<HTMLInputElement>(null)
  const reduce = useReducedMotion()
  const hasFile = p.file !== null
  const loading = p.status === 'loading'
  const serverDown = !health.loading && !(health.data?.status === 'ok' && health.data.model_loaded)
  const retryable = ['network_error', 'model_unavailable', 'inference_failed'].includes(p.error?.code ?? '')
  const step = p.status === 'success' ? 3 : loading ? 2 : 1
  const size = p.file ? (p.file.size < 1024 * 1024 ? `${integer(Math.max(1, Math.round(p.file.size / 1024)))} ${t('unit.kb')}` : `${new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 1 }).format(p.file.size / 1024 / 1024)} ${t('unit.mb')}`) : ''
  const err = p.error ? errorText(t, p.error.code, p.error.message) : ''

  return (
    <Container className="py-12 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t('detect.title')}</h1>
        <p className="mt-3 text-lg text-mist-600">{t('detect.sub')}</p>
      </div>
      <div className="mt-8 max-w-xl"><Stepper steps={[t('detect.step1'), t('detect.step2'), t('detect.step3')]} current={step} /></div>

      {serverDown && (
        <div className="mt-8">
          <Notice kind="error" title={t('detect.down.title')} action={<Button variant="outline" onClick={health.reload}><RefreshCw className="h-4 w-4" aria-hidden /> {t('common.checkAgain')}</Button>}>
            {t('detect.down.body', { detail: health.data?.detail ?? health.error?.message ?? t('detect.down.default') })}
          </Notice>
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          {!hasFile ? (
            <>
              <DropZone onFile={p.select} />
              {p.status === 'error' && p.error && <div className="mt-4"><Notice kind="error" title={t('detect.err.pick')}>{err}</Notice></div>}
            </>
          ) : (
            <motion.div layout className="overflow-hidden rounded-xl2 border border-ink-900/10 bg-cream-50 shadow-soft">
              <div className="relative">
                <img src={p.previewUrl ?? ''} alt={t('detect.preview.alt')} className={cn('max-h-[420px] w-full object-cover transition duration-500', loading && 'scale-[1.02] brightness-75')} />
                {loading && !reduce && (
                  <>
                    <motion.div
                      aria-hidden
                      className="absolute inset-x-0 h-0.5 bg-amber-400 shadow-[0_0_16px_3px_rgba(237,174,73,.7)]"
                      initial={{ top: '4%' }} animate={{ top: ['4%', '96%', '4%'] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <div aria-hidden className="absolute inset-0 flex items-center justify-center gap-3">
                      {[0, 1, 2].map((i) => (
                        <motion.span key={i} animate={{ y: [0, -14, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18 }}>
                          <PawPrint className="h-8 w-8 text-amber-400" />
                        </motion.span>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <div className="space-y-4 p-5">
                <p className="truncate text-sm text-mist-600" dir="auto">{p.file?.name} · {size}</p>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={p.submit} disabled={loading} size="lg" className="flex-1">
                    {loading ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('detect.btn.analysing')}</> : <><Sparkles className="h-5 w-5" aria-hidden /> {t('detect.btn.identify')}</>}
                  </Button>
                  <Button variant="outline" disabled={loading} onClick={() => replaceRef.current?.click()}>{t('detect.btn.replace')}</Button>
                  <Button variant="ghost" disabled={loading} onClick={p.reset} aria-label={t('detect.btn.removeAria')}><Trash2 className="h-4 w-4" aria-hidden /> {t('detect.btn.remove')}</Button>
                </div>
                <input ref={replaceRef} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) p.select(f); e.target.value = '' }} />
              </div>
            </motion.div>
          )}
        </div>

        <div aria-live="polite">
          <AnimatePresence mode="wait">
            {p.status === 'success' && p.result && p.previewUrl && (
              <motion.div key="result" exit={{ opacity: 0 }}><ResultPanel imageUrl={p.previewUrl} result={p.result} /></motion.div>
            )}
            {loading && (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4 rounded-xl2 border border-ink-900/10 bg-cream-50 p-6 shadow-soft">
                <p className="font-display text-lg font-semibold">{downloaded === null ? t('detect.loading.title') : t('detect.loading.model', { mb: downloaded })}</p>
                <Skeleton className="h-9 w-2/3" />
                {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-5 w-full" />)}
              </motion.div>
            )}
            {p.status === 'error' && hasFile && p.error && (
              <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Notice kind="error" title={t('detect.err.predict')} action={retryable ? <Button variant="outline" onClick={p.submit}><RefreshCw className="h-4 w-4" aria-hidden /> {t('common.retry')}</Button> : undefined}>{err}</Notice>
              </motion.div>
            )}
            {(p.status === 'idle' || p.status === 'ready' || (p.status === 'error' && !hasFile)) && (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl2 border border-dashed border-ink-900/20 p-8">
                <p className="font-display text-lg font-semibold">{p.status === 'ready' ? t('detect.empty.ready') : t('detect.empty.title')}</p>
                <ul className="mt-3 list-disc space-y-1.5 ps-5 text-mist-600">
                  <li>{t('detect.tip1')}</li><li>{t('detect.tip2')}</li><li>{t('detect.tip3')}</li>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {!hasFile && <DetectShowcase />}
    </Container>
  )
}
