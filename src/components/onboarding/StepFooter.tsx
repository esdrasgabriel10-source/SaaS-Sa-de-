import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'

/** Primary continue action with an optional low-emphasis skip underneath. */
export function StepFooter({
  label = 'Continuar',
  disabled,
  onContinue,
  onSkip,
  skipLabel = 'Pular esta etapa',
  hint,
}: {
  label?: string
  disabled?: boolean
  onContinue: () => void
  onSkip?: () => void
  skipLabel?: string
  hint?: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      {hint && <p className="pb-1 text-center text-xs text-ink-400">{hint}</p>}
      <Button size="lg" full disabled={disabled} onClick={onContinue}>
        {label}
      </Button>
      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-400 transition-colors hover:text-ink-700 focus:outline-none focus:ring-2 focus:ring-brand-200"
        >
          {skipLabel}
        </button>
      )}
    </div>
  )
}
