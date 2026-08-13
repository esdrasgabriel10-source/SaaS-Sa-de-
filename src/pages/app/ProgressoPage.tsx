import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileText } from 'lucide-react'
import type { PatientState } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import {
  getAppetiteSeries,
  getCompletionSeries,
  getCoverageToday,
  getHydrationSeries,
  getPatientState,
  getSignals,
  getTodayHydration,
} from '@/state/selectors'
import { daysAgoISO, todayISO } from '@/lib/dates'
import { LevelDots, RatioBars, StatTile } from '@/components/charts/TrendCharts'
import { CoverageGrid } from '@/components/ui/Coverage'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { PageHeader, SectionTitle } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'
import { SignalCard } from '@/components/progress/SignalCard'
import { StreakHero } from '@/components/progress/StreakHero'
import { TrendCard } from '@/components/progress/TrendCard'

/**
 * Progresso — progress WITHOUT a scale. The page tells the story of routine,
 * consistency and wellbeing signals. No weight appears anywhere, by design.
 */

const APPETITE_READING: Record<PatientState['appetiteTrend'], string> = {
  melhorando: 'Parece que seu apetite vem melhorando nos últimos dias.',
  estavel: 'Seu apetite se manteve estável nas últimas duas semanas.',
  reduzindo: 'Com base nos check-ins, seu apetite esteve mais baixo ultimamente.',
  oscilando: 'Seu apetite variou — dias mais tranquilos e dias de menos fome.',
}

const COMPLETION_READING: Record<PatientState['mealCompletion'], string> = {
  consistente: 'Você tem conseguido completar a maior parte das refeições.',
  parcial: 'Algumas refeições ficaram pela metade — comum em fases de menos apetite.',
  dificil: 'Comer esteve mais difícil nos últimos dias. Seu plano já leva isso em conta.',
}

const HYDRATION_READING: Record<PatientState['hydration'], string> = {
  boa: 'A água apareceu bem na maior parte dos dias.',
  razoavel: 'Hidratação razoável — uma garrafinha por perto costuma ajudar.',
  baixa: 'A água ficou um pouco de lado nos últimos dias — sem culpa, só um lembrete.',
}

function completionLabel(v: number): string {
  if (v >= 0.9) return 'quase tudo'
  if (v >= 0.65) return 'a maior parte'
  if (v >= 0.4) return 'cerca da metade'
  return 'um pouco'
}

export default function ProgressoPage() {
  const db = useDb()
  const logMeal = useAppStore((s) => s.logMeal)

  const state = useMemo(() => getPatientState(db), [db])
  const coverage = useMemo(() => getCoverageToday(db), [db])
  const signals = useMemo(() => getSignals(db), [db])
  const appetiteSeries = useMemo(() => getAppetiteSeries(db), [db])
  const completionSeries = useMemo(() => getCompletionSeries(db), [db])
  const hydrationSeries = useMemo(() => getHydrationSeries(db), [db])
  const hydrationToday = getTodayHydration(db)

  const { streak, weekDays, todayActive } = useMemo(() => {
    const hasActivity = (date: string) =>
      db.checkIns.some((c) => c.date === date) || db.mealLogs.some((l) => l.date === date)
    // consecutive days of care, counting from yesterday backwards
    let count = 0
    while (count < 366 && hasActivity(daysAgoISO(count + 1))) count += 1
    return {
      streak: count,
      weekDays: Array.from({ length: 7 }, (_, i) => {
        const date = daysAgoISO(6 - i)
        return { date, active: hasActivity(date) }
      }),
      todayActive: hasActivity(todayISO()),
    }
  }, [db])

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <PageHeader
        title="Seu progresso"
        subtitle="Progresso aqui é rotina e bem-estar — não é número na balança."
        action={
          <Link
            to="/app/relatorios"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline"
          >
            <FileText className="size-3.5" aria-hidden />
            Resumos
          </Link>
        }
      />

      <div className="mt-5">
        <StreakHero streak={streak} days={weekDays} todayActive={todayActive} />
      </div>

      {/* Key routine stats */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <StatTile
          label="Adesão 7 dias"
          value={`${state.adherence7d}%`}
          hint="refeições com registro"
        />
        <StatTile
          label="Check-ins"
          value={`${state.checkInsLast7d}/7`}
          hint="na última semana"
        />
        <StatTile
          label="Copos hoje"
          value={`${hydrationToday?.cups ?? 0}`}
          hint={`meta de ${hydrationToday?.goalCups ?? 8}`}
        />
      </div>

      {/* 14-day trends */}
      <div className="mt-7 space-y-3">
        <SectionTitle>Últimos 14 dias</SectionTitle>
        <TrendCard title="Apetite" reading={APPETITE_READING[state.appetiteTrend]}>
          <LevelDots
            data={appetiteSeries}
            levels={['Muito baixo', 'Baixo', 'Normal', 'Alto']}
            ariaLabel="Apetite registrado nos últimos 14 dias"
          />
        </TrendCard>
        <TrendCard title="Refeições completadas" reading={COMPLETION_READING[state.mealCompletion]}>
          <RatioBars
            data={completionSeries}
            ariaLabel="Quanto das refeições você completou nos últimos 14 dias"
            formatValue={completionLabel}
          />
        </TrendCard>
        <TrendCard title="Hidratação" reading={HYDRATION_READING[state.hydration]}>
          <RatioBars
            data={hydrationSeries}
            ariaLabel="Copos de água nos últimos 14 dias"
            formatValue={(v) => `${Math.round(v * 8)} copos`}
          />
        </TrendCard>
      </div>

      {/* Today coverage + one-tap gap resolution */}
      <div className="mt-7 space-y-3">
        <SectionTitle>Cobertura de hoje</SectionTitle>
        <CoverageGrid categories={coverage.categories} />
        {coverage.gaps.slice(0, 2).map((gap) => (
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

      {/* Attention signals */}
      <div className="mt-7 space-y-3">
        <SectionTitle>Sinais de atenção</SectionTitle>
        {signals.length === 0 ? (
          <EmptyState
            emoji="🌿"
            title="Nenhum sinal ativo"
            description="Sua rotina está estável. Continue no seu ritmo — se algo mudar, aparece aqui com a explicação junto."
          />
        ) : (
          <>
            {signals.map((signal) => (
              <SignalCard key={signal.id} signal={signal} />
            ))}
            <p className="px-1 text-xs text-ink-400">
              Sinais aparecem quando um padrão se repete nos seus registros — sempre com o
              porquê junto, nunca como julgamento.
            </p>
          </>
        )}
      </div>

      {/* Cross-nav: the long story */}
      <Link
        to="/app/linha-do-tempo"
        className="mt-7 flex w-full items-center justify-between gap-3 rounded-xl2 border border-sage-200 bg-white p-4 text-left shadow-soft transition-all hover:border-brand-300 hover:shadow-lift"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-base" aria-hidden>
            🕰️
          </span>
          <div>
            <p className="text-sm font-bold text-ink-900">Sua linha do tempo</p>
            <p className="text-xs text-ink-500">A história completa, do início do plano até hoje.</p>
          </div>
        </div>
        <ArrowRight className="size-4 shrink-0 text-ink-300" aria-hidden />
      </Link>
    </div>
  )
}
