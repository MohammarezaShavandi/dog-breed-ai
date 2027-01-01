import { RefreshCw } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { ArchitectureFlow, type FlowStep } from '../components/ArchitectureFlow'
import { LineChart } from '../components/LineChart'
import { ArchitectureExplainer, ComparisonTable } from '../components/model/ArchitectureExplainer'
import { StatTile } from '../components/StatTile'
import { TocSpy } from '../components/TocSpy'
import { Button } from '../components/ui/Button'
import { Badge, Card, Container, Notice, Reveal, Skeleton, Stagger, StaggerItem } from '../components/ui/Primitives'
import { detectArch, type ArchId } from '../data/architectures'
import { useModelReport } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { hasKey, type TKey } from '../i18n'
import { errorText } from '../i18n/errors'
import { useLang } from '../i18n/LanguageProvider'
import { pageMeta } from '../seo/meta'
import { api } from '../services/api'
import type { History, ModelReport } from '../types/api'
import { decimal, formatDate, integer, np, percent } from '../utils/format'

const SECTIONS = ['intro', 'arch', 'data', 'pre', 'train', 'eval', 'pipe', 'tech', 'limits'] as const

function Block({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-ink-900/10 py-12 first:border-t-0 first:pt-0">
      <Reveal><h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"><span className="me-3 text-amber-600">{integer(n)}.</span>{title}</h2></Reveal>
      <div className="mt-6 space-y-6">{children}</div>
    </section>
  )
}

function KeyValue({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-ink-900/10 overflow-hidden rounded-xl2 border border-ink-900/10 bg-cream-50 shadow-soft">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 px-5 py-3 transition-colors hover:bg-amber-400/5 sm:grid-cols-[230px_1fr] sm:gap-4">
          <dt className="text-sm text-mist-600">{k}</dt>
          <dd className={v === np() ? 'text-mist-500' : 'text-ink-900'}>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Plot({ report, name, alt }: { report: ModelReport | null; name: string; alt: string }) {
  const { t } = useLang()
  const path = report?.plots?.[name]
  if (!path) return <Notice kind="info">{t('model.plot.na', { alt, np: np() })}</Notice>
  return <img src={api.plotUrl(path)} alt={alt} loading="lazy" decoding="async" className="w-full rounded-xl2 border border-ink-900/10 bg-white" />
}

const pretty = (k: string) => k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
const stageBoundaries = (h: History | null): number[] => {
  const out: number[] = []
  h?.stage?.forEach((s, i) => { if (i > 0 && s !== h.stage![i - 1]) out.push(i) })
  return out
}
const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined)

export default function Model() {
  const { lang, t } = useLang()
  usePageMeta(pageMeta('/model', lang))
  const { data: rep, error, loading, reload } = useModelReport()
  const mo = rep?.model, ds = rep?.dataset, pre = rep?.preprocessing, tr = rep?.training, ev = rep?.evaluation, env = rep?.environment
  const nb = rep?.reported_in_notebook, audit = rep?.dataset_audit, bench = rep?.inference?.benchmark
  const size = num(pre?.input_size) ?? num(pre?.crop)
  const arch: ArchId = detectArch(mo?.arch)
  const sep = lang === 'fa' ? '، ' : ', '
  const nCls = mo?.num_classes ?? 120

  const toc = useMemo(() => SECTIONS.map((s) => ({ id: s, label: t(`model.sec.${s}`) })), [lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const flow: FlowStep[] | null = useMemo(() => {
    if (arch === 'unknown') return (mo?.architecture?.flow as FlowStep[] | undefined) ?? null
    const s = size ?? 224
    const eb0 = arch === 'efficientnet_b0'
    return [
      { id: 'in', label: t('flow.input.t'), detail: t('flow.input.d', { s: integer(s) }) },
      { id: 'pre', label: t('flow.pre.t'), detail: t('flow.pre.d') },
      { id: 'bb', label: t(eb0 ? 'flow.backbone.eb0.t' : 'flow.backbone.mv2.t'), detail: t(eb0 ? 'flow.backbone.eb0.d' : 'flow.backbone.mv2.d') },
      { id: 'gap', label: t('flow.gap.t'), detail: t('flow.gap.d') },
      ...(eb0 ? [{ id: 'dr', label: t('flow.dropout.t'), detail: t('flow.dropout.d') }] : []),
      { id: 'head', label: t('flow.head.t'), detail: t(eb0 ? 'flow.head.d' : 'flow.head.mv2.d', { n: integer(nCls) }) },
      { id: 'sm', label: t('flow.softmax.t'), detail: t('flow.softmax.d', { n: integer(nCls) }) },
    ]
  }, [arch, size, nCls, mo, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const ranked = ev ? [...ev.per_class].sort((a, b) => a.f1 - b.f1) : []
  const worst = ranked.slice(0, 5)
  const best = ranked.slice(-5).reverse()
  const dur = tr?.duration_seconds
  const durText = typeof dur === 'number' ? (dur >= 60 ? `${integer(Math.floor(dur / 60))} ${t('unit.min')} ${integer(Math.round(dur % 60))} ${t('unit.sec')}` : `${integer(Math.round(dur))} ${t('unit.sec')}`) : np()
  const softwareParts = env ? [env.python && `Python ${env.python}`, env.tensorflow && `TensorFlow ${env.tensorflow}`, env.keras && `Keras ${env.keras}`, env.torch && `PyTorch ${env.torch}`, env.torchvision && `torchvision ${env.torchvision}`].filter(Boolean) : []
  const techTrain = [env?.torch ? `PyTorch${env.torch ? ` ${env.torch}` : ''}` : null, env?.tensorflow ? `TensorFlow ${env.tensorflow}` : null, env?.keras ? `Keras ${env.keras}` : null, env?.python ? `Python ${env.python}` : 'Python', 'scikit-learn', 'NumPy', 'Matplotlib'].filter((x): x is string => Boolean(x))

  const preRows: [string, ReactNode][] = pre
    ? Object.entries(pre).filter(([, v]) => v !== null).map(([k, v]): [string, ReactNode] => [hasKey(`pre.k.${k}`) ? t(`pre.k.${k}` as TKey) : pretty(k), Array.isArray(v) ? (v as unknown[]).join(', ') : String(v)])
    : [[t('model.pre.none'), np()]]

  const trainRows: [string, ReactNode][] = [
    [t('model.train.optimizer'), tr?.optimizer ?? np()],
    [t('model.train.loss'), tr?.loss ?? np()],
    [t('model.train.batch'), integer(tr?.batch_size)],
    [t('model.train.epochs'), tr ? t('model.train.epochsVal', { run: integer(tr.epochs_run), cfg: integer(tr.epochs_configured), stop: tr.early_stopped ? t('model.train.stopped') : '' }) : np()],
    [t('model.train.best'), tr ? t('model.train.bestVal', { e: integer(tr.best_epoch), p: percent(tr.best_val_accuracy) }) : np()],
    ...(num(tr?.head_lr) !== undefined ? [[t('model.train.lr'), `${num(tr?.head_lr)} / ${num(tr?.backbone_lr)}`] as [string, ReactNode]] : []),
    ...(num(tr?.freeze_backbone_epochs) ? [[t('model.train.freeze'), t('model.train.freezeVal', { n: integer(num(tr?.freeze_backbone_epochs)) })] as [string, ReactNode]] : []),
    ...(num(tr?.weight_decay) !== undefined ? [[t('model.train.wd'), String(num(tr?.weight_decay))] as [string, ReactNode]] : []),
    ...(num(tr?.warmup_epochs) !== undefined ? [[t('model.train.warmup'), integer(num(tr?.warmup_epochs))] as [string, ReactNode]] : []),
    ...(typeof tr?.mixed_precision === 'boolean' ? [[t('model.train.amp'), t(tr.mixed_precision ? 'model.train.yes' : 'model.train.no')] as [string, ReactNode]] : []),
    [t('model.train.sched'), tr?.scheduler ?? np()],
    [t('model.train.early'), tr?.early_stopping ?? np()],
    [t('model.train.ckpt'), tr?.checkpoint ?? np()],
    [t('model.train.split'), tr?.split ?? np()],
    [t('model.train.seed'), tr ? String(tr.seed) : np()],
    [t('model.train.hw'), tr?.device ?? np()],
    [t('model.train.time'), tr ? `${durText}${tr.duration_note ? ` (${tr.duration_note})` : ''}` : np()],
    [t('model.train.software'), softwareParts.length ? softwareParts.join(sep) : np()],
  ]

  const interp = pre?.interpolation ? ` (${String(pre.interpolation)})` : ''
  const resizeText = size
    ? (num(pre?.resize) && num(pre?.crop) && num(pre?.resize) !== num(pre?.crop)
      ? t('pipe.resize.crop', { r: integer(num(pre?.resize)), s: integer(size), interp })
      : t('pipe.resize.squash', { s: integer(size), interp, aspect: pre?.aspect_ratio ? `; ${String(pre.aspect_ratio)}` : '' }))
    : t('pipe.resize.np', { np: np() })
  const scaleText = pre?.mean ? t('pipe.scale.norm') : pre?.scaling ? String(pre.scaling) : t('pipe.scale.np', { np: np() })
  const pipeSteps: [string, string][] = [
    [t('pipe.validate.t'), t('pipe.validate.d')], [t('pipe.decode.t'), t('pipe.decode.d')], [t('pipe.resize.t'), resizeText],
    [t('pipe.scale.t'), scaleText], [t('pipe.run.t'), t('pipe.run.d')], [t('pipe.rank.t'), t('pipe.rank.d')],
  ]
  const limits: [string, string][] = [
    [t('lim.closed.t'), t('lim.closed.d', { n: integer(nCls) })],
    [t('lim.look.t'), ev?.most_confused?.length ? t('lim.look.d', { t: ev.most_confused[0].true, p: ev.most_confused[0].predicted }) : t('lim.look.d0')],
    [t('lim.size.t'), size ? t('lim.size.d', { s: integer(size) }) : t('lim.size.d0')],
    [t('lim.quality.t'), t('lim.quality.d')], [t('lim.multi.t'), t('lim.multi.d')], [t('lim.conf.t'), t('lim.conf.d')],
    [t('lim.eval.t'), t('lim.eval.d')], [t('lim.licence.t'), t('lim.licence.d')],
  ]

  return (
    <Container className="py-12 sm:py-16">
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t('model.title')}</h1>
      <p className="mt-3 max-w-2xl text-lg text-mist-600">{t('model.sub', { np: np() })}</p>

      {loading && <div className="mt-10 space-y-3"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-40 w-full" /></div>}
      {error && (
        <div className="mt-10">
          <Notice kind={error.code === 'report_not_available' ? 'warn' : 'error'} title={error.code === 'report_not_available' ? t('model.noReport.title') : t('model.err.title')}
            action={<Button variant="outline" onClick={reload}><RefreshCw className="h-4 w-4" aria-hidden /> {t('common.retry')}</Button>}>
            {errorText(t, error.code, error.message)}
          </Notice>
        </div>
      )}
      {rep?.warnings.map((w) => <div key={w} className="mt-6"><Notice kind="warn" title={t('model.warn.title')}>{w}</Notice></div>)}

      <div className="mt-10 grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
        <TocSpy items={toc} title={t('model.toc.title')} ariaLabel={t('model.toc.aria')} />
        <div className="min-w-0">
          <Block id="intro" n={1} title={t('model.sec.intro')}>
            <p className="max-w-3xl whitespace-pre-line text-lg leading-relaxed text-ink-700">{t('model.intro.body')}</p>
            <div className="flex flex-wrap items-center gap-3 text-sm text-mist-600">
              <Badge tone={rep?.status === 'complete' ? 'sage' : 'warn'}>{t('model.intro.status', { s: rep ? t(`model.status.${rep.status}`) : np() })}</Badge>
              {rep && <span>{t('model.intro.generated', { d: formatDate(rep.generated_at) })}</span>}
              {rep && rep.missing.length > 0 && <span>{t('model.intro.missing', { list: rep.missing.map((m) => (hasKey(`model.missing.${m}`) ? t(`model.missing.${m}` as TKey) : m)).join(sep) })}</span>}
            </div>
          </Block>

          <Block id="arch" n={2} title={t('model.sec.arch')}>
            <ArchitectureExplainer arch={arch} />
            <div>
              <h3 className="mb-3 font-display text-xl font-semibold">{t('model.arch.flowTitle')}</h3>
              {flow ? <ArchitectureFlow steps={flow} /> : <Notice kind="info">{t('model.arch.noDiagram', { np: np() })}</Notice>}
            </div>
            <div>
              <h3 className="mb-3 font-display text-xl font-semibold">{t('model.arch.numbersTitle')}</h3>
              <KeyValue rows={[
                [t('model.kv.arch'), mo?.arch ?? np()], [t('model.kv.framework'), mo?.framework ?? (env?.torch ? 'PyTorch' : np())],
                [t('model.kv.pretrained'), mo?.pretrained_weights ?? np()], [t('model.kv.params'), integer(mo?.num_parameters)],
                [t('model.kv.trainable'), mo?.trainable_parameters_stage1 ? t('model.kv.trainableVal', { a: integer(mo.trainable_parameters_stage1), b: integer(mo.trainable_parameters_stage2) }) : np()],
                [t('model.kv.input'), size ? t('model.kv.inputVal', { s: integer(size) }) : np()], [t('model.kv.classes'), integer(mo?.num_classes)],
              ]} />
            </div>
            <ComparisonTable current={arch} />
          </Block>

          <Block id="data" n={3} title={t('model.sec.data')}>
            <p className="max-w-3xl leading-relaxed text-ink-700">{t('model.data.intro')}</p>
            <KeyValue rows={[
              [t('model.data.classes'), integer(ds?.num_classes)], [t('model.data.total'), integer(ds?.total_images)],
              ...(['train', 'val', 'test'] as const).map((k): [string, ReactNode] => [t(`model.data.${k}`),
                ds ? `${integer(ds.splits[k].num_images)} (${percent(ds.splits[k].num_images / ds.total_images, 0)}); ${t('model.data.perBreed', { a: integer(ds.splits[k].per_class_min), b: integer(ds.splits[k].per_class_max) })}` : np()]),
              [t('model.data.split'), ds?.source ?? np()],
              ...(ds?.removed_exact_duplicates ? [[t('model.data.dup'), integer(ds.removed_exact_duplicates)] as [string, ReactNode]] : []),
            ]} />
            <Plot report={rep ?? null} name="class_distribution" alt={t('model.data.distAlt')} />
          </Block>

          <Block id="pre" n={4} title={t('model.sec.pre')}>
            <KeyValue rows={preRows} />
            <Card>
              <h3 className="font-display text-lg font-semibold">{t('model.pre.augTitle')}</h3>
              {rep?.augmentation && Object.keys(rep.augmentation).length > 0 ? (
                <ul className="mt-3 space-y-2 text-sm text-ink-700">
                  {Object.entries(rep.augmentation).map(([k, v]) => (
                    <li key={k}><span className="font-medium text-ink-900">{hasKey(`aug.k.${k}`) ? t(`aug.k.${k}` as TKey) : pretty(k)}</span>{' '}<span dir="ltr" className="text-mist-600">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span></li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-mist-600">{np()}</p>}
            </Card>
          </Block>

          <Block id="train" n={5} title={t('model.sec.train')}>
            <KeyValue rows={trainRows} />
            {tr?.stages && (
              <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {tr.stages.map((s) => (
                  <StaggerItem key={s.name}><Card className="h-full"><h3 className="font-display text-lg font-semibold">{s.name}</h3><p className="mt-1 text-sm text-mist-600">{s.note}</p>
                    <p className="mt-3 text-sm text-ink-700">{t('model.train.stageLine', { r: integer(s.epochs_run), m: integer(s.epochs_max), lr: s.learning_rate, n: integer(s.trainable_parameters) })}</p></Card></StaggerItem>
                ))}
              </Stagger>
            )}
            {rep?.history ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card><LineChart title={t('model.train.lossChart')} ariaLabel={`${t('model.train.lossChart')}, ${integer(rep.history.train_loss.length)}`} axisLabel={t('model.train.axis')} format={(v) => decimal(v, 2)} boundaries={stageBoundaries(rep.history)}
                  series={[{ name: t('model.train.legendTrain'), color: '#0B1322', values: rep.history.train_loss }, { name: t('model.train.legendVal'), color: '#E39A2D', values: rep.history.val_loss }]} /></Card>
                <Card><LineChart title={t('model.train.accChart')} ariaLabel={`${t('model.train.accChart')}, ${integer(rep.history.train_acc.length)}`} axisLabel={t('model.train.axis')} format={(v) => percent(v, 0)} boundaries={stageBoundaries(rep.history)}
                  series={[{ name: t('model.train.legendTrain'), color: '#0B1322', values: rep.history.train_acc }, { name: t('model.train.legendVal'), color: '#E39A2D', values: rep.history.val_acc }]} /></Card>
              </div>
            ) : <Notice kind="info">{t('model.train.noCurves', { np: np() })}</Notice>}
            {rep?.history && <p className="text-sm text-mist-500">{t('model.train.curveNote')}</p>}
          </Block>

          <Block id="eval" n={6} title={t('model.sec.eval')}>
            {ev ? (
              <>
                <p className="text-mist-600">{t('model.eval.measured', { n: integer(ev.num_samples) })}</p>
                <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    [t('model.eval.acc'), ev.accuracy, t('model.eval.accHint')], [t('model.eval.top3'), ev.top3_accuracy, t('model.eval.top3Hint')], [t('model.eval.top5'), ev.top5_accuracy, undefined],
                    [t('model.eval.prec'), ev.macro_precision, t('model.eval.precHint')], [t('model.eval.rec'), ev.macro_recall, undefined], [t('model.eval.f1'), ev.macro_f1, undefined],
                  ].map(([label, v, hint]) => (
                    <StaggerItem key={String(label)}><StatTile label={String(label)} value={percent(v as number | undefined)} hint={hint as string | undefined} count={typeof v === 'number' ? { value: v, format: (n) => percent(n) } : undefined} /></StaggerItem>
                  ))}
                </Stagger>
                {ev.matches_notebook && (
                  <Notice kind={ev.matches_notebook.consistent ? 'success' : 'warn'} title={ev.matches_notebook.consistent ? t('model.eval.match.ok') : t('model.eval.match.bad')}>
                    {t('model.eval.match.body', { a: percent(ev.matches_notebook.recomputed_accuracy, 2), b: percent(ev.matches_notebook.notebook_accuracy, 2), n: integer(ev.matches_notebook.difference_in_images) })}
                  </Notice>
                )}
              </>
            ) : (
              <>
                <Notice kind="warn" title={t('model.eval.none.title')}>{t('model.eval.none.body')}</Notice>
                {nb && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatTile label={t('model.eval.nb.acc')} value={percent(nb.final_test_accuracy, 2)} hint={t('model.eval.nb.hint', { n: integer(nb.num_samples) })} />
                    <StatTile label={t('model.eval.nb.f1')} value={decimal(nb.macro_f1, 2)} />
                    <StatTile label={t('model.eval.nb.rec')} value={decimal(nb.macro_recall, 2)} />
                  </div>
                )}
              </>
            )}
            {audit && audit.test_images_with_copy_in_train_or_val > 0 && (
              <Notice kind="warn" title={t('model.eval.audit.title')}>
                {t('model.eval.audit.body', { k: integer(audit.test_images_with_copy_in_train_or_val), n: integer(audit.test_images), r: integer(audit.redundant_files_in_dataset), m: integer(audit.test_images_excluding_duplicates), a: percent(audit.test_accuracy_excluding_duplicates), all: percent(audit.test_accuracy_all) })}
              </Notice>
            )}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div><h3 className="mb-3 font-display text-lg font-semibold">{t('model.eval.cm')}</h3><Plot report={rep ?? null} name="confusion_matrix" alt={t('model.eval.cmAlt')} /></div>
              <div><h3 className="mb-3 font-display text-lg font-semibold">{t('model.eval.weak')}</h3><Plot report={rep ?? null} name="per_class_f1" alt={t('model.eval.weakAlt')} /></div>
            </div>
            {ev && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card><h3 className="font-display font-semibold">{t('model.eval.best')}</h3><ul className="mt-3 space-y-1.5 text-sm">{best.map((c) => <li key={c.class_id} className="flex justify-between gap-3"><span>{c.breed}</span><span className="tabular-nums text-mist-600">{decimal(c.f1)}</span></li>)}</ul></Card>
                <Card><h3 className="font-display font-semibold">{t('model.eval.low')}</h3><ul className="mt-3 space-y-1.5 text-sm">{worst.map((c) => <li key={c.class_id} className="flex justify-between gap-3"><span>{c.breed}</span><span className="tabular-nums text-mist-600">{decimal(c.f1)}</span></li>)}</ul></Card>
                <Card><h3 className="font-display font-semibold">{t('model.eval.confused')}</h3><ul className="mt-3 space-y-1.5 text-sm">{ev.most_confused.slice(0, 5).map((c) => <li key={`${c.true}-${c.predicted}`}>{t('model.eval.readAs', { t: c.true, p: c.predicted, n: integer(c.count) })}</li>)}</ul></Card>
              </div>
            )}
          </Block>

          <Block id="pipe" n={7} title={t('model.sec.pipe')}>
            <Stagger className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {pipeSteps.map(([title, d], i) => (
                <StaggerItem key={title}><div className="h-full rounded-xl2 border border-ink-900/10 bg-cream-50 p-5 shadow-soft"><p className="font-display font-semibold"><span className="me-2 text-amber-600">{integer(i + 1)}</span>{title}</p><p className="mt-1 text-sm text-mist-600">{d}</p></div></StaggerItem>
              ))}
            </Stagger>
            <KeyValue rows={[
              [t('pipe.kv.mean'), decimal(bench?.mean_ms, 1, ` ${t('unit.ms')}`)], [t('pipe.kv.p95'), decimal(bench?.p95_ms, 1, ` ${t('unit.ms')}`)],
              [t('pipe.kv.size'), decimal(bench?.size_mb, 1, ` ${t('unit.mb')}`)], [t('pipe.kv.scope'), bench?.scope ?? np()],
            ]} />
          </Block>

          <Block id="tech" n={8} title={t('model.sec.tech')}>
            <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {([[t('tech.train'), techTrain], [t('tech.serve'), ['FastAPI', 'Uvicorn', 'ONNX Runtime', 'Pydantic', 'Pillow', 'NumPy']], [t('tech.web'), ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'React Router', 'Lucide', 'Vite']]] as [string, string[]][]).map(([title, items]) => (
                <StaggerItem key={title}><Card className="h-full"><h3 className="font-display font-semibold">{title}</h3><ul dir="ltr" className="mt-3 flex flex-wrap gap-2">{items.map((i) => <li key={i}><Badge>{i}</Badge></li>)}</ul></Card></StaggerItem>
              ))}
            </Stagger>
          </Block>

          <Block id="limits" n={9} title={t('model.sec.limits')}>
            <Stagger className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {limits.map(([title, d]) => (
                <StaggerItem key={title}><div className="h-full rounded-xl2 border border-ink-900/10 bg-cream-50 p-5 shadow-soft"><p className="font-display font-semibold">{title}</p><p className="mt-1 text-sm leading-relaxed text-mist-600">{d}</p></div></StaggerItem>
              ))}
            </Stagger>
          </Block>
        </div>
      </div>
    </Container>
  )
}
