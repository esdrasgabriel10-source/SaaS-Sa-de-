import { useId } from 'react'
import { Lock, LockOpen, RotateCcw, Sparkles } from 'lucide-react'
import type { PlannedMeal } from '@/domain/types'
import { slotLabel } from '@/domain/engine/patientState'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Field, Input, Textarea } from '@/components/ui/Form'

/**
 * Per-meal editor for the plan builder. Locked meals cannot be edited nor
 * receive AI suggestions — locks sit above both the professional draft and
 * the AI in the approval hierarchy.
 */
export function DraftMealCard({
  meal,
  base,
  locked,
  suggestionApplied,
  onPatch,
  onToggleLock,
  onSuggest,
  onRestore,
}: {
  meal: PlannedMeal
  base?: PlannedMeal
  locked: boolean
  suggestionApplied: boolean
  onPatch: (patch: Partial<PlannedMeal>) => void
  onToggleLock: () => void
  onSuggest: () => void
  onRestore: () => void
}) {
  const uid = useId()
  const changed =
    !!base &&
    (base.title !== meal.title ||
      base.description !== meal.description ||
      base.portionHint !== meal.portionHint ||
      base.reason !== meal.reason)
  const hasSuggestion = !!meal.lightVariant || meal.alternatives.length > 0

  return (
    <Card className={cn('p-5', locked && 'bg-sage-50/60')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xl" aria-hidden>
            {meal.emoji}
          </span>
          <p className="text-sm font-extrabold uppercase tracking-wider text-ink-700">
            {slotLabel(meal.slot)} · {meal.time}
          </p>
          {locked && (
            <Chip tone="sage">
              <span aria-hidden>🔒</span> Travada
            </Chip>
          )}
          {!locked && changed && <Chip tone="brand">Ajustada neste rascunho</Chip>}
          {!locked && suggestionApplied && (
            <Chip tone="warm">Sugestão da IA aplicada — revise antes de aprovar</Chip>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {changed && !locked && (
            <Button size="sm" variant="ghost" onClick={onRestore}>
              <RotateCcw className="size-3.5" aria-hidden /> Restaurar original
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={onToggleLock}
            aria-pressed={locked}
            aria-label={locked ? `Destravar ${slotLabel(meal.slot)}` : `Travar ${slotLabel(meal.slot)}`}
          >
            {locked ? (
              <>
                <LockOpen className="size-3.5" aria-hidden /> Destravar
              </>
            ) : (
              <>
                <Lock className="size-3.5" aria-hidden /> Travar
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Título" htmlFor={`${uid}-title`}>
          <Input
            id={`${uid}-title`}
            value={meal.title}
            disabled={locked}
            onChange={(e) => onPatch({ title: e.target.value })}
            className="disabled:bg-sage-50 disabled:text-ink-400"
          />
        </Field>
        <Field label="Porção (medidas caseiras)" htmlFor={`${uid}-portion`}>
          <Input
            id={`${uid}-portion`}
            value={meal.portionHint}
            disabled={locked}
            onChange={(e) => onPatch({ portionHint: e.target.value })}
            className="disabled:bg-sage-50 disabled:text-ink-400"
          />
        </Field>
        <Field label="Descrição" htmlFor={`${uid}-desc`}>
          <Textarea
            id={`${uid}-desc`}
            value={meal.description}
            disabled={locked}
            onChange={(e) => onPatch({ description: e.target.value })}
            className="min-h-20 disabled:bg-sage-50 disabled:text-ink-400"
          />
        </Field>
        <Field
          label="Por que essa refeição"
          hint="A paciente pode ver essa explicação — escreva para ela."
          htmlFor={`${uid}-reason`}
        >
          <Textarea
            id={`${uid}-reason`}
            value={meal.reason}
            disabled={locked}
            onChange={(e) => onPatch({ reason: e.target.value })}
            className="min-h-20 disabled:bg-sage-50 disabled:text-ink-400"
          />
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="soft" onClick={onSuggest} disabled={locked || !hasSuggestion}>
          <Sparkles className="size-3.5" aria-hidden /> Sugestão da IA
        </Button>
        <p className="text-xs text-ink-400">
          {locked
            ? 'Refeição travada: nem a IA nem o rascunho alteram este item.'
            : meal.lightVariant
              ? `A IA sugere a versão leve: “${meal.lightVariant.title}”.`
              : meal.alternatives[0]
                ? `A IA sugere a alternativa: “${meal.alternatives[0].title}”.`
                : 'Sem sugestão disponível para este item.'}
        </p>
      </div>
    </Card>
  )
}
