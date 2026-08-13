import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'warm' | 'danger'
type Size = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  full?: boolean
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 shadow-soft disabled:bg-ink-300',
  secondary:
    'bg-white text-brand-700 border border-brand-200 hover:border-brand-400 hover:bg-brand-50 disabled:text-ink-300',
  soft: 'bg-brand-50 text-brand-800 hover:bg-brand-100 disabled:text-ink-300',
  ghost: 'bg-transparent text-ink-700 hover:bg-sage-100 disabled:text-ink-300',
  warm: 'bg-warm-100 text-warm-700 hover:bg-warm-100/70 disabled:text-ink-300',
  danger: 'bg-serious-50 text-serious-700 hover:bg-serious-50/70 disabled:text-ink-300',
}

const SIZES: Record<Size, string> = {
  sm: 'text-sm px-3.5 py-2 gap-1.5 rounded-xl',
  md: 'text-sm px-5 py-2.5 gap-2 rounded-xl',
  lg: 'text-base px-6 py-3.5 gap-2 rounded-2xl',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', full, className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-colors duration-150 select-none',
        'disabled:cursor-not-allowed',
        VARIANTS[variant],
        SIZES[size],
        full && 'w-full',
        className,
      )}
      {...props}
    />
  )
})
