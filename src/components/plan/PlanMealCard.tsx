import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, Lock, RefreshCw } from 'lucide-react'
import type { PlannedMeal } from '@/domain/types'
import { slotLabel } from '@/domain/engine/patientState'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { MealVisualPlate } from '@/components/ui/Display'
import { EFFORT_RANK, TAG_LABEL } from './labels'

/**
 * Plan meal card — the "reference" view of a planned meal: reason, tags,
 * quick substitutions and recipe link. In simplified mode it collapses to the
 * light variant (or the lowest-effort alternative) for busy days.
 */

export interface PlanMealCardProps {
  meal: PlannedMeal
  locked: boolean
  simplified: boolean
}

export function PlanMealCard({ meal, locked, simplified }: PlanMealCardProps) {
  const easiestAlternative = [...meal.alternatives].sort(
    (a, b) => EFFORT_RANK[a.effort] - EFFORT_RANK[b.effort],
  )[0]

  const simple = simplified
    ? meal.lightVariant
      ? {
          title: meal.lightVariant.title,
          description: meal.lightVariant.description,
          portionHint: meal.lightVariant.portionHint,
        }
      : easiestAlternative
        ? {
            title: easiestAlternative.title,
            description: easiestAlternative.description,
            portionHint: undefined,
          }
        : null
    : null

  const lockedBadge = locked && (
    <Chip tone="sage" className="shrink-0">
      <Lock className="size-3" aria-hidden />
      Fixado pela nutricionista
    </Chip>
  )

  if (simplified) {
    const title = simple?.title ?? meal.title
    const description = simple?.description ?? meal.description
    return (
      <Card className="overflow-hidden">
        <div className="flex gap-3.5 p-4">
          <MealVisualPlate emojis={[meal.emoji]} tone={meal.slot === 'jantar' ? 2 : 0} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                {slotLabel(meal.slot)} · {meal.time}
              </p>
              {lockedBadge}
            </div>
            <h3 className="mt-0.5 text-[15px] font-bold leading-snug text-ink-900">{title}</h3>
            <p className="mt-1 text-[13px] text-ink-500">{description}</p>
            {simple?.portionHint && (
              <p className="mt-1 text-xs font-semibold text-brand-700">{simple.portionHint}</p>
            )}
            {simple && simple.title !== meal.title && (
              <p className="mt-1.5 text-xs text-ink-400">No plano completo: {meal.title}</p>
            )}
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex gap-3.5 p-4">
        <MealVisualPlate emojis={[meal.emoji]} tone={meal.slot === 'jantar' ? 2 : 0} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
              {slotLabel(meal.slot)} · {meal.time}
            </p>
            {lockedBadge}
          </div>
          <h3 className="mt-0.5 text-[15px] font-bold leading-snug text-ink-900">{meal.title}</h3>
          <p className="mt-1 text-[13px] text-ink-500">{meal.description}</p>
          <p className="mt-1 text-xs font-semibold text-brand-700">{meal.portionHint}</p>
          {meal.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {meal.tags.map((tag) => (
                <Chip key={tag} tone="plain" className="px-2 py-0 text-[11px]">
                  {TAG_LABEL[tag]}
                </Chip>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mx-4 mb-3 rounded-xl bg-sage-50 px-3.5 py-2.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-400">
          Por que essa refeição
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-700">{meal.reason}</p>
      </div>

      {meal.alternatives.length > 0 && (
        <div className="border-t border-sage-100 px-4 py-3">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-400">
            Substituições rápidas
          </p>
          <ul className="mt-2 space-y-2">
            {meal.alternatives.map((alt) => (
              <li key={alt.id} className="flex items-start gap-2.5">
                <RefreshCw className="mt-0.5 size-3.5 shrink-0 text-brand-600" aria-hidden />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink-900">{alt.title}</p>
                  <p className="text-xs text-ink-500">{alt.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {meal.recipeId && (
        <Link
          to={`/app/receitas/${meal.recipeId}`}
          className="flex items-center justify-between border-t border-sage-100 px-4 py-3 text-sm font-bold text-brand-700 transition-colors hover:bg-brand-50/60"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen className="size-4" aria-hidden />
            Ver receita passo a passo
          </span>
          <ArrowUpRight className="size-4 text-ink-300" aria-hidden />
        </Link>
      )}
    </Card>
  )
}
