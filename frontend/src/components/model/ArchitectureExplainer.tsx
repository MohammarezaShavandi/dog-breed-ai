import { motion, useReducedMotion } from 'framer-motion'
import { Layers, Scaling, Sparkles, Zap } from 'lucide-react'
import { CANDIDATES, EB0_STAGES, type ArchId } from '../../data/architectures'
import { useT } from '../../i18n/LanguageProvider'
import { cn, decimal, integer } from '../../utils/format'
import { Badge, Card, Reveal, Stagger, StaggerItem } from '../ui/Primitives'

/** Plain-language explanation of the network in use (bilingual). Only networks we have verified text for get one. */
export function ArchitectureExplainer({ arch }: { arch: ArchId }) {
  const t = useT()
  if (arch === 'efficientnet_b0') {
    const cards = [
      { Icon: Scaling, t: t('arch.eb0.c1.t'), d: t('arch.eb0.c1.d') },
      { Icon: Layers, t: t('arch.eb0.c2.t'), d: t('arch.eb0.c2.d') },
      { Icon: Zap, t: t('arch.eb0.c3.t'), d: t('arch.eb0.c3.d') },
      { Icon: Sparkles, t: t('arch.eb0.c4.t'), d: t('arch.eb0.c4.d') },
    ]
    return (
      <div className="space-y-6">
        <Reveal><h3 className="font-display text-xl font-semibold">{t('arch.eb0.title')}</h3><p className="mt-2 max-w-3xl leading-relaxed text-ink-700">{t('arch.eb0.lead')}</p></Reveal>
        <Stagger className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {cards.map(({ Icon, ...c }) => (
            <StaggerItem key={c.t}>
              <Card className="h-full transition-transform duration-300 hover:-translate-y-1">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-400/25 text-amber-600"><Icon className="h-5 w-5" aria-hidden /></span>
                <h4 className="mt-3 font-display font-semibold">{c.t}</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-mist-600">{c.d}</p>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal><Card className="bg-ink-950 text-cream-50"><h4 className="font-display font-semibold text-amber-400">{t('arch.eb0.why.t')}</h4><p className="mt-2 leading-relaxed text-cream-200/90">{t('arch.eb0.why.d')}</p><p className="mt-3 text-sm text-cream-200/70">{t('arch.eb0.stats')}</p></Card></Reveal>
        <StageTable />
      </div>
    )
  }
  if (arch === 'mobilenet_v2') {
    return (
      <div className="space-y-4">
        <h3 className="font-display text-xl font-semibold">{t('arch.mv2.title')}</h3>
        <p className="max-w-3xl leading-relaxed text-ink-700">{t('arch.mv2.lead')}</p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card><h4 className="font-display font-semibold">{t('arch.mv2.c1.t')}</h4><p className="mt-1.5 text-sm leading-relaxed text-mist-600">{t('arch.mv2.c1.d')}</p></Card>
          <Card><h4 className="font-display font-semibold">{t('arch.mv2.c2.t')}</h4><p className="mt-1.5 text-sm leading-relaxed text-mist-600">{t('arch.mv2.c2.d')}</p></Card>
        </div>
      </div>
    )
  }
  return <Card><h3 className="font-display text-lg font-semibold">{t('arch.generic.title')}</h3><p className="mt-1.5 text-mist-600">{t('arch.generic.body')}</p></Card>
}

function StageTable() {
  const t = useT()
  const reduce = useReducedMotion()
  return (
    <Reveal>
      <h4 className="font-display text-lg font-semibold">{t('arch.eb0.stages.title')}</h4>
      <div className="mt-3 overflow-x-auto rounded-xl2 border border-ink-900/10 bg-cream-50 shadow-soft">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-ink-900/5 text-start text-mist-600">
            <tr>{['stage', 'op', 'res', 'ch', 'layers'].map((k) => <th key={k} scope="col" className="px-4 py-3 text-start font-medium">{t(`arch.stages.${k}` as 'arch.stages.stage')}</th>)}</tr>
          </thead>
          <tbody dir="ltr" className="[&_td]:px-4 [&_td]:py-2.5">
            {EB0_STAGES.map((s, i) => (
              <tr key={s.stage} className="border-t border-ink-900/10">
                <td className="font-medium">{integer(s.stage)}</td>
                <td>{s.op || t('arch.stages.head')}</td>
                <td className="tabular-nums text-mist-600">{s.res}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <span className="w-12 tabular-nums">{integer(s.ch)}</span>
                    <span className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-900/10">
                      <motion.span className="block h-full origin-left rounded-full bg-amber-500" style={{ width: `${(s.ch / 1280) * 100}%` }}
                        initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.06 }} />
                    </span>
                  </div>
                </td>
                <td className="tabular-nums">{integer(s.layers)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-mist-500">{t('arch.eb0.stages.note')}</p>
    </Reveal>
  )
}

export function ComparisonTable({ current }: { current: ArchId }) {
  const t = useT()
  return (
    <Reveal>
      <h3 className="font-display text-xl font-semibold">{t('cmp.title')}</h3>
      <p className="mt-1.5 max-w-3xl text-sm text-mist-600">{t('cmp.sub')}</p>
      <div className="mt-4 overflow-x-auto rounded-xl2 border border-ink-900/10 bg-cream-50 shadow-soft">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-ink-900/5 text-mist-600">
            <tr>{(['net', 'params', 'flops', 'top1', 'size'] as const).map((k) => <th key={k} scope="col" className="px-4 py-3 text-start font-medium">{t(`cmp.col.${k}`)}</th>)}</tr>
          </thead>
          <tbody className="[&_td]:px-4 [&_td]:py-2.5">
            {CANDIDATES.map((c) => {
              const on = c.id === 'efficientnet_b0' && current === 'efficientnet_b0'
              return (
                <tr key={c.id} className={cn('border-t border-ink-900/10', on && 'bg-amber-400/15')}>
                  <td className="font-medium"><span dir="ltr">{c.name}</span> {on && <Badge tone="amber">{t('cmp.inUse')}</Badge>}</td>
                  <td className="tabular-nums">{decimal(c.params, 1, ` ${t('cmp.millions')}`)}</td>
                  <td className="tabular-nums">{c.flops === null ? t('cmp.na') : decimal(c.flops, 2)}</td>
                  <td className="tabular-nums">{decimal(c.top1, 2, t('cmp.pct'))}</td>
                  <td className="tabular-nums">{`≈ ${integer(c.mb)} ${t('unit.mb')}`}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Reveal>
  )
}

