import type { ButtonHTMLAttributes, HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export function Chip({
  className,
  tone = 'sage',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: 'sage' | 'brand' | 'warm' | 'serious' | 'plain' }) {
  const tones = {
    sage: 'bg-sage-100 text-ink-700',
    brand: 'bg-brand-100 text-brand-800',
    warm: 'bg-warm-100 text-warm-700',
    serious: 'bg-serious-50 text-serious-700',
    plain: 'bg-white border border-sage-200 text-ink-700',
  } as const
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}

export function ChoiceChip({
  selected,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
        selected
          ? 'border-brand-600 bg-brand-600 text-white'
          : 'border-sage-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50',
        className,
      )}
      {...props}
    />
  )
}
