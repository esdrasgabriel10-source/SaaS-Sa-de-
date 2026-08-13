import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { PlanStatus, ReviewPriority } from '@/domain/types'
import { Chip } from './Chip'

export function Avatar({
  name,
  hue,
  size = 'md',
  className,
}: {
  name: string
  hue: number
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const initials = name
    .split(' ')
    .filter((p) => p.length > 2 || /^[A-ZÀ-Ü]/.test(p))
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
  const sizes = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg' }
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white',
        sizes[size],
        className,
      )}
      style={{ background: `oklch(0.62 0.09 ${hue})` }}
    >
      {initials}
    </span>
  )
}

export function PageHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string
  subtitle?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 text-balance">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-ink-500">{subtitle}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  )
}

export function SectionTitle({
  children,
  action,
  className,
}: {
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <h2 className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">{children}</h2>
      {action}
    </div>
  )
}

export function PlanStatusBadge({ status }: { status: PlanStatus }) {
  const map: Record<PlanStatus, { label: string; tone: 'sage' | 'brand' | 'warm' }> = {
    gerado_ia: { label: 'Gerado pela IA', tone: 'sage' },
    aguardando_revisao: { label: 'Aguardando revisão', tone: 'warm' },
    revisado: { label: 'Revisado por profissional', tone: 'brand' },
    editado_apos_revisao: { label: 'Editado após revisão', tone: 'warm' },
  }
  const { label, tone } = map[status]
  return <Chip tone={tone}>{label}</Chip>
}

export function PriorityBadge({ priority }: { priority: ReviewPriority }) {
  const map: Record<ReviewPriority, { label: string; tone: 'serious' | 'warm' | 'sage' | 'brand' }> = {
    revisar_agora: { label: 'Revisar agora', tone: 'serious' },
    revisar_hoje: { label: 'Revisar hoje', tone: 'warm' },
    acompanhar: { label: 'Acompanhar', tone: 'sage' },
    estavel: { label: 'Estável', tone: 'brand' },
  }
  const { label, tone } = map[priority]
  return <Chip tone={tone}>{label}</Chip>
}

/** generated plate illustration — demo mode uses no external images */
const PLATE_TONES = [
  'from-brand-50 to-sage-100',
  'from-warm-50 to-sage-50',
  'from-sage-50 to-brand-100',
  'from-brand-100 to-sage-50',
]

export function MealVisualPlate({
  emojis,
  tone = 0,
  size = 'md',
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { emojis: string[]; tone?: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: 'size-12 text-base gap-0',
    md: 'size-16 text-xl gap-0.5',
    lg: 'h-36 w-full text-4xl gap-2',
  }
  return (
    <div
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl2 bg-gradient-to-br',
        PLATE_TONES[tone % PLATE_TONES.length],
        sizes[size],
        className,
      )}
      {...props}
    >
      <span className="flex flex-wrap items-center justify-center leading-none">
        {emojis.slice(0, size === 'sm' ? 2 : 4).map((e, i) => (
          <span key={i}>{e}</span>
        ))}
      </span>
    </div>
  )
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-ink-900/85 px-3 py-1 text-[11px] font-semibold text-white',
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-warm-500" aria-hidden />
      Protótipo — dados fictícios
    </span>
  )
}
