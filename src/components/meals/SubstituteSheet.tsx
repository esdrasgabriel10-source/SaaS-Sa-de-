import { useMemo } from 'react'
import type { PlannedMeal } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { getCoverageToday, getPatientState } from '@/state/selectors'
import { Sheet } from '@/components/ui/Sheet'
import { Chip } from '@/components/ui/Chip'

/**
 * Context-aware substitution — alternatives are re-ranked by what today still
 * needs (protein gaps, appetite, effort), not by calorie equivalence.
 */

export function SubstituteSheet({
  open,
  meal,
  onClose,
}: {
  open: boolean
  meal: PlannedMeal | null
  onClose: () => void
}) {
  const db = useDb()
  const logMeal = useAppStore((s) => s.logMeal)
  const state = useMemo(() => getPatientState(db), [db])
  const coverage = useMemo(() => getCoverageToday(db), [db])

  if (!meal) return null

  const proteinNeeded =
    coverage.categories.find((c) => c.key === 'proteina')?.level !== 'presente'
  const reduced = state.appetiteMode !== 'normal'

  const ranked = [...meal.alternatives].sort((a, b) => {
    let sa = 0
    let sb = 0
    if (proteinNeeded) {
      sa += a.tags.includes('proteina') ? 2 : 0
      sb += b.tags.includes('proteina') ? 2 : 0
    }
    if (reduced) {
      sa += a.effort === 'minimo' ? 2 : a.effort === 'leve' ? 1 : 0
      sb += b.effort === 'minimo' ? 2 : b.effort === 'leve' ? 1 : 0
    }
    return sb - sa
  })

  const contextNote = proteinNeeded
    ? 'Como a proteína apareceu menos hoje, priorizamos trocas que a mantêm presente.'
    : reduced
      ? 'Com seu apetite mais baixo, priorizamos as opções mais fáceis de preparar e consumir.'
      : 'Todas as trocas abaixo têm papel parecido no seu plano de hoje.'

  const choose = (altId: string) => {
    const alt = meal.alternatives.find((a) => a.id === altId)
    if (!alt) return
    logMeal({
      slot: meal.slot,
      items: [alt.title],
      tags: alt.tags,
      method: 'manual',
      status: 'comido_outro',
      completion: 'quase_tudo',
      note: `Troca escolhida no lugar de: ${meal.title}`,
    })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Quero trocar">
      <p className="mb-3 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800">{contextNote}</p>
      <div className="space-y-2.5">
        {ranked.map((alt) => (
          <button
            key={alt.id}
            onClick={() => choose(alt.id)}
            className="w-full rounded-xl2 border border-sage-200 bg-white p-4 text-left transition-all hover:border-brand-400 hover:shadow-soft"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-ink-900">{alt.title}</p>
              <Chip tone={alt.effort === 'minimo' ? 'brand' : 'sage'}>
                {alt.effort === 'minimo' ? 'Sem preparo' : alt.effort === 'leve' ? 'Rápido' : 'Médio'}
              </Chip>
            </div>
            <p className="mt-0.5 text-sm text-ink-500">{alt.description}</p>
            <p className="mt-1.5 text-xs font-medium text-brand-700">{alt.reason}</p>
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs text-ink-400">
        As trocas vêm do seu plano aprovado. Para mudanças maiores, fale com sua nutricionista.
      </p>
    </Sheet>
  )
}
