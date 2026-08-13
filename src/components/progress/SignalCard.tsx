import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { AttentionSignal } from '@/domain/types'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'

/**
 * Attention signal card — explainability first ("Nada muda sem explicação").
 * Every signal can be expanded to show exactly why it appeared, and the copy
 * makes clear it is an observation, never a diagnosis.
 */

const STATUS_META: Record<AttentionSignal['status'], { label: string; tone: 'warm' | 'brand' | 'sage' }> = {
  ativo: { label: 'Ativo', tone: 'warm' },
  em_acompanhamento: { label: 'Em acompanhamento', tone: 'brand' },
  resolvido: { label: 'Resolvido', tone: 'sage' },
}

const KIND_EMOJI: Record<AttentionSignal['kind'], string> = {
  apetite: '🍽️',
  refeicoes: '🥣',
  hidratacao: '💧',
  digestivo: '🫧',
  cabelo: '💇‍♀️',
  variedade: '🎨',
}

export function SignalCard({ signal }: { signal: AttentionSignal }) {
  const [open, setOpen] = useState(false)
  const status = STATUS_META[signal.status]

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warm-50 text-base"
          >
            {KIND_EMOJI[signal.kind]}
          </span>
          <p className="text-sm font-bold leading-snug text-ink-900">{signal.title}</p>
        </div>
        <Chip tone={status.tone} className="shrink-0">
          {status.label}
        </Chip>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-2.5 flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
      >
        Por que apareceu?
        <ChevronDown
          className={cn('size-3.5 transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </button>

      {open && (
        <div className="mt-2 animate-fade-in rounded-xl bg-sage-50 px-3.5 py-2.5">
          <p className="text-sm leading-relaxed text-ink-700">{signal.why}</p>
          <p className="mt-2 text-xs text-ink-400">
            Vale revisar com sua equipe — isso não é um diagnóstico.
          </p>
        </div>
      )}
    </Card>
  )
}
