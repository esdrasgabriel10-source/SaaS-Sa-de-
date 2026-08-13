import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, NotebookPen, ShieldCheck, Trash2 } from 'lucide-react'
import type { PlannedMeal } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { getActivePlan } from '@/state/selectors'
import { slotLabel } from '@/domain/engine/patientState'
import { formatDateTime } from '@/lib/dates'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { Field, Input, Textarea } from '@/components/ui/Form'
import { PageHeader, PlanStatusBadge, SectionTitle } from '@/components/ui/Display'
import { DraftMealCard } from '@/components/pro/DraftMealCard'

/**
 * Human-in-the-loop plan builder for Ana. The AI only assists per meal
 * (deterministic suggestions); nothing reaches the patient until the
 * professional approves. Locked meals sit above everything else.
 */

function buildChangeSummary(draftMeals: PlannedMeal[], baseMeals: PlannedMeal[]): string[] {
  const summary: string[] = []
  for (const meal of draftMeals) {
    const base = baseMeals.find((b) => b.id === meal.id)
    if (!base) continue
    if (base.title !== meal.title) {
      summary.push(`${slotLabel(meal.slot)}: ${base.title} → ${meal.title}`)
      continue
    }
    const changed: string[] = []
    if (base.description !== meal.description) changed.push('descrição')
    if (base.portionHint !== meal.portionHint) changed.push('porção')
    if (base.reason !== meal.reason) changed.push('justificativa')
    if (changed.length > 0) {
      summary.push(`${slotLabel(meal.slot)}: ${changed.join(', ')} ajustada${changed.length > 1 ? 's' : ''}`)
    }
  }
  return summary
}

export default function ProPlanoBuilderPage() {
  const db = useDb()
  const draft = useAppStore((s) => s.draftPlan)
  const startDraftPlan = useAppStore((s) => s.startDraftPlan)
  const updateDraftMeal = useAppStore((s) => s.updateDraftMeal)
  const toggleDraftLock = useAppStore((s) => s.toggleDraftLock)
  const setDraftMeta = useAppStore((s) => s.setDraftMeta)
  const discardDraft = useAppStore((s) => s.discardDraft)
  const approveDraftPlan = useAppStore((s) => s.approveDraftPlan)

  const activePlan = useMemo(() => getActivePlan(db), [db])
  const [publishedVersion, setPublishedVersion] = useState<number | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [suggestedIds, setSuggestedIds] = useState<string[]>([])

  const changeSummary = useMemo(
    () => (draft ? buildChangeSummary(draft.meals, activePlan.meals) : []),
    [draft, activePlan.meals],
  )

  const startDraft = () => {
    startDraftPlan({
      meals: structuredClone(activePlan.meals),
      changeSummary: [],
      changeReason: '',
      baseVersion: activePlan.version,
      lockedMealIds: [...activePlan.lockedMealIds],
      professionalNote: '',
    })
    setPublishedVersion(null)
    setSuggestedIds([])
  }

  const applySuggestion = (meal: PlannedMeal) => {
    if (meal.lightVariant) {
      updateDraftMeal(meal.id, {
        title: meal.lightVariant.title,
        description: meal.lightVariant.description,
        portionHint: meal.lightVariant.portionHint,
      })
    } else if (meal.alternatives[0]) {
      const alt = meal.alternatives[0]
      updateDraftMeal(meal.id, {
        title: alt.title,
        description: alt.description,
        reason: alt.reason,
        tags: alt.tags,
        effort: alt.effort,
      })
    }
    setSuggestedIds((prev) => (prev.includes(meal.id) ? prev : [...prev, meal.id]))
  }

  const restoreMeal = (mealId: string) => {
    const base = activePlan.meals.find((m) => m.id === mealId)
    if (!base) return
    updateDraftMeal(mealId, {
      title: base.title,
      description: base.description,
      portionHint: base.portionHint,
      reason: base.reason,
      tags: base.tags,
      effort: base.effort,
    })
    setSuggestedIds((prev) => prev.filter((id) => id !== mealId))
  }

  const approve = () => {
    if (!draft) return
    const version = draft.baseVersion + 1
    startDraftPlan({ ...draft, changeSummary: buildChangeSummary(draft.meals, activePlan.meals) })
    approveDraftPlan()
    setPublishedVersion(version)
    setSuggestedIds([])
  }

  const needsReason = changeSummary.length > 0 && !draft?.changeReason.trim()

  // ---------------------------------------------------------------------
  // Success state (just published)
  // ---------------------------------------------------------------------
  if (!draft && publishedVersion !== null) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card tone="brand" className="p-8 text-center animate-pop">
          <CheckCircle2 className="mx-auto size-12 text-brand-600" aria-hidden />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-900">
            Plano v{publishedVersion} publicado
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-700">
            A paciente já vê o selo “Revisado por Dra. Marina Costa”, o que mudou e o porquê — nada
            muda sem explicação.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Button onClick={() => setPublishedVersion(null)}>Voltar aos planos</Button>
            <Link
              to="/pro/pacientes/p-ana"
              className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:border-brand-400 hover:bg-brand-50"
            >
              Abrir página da Ana
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  // ---------------------------------------------------------------------
  // No draft: intro
  // ---------------------------------------------------------------------
  if (!draft) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Planos"
          subtitle="Revisão de plano com você no controle — a IA só sugere."
          className="animate-fade-up"
        />
        <Card className="mt-6 p-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">
                Plano ativo · Ana Martins
              </p>
              <h2 className="mt-1 text-lg font-extrabold text-ink-900">
                Versão {activePlan.version}
              </h2>
              <p className="mt-0.5 text-xs text-ink-400">
                {activePlan.reviewedAt
                  ? `Revisado em ${formatDateTime(activePlan.reviewedAt)}${activePlan.reviewedByName ? ` por ${activePlan.reviewedByName}` : ''}`
                  : `Criado em ${formatDateTime(activePlan.createdAt)}`}
              </p>
            </div>
            <PlanStatusBadge status={activePlan.status} />
          </div>
          <ul className="mt-4 space-y-2">
            {activePlan.meals.map((meal) => (
              <li key={meal.id} className="flex items-center gap-3 rounded-xl bg-sage-50 px-3.5 py-2.5">
                <span className="text-lg" aria-hidden>
                  {meal.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                    {slotLabel(meal.slot)} · {meal.time}
                  </p>
                  <p className="truncate text-sm font-semibold text-ink-900">{meal.title}</p>
                </div>
                {activePlan.lockedMealIds.includes(meal.id) && (
                  <span className="text-sm" title="Refeição travada" aria-label="Refeição travada">
                    🔒
                  </span>
                )}
              </li>
            ))}
          </ul>
          <Button className="mt-5" onClick={startDraft}>
            <NotebookPen className="size-4" aria-hidden />
            Iniciar revisão a partir do plano atual
          </Button>
          <p className="mt-3 text-xs text-ink-400">
            A revisão cria um rascunho privado. A paciente continua vendo o plano v
            {activePlan.version} até você aprovar.
          </p>
        </Card>
      </div>
    )
  }

  // ---------------------------------------------------------------------
  // Draft in progress
  // ---------------------------------------------------------------------
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Revisão do plano"
        subtitle={`Ana Martins · rascunho baseado no plano v${draft.baseVersion}`}
        className="animate-fade-up"
      />

      <Card tone="warm" className="mt-5 flex items-start gap-3 p-4 animate-fade-up">
        <span className="mt-0.5 text-lg" aria-hidden>
          ✏️
        </span>
        <p className="text-sm leading-relaxed text-ink-700">
          <strong className="font-bold">Rascunho em edição</strong> — nada é mostrado à paciente
          até você aprovar. Você pode sair e voltar; o rascunho fica salvo.
        </p>
      </Card>

      <div className="mt-6 space-y-4">
        <SectionTitle>Refeições do plano</SectionTitle>
        {draft.meals.map((meal) => (
          <DraftMealCard
            key={meal.id}
            meal={meal}
            base={activePlan.meals.find((m) => m.id === meal.id)}
            locked={draft.lockedMealIds.includes(meal.id)}
            suggestionApplied={suggestedIds.includes(meal.id)}
            onPatch={(patch) => updateDraftMeal(meal.id, patch)}
            onToggleLock={() => toggleDraftLock(meal.id)}
            onSuggest={() => applySuggestion(meal)}
            onRestore={() => restoreMeal(meal.id)}
          />
        ))}
      </div>

      {/* Live change preview */}
      <div className="mt-8 space-y-3">
        <SectionTitle>O que mudou até agora</SectionTitle>
        <Card className="p-4">
          {changeSummary.length === 0 ? (
            <p className="text-sm text-ink-500">
              Nenhuma mudança em relação ao plano v{draft.baseVersion} por enquanto.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {changeSummary.map((change) => (
                <li key={change} className="flex gap-2 text-sm text-ink-700">
                  <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
                  {change}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink-400">
            Este resumo acompanha a nova versão — é o “o que mudou” que a paciente pode consultar.
          </p>
        </Card>
      </div>

      {/* Meta */}
      <div className="mt-8 space-y-4">
        <SectionTitle>Contexto para a paciente</SectionTitle>
        <Card className="space-y-4 p-5">
          <Field
            label="Por que o plano está mudando?"
            hint="Explicação honesta que a paciente pode ver — princípio do produto: nada muda sem explicação."
            htmlFor="draft-reason"
          >
            <Textarea
              id="draft-reason"
              value={draft.changeReason}
              onChange={(e) => setDraftMeta({ changeReason: e.target.value })}
              placeholder="Ex.: nos últimos check-ins o jantar apareceu como a refeição mais difícil…"
            />
          </Field>
          <Field label="Nota para a paciente" hint="Opcional — um recado pessoal junto do plano novo." htmlFor="draft-note">
            <Input
              id="draft-note"
              value={draft.professionalNote}
              onChange={(e) => setDraftMeta({ professionalNote: e.target.value })}
              placeholder="Ex.: Ana, me conte como foi a primeira semana com esse formato."
            />
          </Field>
        </Card>
      </div>

      {/* Actions */}
      <Card className="mt-8 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={approve} disabled={needsReason}>
            <CheckCircle2 className="size-4" aria-hidden />
            Aprovar e publicar
          </Button>
          <Button variant="danger" onClick={() => setConfirmDiscard(true)}>
            <Trash2 className="size-4" aria-hidden />
            Descartar rascunho
          </Button>
        </div>
        {needsReason && (
          <p className="mt-2.5 text-xs text-warm-700">
            Há mudanças no rascunho — explique o motivo acima antes de publicar.
          </p>
        )}
        <p className="mt-3 flex items-start gap-1.5 border-t border-sage-100 pt-3 text-xs leading-relaxed text-ink-400">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Hierarquia de aprovação: itens travados e regras de segurança vêm antes da decisão
          profissional, que vem antes de qualquer sugestão da IA.
        </p>
      </Card>

      <Sheet
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Descartar rascunho?"
      >
        <p className="text-sm leading-relaxed text-ink-700">
          As edições deste rascunho serão perdidas. O plano ativo (v{draft.baseVersion}) continua
          exatamente como está para a paciente.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmDiscard(false)}>
            Continuar editando
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              discardDraft()
              setConfirmDiscard(false)
              setSuggestedIds([])
            }}
          >
            Descartar rascunho
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
