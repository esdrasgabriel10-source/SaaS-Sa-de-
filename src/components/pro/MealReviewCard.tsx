import { useId, useState } from 'react'
import { Check, MessageSquarePlus } from 'lucide-react'
import type { MealLog } from '@/domain/types'
import { slotLabel } from '@/domain/engine/patientState'
import { useAppStore } from '@/state/store'
import { formatShort } from '@/lib/dates'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { MealVisualPlate } from '@/components/ui/Display'
import { Input } from '@/components/ui/Form'
import { COMPLETION_LABEL, METHOD_LABEL, SLOT_FALLBACK_EMOJI, STATUS_LABEL } from './labels'

/**
 * One meal log in the professional review gallery: visual plate, items,
 * method/status context and an inline comment composer that the patient
 * later sees on her log.
 */
export function MealReviewCard({ log }: { log: MealLog }) {
  const addMealComment = useAppStore((s) => s.addMealComment)
  const [composing, setComposing] = useState(false)
  const [text, setText] = useState('')
  const inputId = useId()

  const skipped = log.status === 'pulado'
  const submit = () => {
    const body = text.trim()
    if (!body) return
    addMealComment(log.id, body)
    setText('')
    setComposing(false)
  }

  return (
    <Card className="flex h-full flex-col p-4">
      <div className="flex gap-3">
        <MealVisualPlate
          emojis={log.visual?.emojis ?? [SLOT_FALLBACK_EMOJI[log.slot]]}
          tone={log.visual?.tone ?? 0}
          size="sm"
          className={skipped ? 'opacity-50 grayscale' : undefined}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
            {slotLabel(log.slot)} · {formatShort(log.date)} · {log.time}
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-ink-900">
            {skipped ? 'Refeição não realizada' : log.items.join(', ')}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Chip tone="plain">{METHOD_LABEL[log.method]}</Chip>
        <Chip tone={skipped ? 'warm' : 'sage'}>
          {log.completion ? COMPLETION_LABEL[log.completion] : STATUS_LABEL[log.status]}
        </Chip>
        {log.method === 'foto' && log.aiDetected && (
          <Chip tone="brand">
            <Check className="size-3" aria-hidden />
            {log.aiConfirmed ? 'IA detectou · confirmado pela paciente' : 'IA detectou · estimativa'}
          </Chip>
        )}
      </div>

      {log.note && <p className="mt-2 text-xs italic text-ink-500">“{log.note}” — Ana</p>}

      <div className="mt-auto pt-3">
        {log.professionalComment ? (
          <div className="rounded-xl bg-brand-50 px-3.5 py-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
              Comentário da nutricionista
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-700">{log.professionalComment}</p>
            <p className="mt-1 text-[11px] text-ink-400">Dra. Marina Costa</p>
          </div>
        ) : composing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
            className="space-y-2"
          >
            <label htmlFor={inputId} className="sr-only">
              Comentário para a paciente
            </label>
            <Input
              id={inputId}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Um comentário gentil que a Ana verá neste registro…"
              autoFocus
            />
            <div className="flex gap-2">
              <Button size="sm" type="submit" disabled={!text.trim()}>
                Enviar comentário
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setComposing(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setComposing(true)}>
            <MessageSquarePlus className="size-3.5" aria-hidden /> Comentar
          </Button>
        )}
      </div>
    </Card>
  )
}
