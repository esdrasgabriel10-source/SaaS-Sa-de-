import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/lib/cn'

const fieldClasses =
  'w-full rounded-xl border border-sage-200 bg-white px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 transition-colors'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(fieldClasses, className)} {...props} />
  },
)

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(fieldClasses, 'min-h-24 resize-y', className)} {...props} />
  },
)

export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string
  hint?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink-700">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-ink-400">{hint}</p>}
    </div>
  )
}

/** Selectable option cards (radio/checkbox semantics via aria-pressed buttons) */
export function OptionCards<T extends string>({
  options,
  value,
  onChange,
  multi = false,
  columns = 1,
}: {
  options: { value: T; label: string; description?: string; emoji?: string }[]
  value: T[]
  onChange: (next: T[]) => void
  multi?: boolean
  columns?: 1 | 2
}) {
  const groupId = useId()
  const toggle = (v: T) => {
    if (multi) {
      onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
    } else {
      onChange([v])
    }
  }
  return (
    <div
      role="group"
      aria-labelledby={groupId}
      className={cn('grid gap-2', columns === 2 && 'grid-cols-2')}
    >
      {options.map((opt) => {
        const selected = value.includes(opt.value)
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(opt.value)}
            className={cn(
              'flex items-start gap-3 rounded-xl2 border px-4 py-3 text-left transition-all',
              selected
                ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                : 'border-sage-200 bg-white hover:border-brand-300',
            )}
          >
            {opt.emoji && (
              <span className="text-xl leading-6" aria-hidden>
                {opt.emoji}
              </span>
            )}
            <span className="min-w-0">
              <span className={cn('block text-sm font-semibold', selected ? 'text-brand-800' : 'text-ink-900')}>
                {opt.label}
              </span>
              {opt.description && (
                <span className="mt-0.5 block text-xs text-ink-500">{opt.description}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
