import { motion, useReducedMotion } from 'framer-motion'

interface Series { name: string; color: string; values: number[] }

const W = 560
const H = 250
const M = { l: 52, r: 16, t: 18, b: 36 }

/** Dependency-free SVG line chart for training curves. The lines draw themselves when scrolled into view. `boundaries` marks the
 *  epoch count after which a new stage starts. Charts stay left-to-right in Persian: time and numbers run the same way. */
export function LineChart({
  title, series, format, boundaries = [], axisLabel, ariaLabel,
}: { title: string; series: Series[]; format: (v: number) => string; boundaries?: number[]; axisLabel: string; ariaLabel: string }) {
  const reduce = useReducedMotion()
  const all = series.flatMap((s) => s.values)
  const n = Math.max(...series.map((s) => s.values.length))
  if (all.length === 0 || n === 0) return null
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const pad = (hi - lo || 1) * 0.08
  const y0 = lo - pad
  const y1 = hi + pad
  const x = (i: number) => M.l + (n === 1 ? 0 : (i / (n - 1)) * (W - M.l - M.r))
  const y = (v: number) => M.t + (1 - (v - y0) / (y1 - y0)) * (H - M.t - M.b)
  const ticks = [0, 1, 2, 3].map((k) => y0 + ((y1 - y0) * k) / 3)

  return (
    <figure dir="ltr">
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-ink-900">{title}</span>
        <span className="flex gap-4 text-mist-600">
          {series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded" style={{ background: s.color }} aria-hidden /> {s.name}
            </span>
          ))}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={ariaLabel}>
        {ticks.map((tk) => (
          <g key={tk}>
            <line x1={M.l} x2={W - M.r} y1={y(tk)} y2={y(tk)} stroke="#0B1322" strokeOpacity="0.08" />
            <text x={M.l - 8} y={y(tk) + 4} textAnchor="end" fontSize="11" fill="#6E788A">{format(tk)}</text>
          </g>
        ))}
        {boundaries.map((b) => (
          <line key={b} x1={x(b - 0.5)} x2={x(b - 0.5)} y1={M.t} y2={H - M.b} stroke="#6E788A" strokeDasharray="4 4" />
        ))}
        {series.map((s, si) => (
          <g key={s.name}>
            <motion.path
              fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"
              d={`M ${s.values.map((v, i) => `${x(i)},${y(v)}`).join(' L ')}`}
              // framer-motion's types reject pathLength here, although it is supported at runtime
              {...({ initial: reduce ? false : { pathLength: 0 }, whileInView: { pathLength: 1 } } as object)}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 1.4, delay: si * 0.2, ease: 'easeInOut' }}
            />
            {s.values.map((v, i) => (
              <motion.circle
                key={i} cx={x(i)} cy={y(v)} r="2.6" fill={s.color}
                initial={reduce ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + si * 0.2 + (i / n) * 1.1, duration: 0.2 }}
              />
            ))}
          </g>
        ))}
        {[0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
          <text key={i} x={x(i)} y={H - 12} textAnchor="middle" fontSize="11" fill="#6E788A">{i + 1}</text>
        ))}
        <text x={(M.l + W - M.r) / 2} y={H - 0.5} textAnchor="middle" fontSize="10" fill="#9AA3B2">{axisLabel}</text>
      </svg>
    </figure>
  )
}
