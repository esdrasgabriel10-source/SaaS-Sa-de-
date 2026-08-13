import { useId, useState } from 'react'
import { cn } from '@/lib/cn'
import { formatShort } from '@/lib/dates'

/**
 * Editorial mini-charts, hand-rolled SVG.
 * Single teal series per chart (no legend needed), thin marks with rounded
 * data ends, recessive grid, text in ink tokens, per-mark hover tooltips.
 */

export interface SeriesPoint {
  date: string
  value: number | null
}

const CHART = {
  height: 96,
  barRadius: 4,
  teal: 'var(--color-brand-600)',
  tealSoft: 'var(--color-brand-200)',
  grid: 'var(--color-sage-200)',
}

function Tooltip({ label, value }: { label: string; value: string }) {
  return (
    <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs text-white shadow-lift">
      <span className="font-semibold">{value}</span>
      <span className="text-white/70"> · {label}</span>
    </div>
  )
}

/**
 * Bar trend for 0..1 ratios (meal completion, hydration) — 14 days.
 */
export function RatioBars({
  data,
  ariaLabel,
  formatValue,
}: {
  data: SeriesPoint[]
  ariaLabel: string
  formatValue: (v: number) => string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const id = useId()
  return (
    <div role="img" aria-label={ariaLabel} className="relative">
      <div className="flex items-end justify-between gap-[3px]" style={{ height: CHART.height }}>
        {data.map((p, i) => {
          const h = p.value === null ? 0 : Math.max(0.08, p.value)
          return (
            <div
              key={p.date}
              className="relative flex h-full flex-1 items-end"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              {hover === i && p.value !== null && (
                <Tooltip label={formatShort(p.date)} value={formatValue(p.value)} />
              )}
              {p.value === null ? (
                <div
                  className="w-full rounded-full"
                  style={{ height: 3, background: CHART.grid }}
                  aria-hidden
                />
              ) : (
                <div
                  className="w-full transition-colors"
                  style={{
                    height: `${h * 100}%`,
                    background: hover === i ? 'var(--color-brand-700)' : CHART.teal,
                    borderRadius: `${CHART.barRadius}px ${CHART.barRadius}px 2px 2px`,
                  }}
                  aria-hidden
                />
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-medium text-ink-400" aria-hidden>
        <span>{formatShort(data[0]?.date ?? '')}</span>
        <span id={id}>Hoje</span>
      </div>
    </div>
  )
}

/**
 * Dot strip for ordinal levels (appetite 0–3) — reads as an editorial timeline.
 */
export function LevelDots({
  data,
  levels,
  ariaLabel,
}: {
  data: SeriesPoint[]
  levels: string[]
  ariaLabel: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const max = levels.length - 1
  return (
    <div role="img" aria-label={ariaLabel} className="relative">
      <div className="relative" style={{ height: CHART.height }}>
        {/* recessive grid lines */}
        {levels.map((_, li) => (
          <div
            key={li}
            aria-hidden
            className="absolute inset-x-0"
            style={{
              bottom: `${(li / max) * 82 + 9}%`,
              height: 1,
              background: CHART.grid,
              opacity: 0.6,
            }}
          />
        ))}
        <div className="absolute inset-0 flex items-stretch justify-between">
          {data.map((p, i) => (
            <div
              key={p.date}
              className="relative flex flex-1 items-end justify-center"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              {hover === i && p.value !== null && (
                <Tooltip label={formatShort(p.date)} value={levels[p.value] ?? ''} />
              )}
              {p.value !== null && (
                <span
                  aria-hidden
                  className="absolute rounded-full transition-transform"
                  style={{
                    bottom: `calc(${(p.value / max) * 82 + 9}% - 5px)`,
                    width: 10,
                    height: 10,
                    background: p.value <= 1 ? 'var(--color-warm-500)' : CHART.teal,
                    transform: hover === i ? 'scale(1.3)' : undefined,
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-medium text-ink-400" aria-hidden>
        <span>{levels[0]}</span>
        <span>{levels[max]}</span>
      </div>
    </div>
  )
}

/** compact stat tile */
export function StatTile({
  label,
  value,
  hint,
  className,
}: {
  label: string
  value: string
  hint?: string
  className?: string
}) {
  return (
    <div className={cn('rounded-xl2 border border-sage-200/70 bg-white p-4 shadow-soft', className)}>
      <p className="text-xs font-semibold text-ink-400">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-500">{hint}</p>}
    </div>
  )
}

export function TrendChip({ trend }: { trend: 'melhorando' | 'estavel' | 'oscilando' | 'reduzindo' }) {
  const map = {
    melhorando: { label: 'Melhorando', cls: 'bg-brand-100 text-brand-800' },
    estavel: { label: 'Estável', cls: 'bg-sage-100 text-ink-700' },
    oscilando: { label: 'Oscilando', cls: 'bg-warm-100 text-warm-700' },
    reduzindo: { label: 'Em queda', cls: 'bg-warm-100 text-warm-700' },
  } as const
  const t = map[trend]
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold', t.cls)}>
      {t.label}
    </span>
  )
}
