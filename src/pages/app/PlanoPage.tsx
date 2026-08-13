import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useDb } from '@/state/store'
import { getActivePlan } from '@/state/selectors'
import { relativeLabel } from '@/lib/dates'
import { Card } from '@/components/ui/Card'
import { ChoiceChip } from '@/components/ui/Chip'
import { Avatar, PageHeader, PlanStatusBadge, SectionTitle } from '@/components/ui/Display'
import { PlanMealCard } from '@/components/plan/PlanMealCard'
import { PlanVersionHistory } from '@/components/plan/PlanVersionHistory'
import { WeekOverview } from '@/components/plan/WeekOverview'

/**
 * Seu plano — the reference view of the nutrition plan: what to eat, why,
 * what can be swapped, and everything that changed (with reasons).
 */

type PlanView = 'hoje' | 'amanha' | 'semana'
type Situation = 'corrido' | 'sem_tempo'

const CHIP_LINK_CLASSES =
  'inline-flex items-center gap-1 rounded-full border border-sage-200 bg-white px-3.5 py-1.5 text-sm font-medium text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50'

export default function PlanoPage() {
  const db = useDb()
  const active = useMemo(() => getActivePlan(db), [db])
  const nutritionist = db.users.find((u) => u.role === 'nutritionist')

  const [view, setView] = useState<PlanView>('hoje')
  const [situation, setSituation] = useState<Situation | null>(null)
  const simplified = situation !== null && view !== 'semana'

  const toggleSituation = (next: Situation) =>
    setSituation((current) => (current === next ? null : next))

  const reviewedSubtitle =
    active.status === 'revisado' && active.reviewedByName
      ? `Revisado por ${active.reviewedByName} · ${relativeLabel(
          (active.reviewedAt ?? active.createdAt).slice(0, 10),
        )}`
      : 'Seu guia flexível de refeições — ele se adapta a você.'

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <PageHeader
        title="Seu plano"
        subtitle={reviewedSubtitle}
        action={<PlanStatusBadge status={active.status} />}
        className="animate-fade-up"
      />

      {/* Note from the nutritionist */}
      {active.professionalNote && nutritionist && (
        <Card tone="brand" className="mt-4 flex gap-3 p-4 animate-fade-up">
          <Avatar name={nutritionist.name} hue={nutritionist.avatarHue} size="sm" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-brand-800">
              Recado da {nutritionist.firstName} · sua nutricionista
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-700">{active.professionalNote}</p>
          </div>
        </Card>
      )}

      {/* Day context row */}
      <section className="mt-6 animate-fade-up">
        <SectionTitle>Ver plano para</SectionTitle>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <ChoiceChip selected={view === 'hoje'} onClick={() => setView('hoje')}>
            Hoje
          </ChoiceChip>
          <ChoiceChip selected={view === 'amanha'} onClick={() => setView('amanha')}>
            Amanhã
          </ChoiceChip>
          <ChoiceChip selected={view === 'semana'} onClick={() => setView('semana')}>
            Semana
          </ChoiceChip>
        </div>

        <p className="mt-4 text-xs font-semibold text-ink-400">Como está seu dia?</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {view !== 'semana' && (
            <>
              <ChoiceChip
                selected={situation === 'corrido'}
                onClick={() => toggleSituation('corrido')}
              >
                Dia corrido
              </ChoiceChip>
              <ChoiceChip
                selected={situation === 'sem_tempo'}
                onClick={() => toggleSituation('sem_tempo')}
              >
                Sem tempo para cozinhar
              </ChoiceChip>
            </>
          )}
          <Link to="/app/restaurante" className={CHIP_LINK_CLASSES}>
            Vou comer fora
            <ArrowUpRight className="size-3.5 text-ink-400" aria-hidden />
          </Link>
          <Link to="/app/viagem" className={CHIP_LINK_CLASSES}>
            Vou viajar
            <ArrowUpRight className="size-3.5 text-ink-400" aria-hidden />
          </Link>
        </div>

        {simplified && (
          <p className="mt-3 animate-fade-in rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm leading-relaxed text-brand-800">
            Apresentação simplificada para um dia{' '}
            {situation === 'corrido' ? 'corrido' : 'sem tempo de cozinhar'} — as opções completas
            continuam no plano.
          </p>
        )}
      </section>

      {/* Tomorrow adapts to today's check-in */}
      {view === 'amanha' && (
        <Card tone="sage" className="mt-5 animate-fade-in p-4">
          <p className="text-[13px] leading-relaxed text-ink-700">
            Amanhã segue o mesmo modelo do seu plano atual — e ele se adapta ao seu check-in de
            hoje. Se a noite for diferente do esperado, as sugestões de amanhã acompanham.
          </p>
        </Card>
      )}

      {/* Meals for the selected day / week overview */}
      {view === 'semana' ? (
        <div className="mt-5">
          <WeekOverview meals={active.meals} eatsOutPattern={db.profile.eatsOutPattern} />
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {active.meals.map((meal, i) => (
            <div
              key={meal.id}
              className="animate-fade-up"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <PlanMealCard
                meal={meal}
                locked={active.lockedMealIds.includes(meal.id)}
                simplified={simplified}
              />
            </div>
          ))}
        </div>
      )}

      {/* Version history */}
      <section className="mt-8 space-y-3">
        <SectionTitle>O que mudou?</SectionTitle>
        <PlanVersionHistory versions={db.planVersions} />
        <p className="px-1 text-xs leading-relaxed text-ink-400">
          Nada muda sem explicação: cada versão do plano guarda o que mudou e por quê. Ajustes
          maiores passam sempre pela sua nutricionista.
        </p>
      </section>
    </div>
  )
}
