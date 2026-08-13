import { useNavigate } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import type { AIChatMessage, SafetyCategory } from '@/domain/types'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'

/**
 * Chat bubbles for the Nura assistant conversation.
 * User messages sit on the right in brand color; assistant messages sit on
 * the left as white cards with a Sparkles identity and an optional CTA.
 */

const SAFETY_CHIP: Partial<Record<SafetyCategory, { label: string; tone: 'warm' | 'serious' }>> = {
  urgencia_potencial: { label: 'Atenção à sua saúde', tone: 'serious' },
  decisao_medicacao: { label: 'Assunto do seu médico', tone: 'warm' },
  pedido_diagnostico: { label: 'Avaliação profissional', tone: 'warm' },
}

export function ChatBubble({ message }: { message: AIChatMessage }) {
  const navigate = useNavigate()

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-soft">
          {message.body}
        </p>
      </div>
    )
  }

  const safety = message.category ? SAFETY_CHIP[message.category] : undefined

  return (
    <div className="flex items-start gap-2.5">
      <span
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
        aria-hidden
      >
        <Sparkles className="size-4" />
      </span>
      <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-sage-200/70 bg-white px-4 py-3 shadow-soft">
        {safety && (
          <Chip tone={safety.tone} className="mb-1.5">
            {safety.label}
          </Chip>
        )}
        <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">{message.body}</p>
        {message.action && (
          <Button
            size="sm"
            variant="secondary"
            className="mt-2.5"
            onClick={() => navigate(message.action!.to)}
          >
            {message.action.label}
            <ArrowRight className="size-3.5" aria-hidden />
          </Button>
        )}
      </div>
    </div>
  )
}
