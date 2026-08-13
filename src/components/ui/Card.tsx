import { type HTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/cn'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'paper' | 'sage' | 'brand' | 'warm'
  interactive?: boolean
}

const TONES = {
  paper: 'bg-white border-sage-200/70',
  sage: 'bg-sage-50 border-sage-200/60',
  brand: 'bg-brand-50 border-brand-100',
  warm: 'bg-warm-50 border-warm-100',
} as const

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { tone = 'paper', interactive, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-xl2 border shadow-soft',
        TONES[tone],
        interactive && 'transition-shadow duration-150 hover:shadow-lift cursor-pointer',
        className,
      )}
      {...props}
    />
  )
})
