import type {
  DailyCheckIn,
  HydrationLog,
  MealPlanVersion,
  MealSlot,
  NextBestAction,
  PatientState,
  WeeklyReport,
} from '../types'
import { nowTime, todayISO } from '@/lib/dates'

/**
 * Next Best Action — internally decides the single most useful thing to
 * surface right now. Rules-based, safe, never medical instructions.
 */

interface NBAInput {
  state: PatientState
  todayCheckIn?: DailyCheckIn
  todayHydration?: HydrationLog
  loggedSlotsToday: MealSlot[]
  activePlan?: MealPlanVersion
  planJustReviewed: boolean
  latestReport?: WeeklyReport
  reportSeen: boolean
}

const SLOT_ORDER: MealSlot[] = ['cafe', 'almoco', 'lanche', 'jantar']
const SLOT_LABEL: Record<MealSlot, string> = {
  cafe: 'café da manhã',
  almoco: 'almoço',
  lanche: 'lanche',
  jantar: 'jantar',
}

function nextPendingSlot(planned: MealSlot[], logged: MealSlot[]): MealSlot | undefined {
  const hour = Number(nowTime().slice(0, 2))
  const slotHour: Record<MealSlot, number> = { cafe: 6, almoco: 11, lanche: 15, jantar: 18 }
  return SLOT_ORDER.find(
    (s) => planned.includes(s) && !logged.includes(s) && hour >= slotHour[s] - 2,
  )
}

export function computeNextBestAction(input: NBAInput): NextBestAction {
  // 1. A newly reviewed plan is the most relevant thing to look at.
  if (input.planJustReviewed) {
    return {
      id: 'nba-plano',
      kind: 'plano',
      title: 'Seu plano foi revisado',
      description: 'Sua nutricionista ajustou seu plano. Veja o que mudou.',
      to: '/app/plano',
    }
  }

  // 2. Fresh weekly report not yet seen.
  if (input.latestReport && !input.reportSeen && input.latestReport.weekEnd >= todayISO()) {
    return {
      id: 'nba-relatorio',
      kind: 'relatorio',
      title: 'Seu resumo da semana está pronto',
      description: 'Veja o que aconteceu e qual é o próximo foco.',
      to: `/app/relatorios/${input.latestReport.id}`,
    }
  }

  // 3. Low hydration day → gentle nudge.
  const cups = input.todayHydration?.cups ?? 0
  const goal = input.todayHydration?.goalCups ?? 8
  const hour = Number(nowTime().slice(0, 2))
  if (hour >= 14 && cups < goal * 0.4) {
    return {
      id: 'nba-agua',
      kind: 'hidratacao',
      title: 'Um copo de água agora',
      description: 'A hidratação de hoje ainda está no começo. Pequenos goles contam.',
      to: '/app/hoje',
    }
  }

  // 4. Next pending meal.
  const planned = input.activePlan?.meals.map((m) => m.slot) ?? []
  const pending = nextPendingSlot(planned, input.loggedSlotsToday)
  if (pending) {
    const light = input.state.appetiteMode !== 'normal'
    return {
      id: `nba-refeicao-${pending}`,
      kind: 'refeicao',
      title: light ? `Uma opção simples para o ${SLOT_LABEL[pending]}` : `Hora do ${SLOT_LABEL[pending]}`,
      description: light
        ? 'Seu plano está em modo apetite baixo — a sugestão de hoje é mais leve.'
        : 'Veja a sugestão do seu plano ou registre o que você comeu.',
      to: '/app/hoje',
    }
  }

  // 5. Evening check-in.
  if (!input.todayCheckIn && hour >= 17) {
    return {
      id: 'nba-checkin',
      kind: 'checkin',
      title: 'Check-in de hoje',
      description: 'Leva menos de um minuto e ajuda seu plano a se adaptar.',
      to: '/app/checkin',
    }
  }

  // 6. Default: keep the day simple.
  return {
    id: 'nba-padrao',
    kind: 'checkin',
    title: input.todayCheckIn ? 'Dia registrado' : 'Fazer o check-in de hoje',
    description: input.todayCheckIn
      ? 'Você já cuidou do essencial de hoje. Nada pendente por agora.'
      : 'Leva menos de um minuto e ajuda seu plano a se adaptar.',
    to: input.todayCheckIn ? '/app/progresso' : '/app/checkin',
  }
}
