import { useMemo, useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Droplets, GlassWater, Sparkles, CloudSun } from 'lucide-react'
import type { MealSlot, PlannedMeal } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import {
  getActivePlan,
  getCoverageToday,
  getNBA,
  getPatientState,
  getTodayCheckIn,
  getTodayHydration,
  getTodayLogs,
} from '@/state/selectors'
import { greetingForNow, formatLong, todayISO } from '@/lib/dates'
import { MealCard } from '@/components/meals/MealCard'
import { RescueSheet } from '@/components/meals/RescueSheet'
import { SubstituteSheet } from '@/components/meals/SubstituteSheet'
import { CoverageGrid } from '@/components/ui/Coverage'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { SectionTitle } from '@/components/ui/Display'
import { Chip } from '@/components/ui/Chip'

/**
 * Hoje — the heart of the product. The user should understand today's plan
 * in under five seconds: greeting → context → single focus → timeline.
 */
export default function HojePage() {
  const db = useDb()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const logMeal = useAppStore((s) => s.logMeal)
  const addHydrationCup = useAppStore((s) => s.addHydrationCup)

  const state = useMemo(() => getPatientState(db), [db])
  const plan = useMemo(() => getActivePlan(db), [db])
  const coverage = useMemo(() => getCoverageToday(db), [db])
  const nba = useMemo(() => getNBA(db), [db])
  const todayLogs = getTodayLogs(db)
  const checkIn = getTodayCheckIn(db)
  const hydration = getTodayHydration(db)

  const [rescueSlot, setRescueSlot] = useState<MealSlot | null>(null)
  const [substituteMeal, setSubstituteMeal] = useState<PlannedMeal | null>(null)

  // deep link: /app/hoje?rescue=1 opens Meal Rescue for the next pending meal
  useEffect(() => {
    if (searchParams.get('rescue') === '1') {
      const logged = todayLogs.map((l) => l.slot)
      const pending = plan.meals.find((m) => !logged.includes(m.slot))
      setRescueSlot(pending?.slot ?? 'jantar')
      setSearchParams({}, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const reduced = state.appetiteMode !== 'normal'
  const logFor = (slot: MealSlot) => todayLogs.find((l) => l.slot === slot)

  const markEaten = (meal: PlannedMeal) => {
    const light = reduced && meal.lightVariant
    logMeal({
      slot: meal.slot,
      items: light ? [meal.lightVariant!.title] : meal.foods,
      tags: meal.tags,
      method: 'plano',
      status: 'comido',
      completion: 'quase_tudo',
    })
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      {/* Greeting + context */}
      <header className="animate-fade-up">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">
          {formatLong(todayISO())}
        </p>
        <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-ink-900">
          {greetingForNow()}, {db.profile.firstName}.
        </h1>
        <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-ink-500">
          {state.contextMessage}
        </p>
        {reduced && (
          <Chip tone="warm" className="mt-2.5">
            <CloudSun className="size-3" aria-hidden />
            Hoje seu plano está em modo apetite baixo
          </Chip>
        )}
      </header>

      {/* Foco de hoje */}
      <Card tone="brand" className="mt-5 animate-fade-up p-5">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
          Foco de hoje
        </p>
        <h2 className="mt-1 text-lg font-extrabold text-ink-900">{state.focus.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-700">{state.focus.why}</p>
      </Card>

      {/* Next best action */}
      {nba.kind !== 'refeicao' && (
        <button
          onClick={() => nba.to && navigate(nba.to)}
          className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl2 border border-sage-200 bg-white p-4 text-left shadow-soft transition-all hover:border-brand-300 hover:shadow-lift"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              {nba.kind === 'hidratacao' ? (
                <Droplets className="size-5" aria-hidden />
              ) : (
                <Sparkles className="size-5" aria-hidden />
              )}
            </span>
            <div>
              <p className="text-sm font-bold text-ink-900">{nba.title}</p>
              <p className="text-xs text-ink-500">{nba.description}</p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-ink-300" aria-hidden />
        </button>
      )}

      {/* Timeline of the day */}
      <div className="mt-7 space-y-3">
        <SectionTitle
          action={
            <Link to="/app/plano" className="text-xs font-bold text-brand-700 hover:underline">
              Ver plano completo
            </Link>
          }
        >
          Seu dia
        </SectionTitle>
        {plan.meals.map((meal, i) => (
          <div key={meal.id} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
            <MealCard
              meal={meal}
              log={logFor(meal.slot)}
              appetiteReduced={reduced}
              onEaten={() => markEaten(meal)}
              onAteOther={() => navigate(`/app/registrar?m=texto&slot=${meal.slot}`)}
              onNoAppetite={() => setRescueSlot(meal.slot)}
              onSubstitute={() => setSubstituteMeal(meal)}
              onPhoto={() => navigate(`/app/registrar?m=foto&slot=${meal.slot}`)}
            />
          </div>
        ))}

        {/* Check-in row */}
        <Card
          tone={checkIn ? 'sage' : 'paper'}
          className="flex items-center justify-between gap-3 p-4"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex size-12 items-center justify-center rounded-xl2 bg-gradient-to-br from-brand-50 to-sage-100 text-xl">
              ✅
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                Fim do dia
              </p>
              <p className="text-[15px] font-bold text-ink-900">
                {checkIn ? 'Check-in concluído' : 'Check-in do dia'}
              </p>
              <p className="text-xs text-ink-500">
                {checkIn
                  ? 'Obrigado por registrar — isso mantém seu plano esperto.'
                  : 'Menos de 60 segundos, e seu plano se adapta.'}
              </p>
            </div>
          </div>
          {!checkIn && (
            <Button size="sm" onClick={() => navigate('/app/checkin')}>
              Fazer agora
            </Button>
          )}
        </Card>
      </div>

      {/* Hydration quick add */}
      <Card className="mt-6 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <GlassWater className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-bold text-ink-900">Hidratação</p>
              <p className="text-xs text-ink-500">
                {hydration?.cups ?? 0} de {hydration?.goalCups ?? 8} copos hoje
              </p>
            </div>
          </div>
          <Button size="sm" variant="soft" onClick={addHydrationCup}>
            + 1 copo
          </Button>
        </div>
        <div
          className="mt-3 flex gap-1"
          role="img"
          aria-label={`${hydration?.cups ?? 0} de ${hydration?.goalCups ?? 8} copos`}
        >
          {Array.from({ length: hydration?.goalCups ?? 8 }, (_, i) => (
            <div
              key={i}
              className={
                'h-2 flex-1 rounded-full transition-colors duration-300 ' +
                (i < (hydration?.cups ?? 0) ? 'bg-brand-500' : 'bg-sage-100')
              }
            />
          ))}
        </div>
      </Card>

      {/* Coverage */}
      <div className="mt-7 space-y-3">
        <SectionTitle
          action={
            <Link to="/app/progresso" className="text-xs font-bold text-brand-700 hover:underline">
              Ver detalhes
            </Link>
          }
        >
          Cobertura do dia
        </SectionTitle>
        <CoverageGrid categories={coverage.categories} />
        {coverage.gaps.slice(0, 1).map((gap) => (
          <Card key={gap.text} tone="sage" className="flex items-center justify-between gap-3 p-4">
            <p className="text-sm text-ink-700">{gap.text}</p>
            <Button
              size="sm"
              variant="secondary"
              className="shrink-0"
              onClick={() =>
                logMeal({
                  slot: 'lanche',
                  items: gap.oneTapAction.items,
                  tags: gap.oneTapAction.tags,
                  method: 'rapida',
                  status: 'comido',
                  completion: 'quase_tudo',
                })
              }
            >
              {gap.oneTapAction.label}
            </Button>
          </Card>
        ))}
      </div>

      {/* Bad day shortcut */}
      <div className="mt-7">
        <button
          onClick={() => navigate('/app/checkin?dificil=1')}
          className="w-full rounded-xl2 border border-dashed border-sage-200 px-4 py-3.5 text-sm font-semibold text-ink-400 transition-colors hover:border-warm-500 hover:text-warm-600"
        >
          Hoje está difícil? Toque aqui — sem julgamento.
        </button>
      </div>

      <RescueSheet
        open={rescueSlot !== null}
        slot={rescueSlot ?? 'jantar'}
        onClose={() => setRescueSlot(null)}
      />
      <SubstituteSheet
        open={substituteMeal !== null}
        meal={substituteMeal}
        onClose={() => setSubstituteMeal(null)}
      />
    </div>
  )
}
