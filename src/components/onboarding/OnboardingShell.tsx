import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'

/**
 * Full-screen standalone layout for the onboarding flow: warm ambient
 * gradient, thin progress bar with percentage and a back affordance.
 * No app shell — this is the very first thing a person sees.
 */
export function OnboardingShell({
  progressPct,
  showBack,
  onBack,
  children,
}: {
  /** 0–100 */
  progressPct: number
  showBack: boolean
  onBack: () => void
  children: ReactNode
}) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-mist">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-brand-100/70 via-sage-50/50 to-transparent"
      />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-8 pt-5">
        <header className="flex items-center gap-3">
          {showBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Voltar para a pergunta anterior"
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-sage-200 bg-white text-ink-500 shadow-soft transition-colors hover:border-brand-300 hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-200"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
          ) : (
            <span className="size-9 shrink-0" aria-hidden />
          )}
          <div
            role="progressbar"
            aria-label="Progresso das perguntas"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-sage-100"
          >
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-500 ease-out"
              style={{ width: `${Math.max(progressPct, 2)}%` }}
            />
          </div>
          <span className="w-9 shrink-0 text-right text-[11px] font-bold tabular-nums text-ink-400">
            {progressPct}%
          </span>
        </header>
        <main className="flex flex-1 flex-col pt-8">{children}</main>
      </div>
    </div>
  )
}
