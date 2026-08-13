import type {
  AppetiteLevel,
  AppetiteMode,
  DailyCheckIn,
  HydrationLog,
  MealLog,
  MealSlot,
  PatientProfile,
  PatientState,
  Symptom,
} from '../types'
import { daysAgoISO, todayISO } from '@/lib/dates'

const APPETITE_SCORE: Record<AppetiteLevel, number> = {
  muito_baixo: 0,
  baixo: 1,
  normal: 2,
  alto: 3,
}

const SLOT_LABEL: Record<MealSlot, string> = {
  cafe: 'café da manhã',
  almoco: 'almoço',
  lanche: 'lanche',
  jantar: 'jantar',
}

interface StateInput {
  profile: PatientProfile
  checkIns: DailyCheckIn[]
  mealLogs: MealLog[]
  hydration: HydrationLog[]
  /** planned meal slots per day (from active plan) */
  plannedSlots: MealSlot[]
}

function lastNDates(n: number): string[] {
  return Array.from({ length: n }, (_, i) => daysAgoISO(i))
}

function avg(nums: number[]): number {
  if (nums.length === 0) return NaN
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

/**
 * Computes the central Patient State from recent history.
 * Pure function — unit-tested, no I/O.
 */
export function computePatientState(input: StateInput): PatientState {
  const { profile, checkIns, mealLogs, hydration, plannedSlots } = input
  const last7 = lastNDates(7)
  const last3 = lastNDates(3)

  const recentCheckIns = checkIns.filter((c) => last7.includes(c.date))
  const recent3 = checkIns.filter((c) => last3.includes(c.date))
  const recentLogs = mealLogs.filter((l) => last7.includes(l.date))

  // --- Appetite -----------------------------------------------------------
  const scores7 = recentCheckIns.map((c) => APPETITE_SCORE[c.appetite])
  const scores3 = recent3.map((c) => APPETITE_SCORE[c.appetite])
  const mean3 = avg(scores3)
  const mean7 = avg(scores7)

  let appetiteMode: AppetiteMode = 'normal'
  if (!Number.isNaN(mean3)) {
    if (mean3 < 0.7) appetiteMode = 'muito_reduzido'
    else if (mean3 < 1.6) appetiteMode = 'reduzido'
  }

  let appetiteTrend: PatientState['appetiteTrend'] = 'estavel'
  if (!Number.isNaN(mean3) && !Number.isNaN(mean7)) {
    const older = avg(
      checkIns
        .filter((c) => last7.includes(c.date) && !last3.includes(c.date))
        .map((c) => APPETITE_SCORE[c.appetite]),
    )
    if (!Number.isNaN(older)) {
      if (mean3 - older > 0.4) appetiteTrend = 'melhorando'
      else if (older - mean3 > 0.4) appetiteTrend = 'reduzindo'
      else {
        const spread = Math.max(...scores7) - Math.min(...scores7)
        appetiteTrend = spread >= 2 ? 'oscilando' : 'estavel'
      }
    }
  }

  // --- Meal completion & hardest slot --------------------------------------
  const completionScore = (l: MealLog): number => {
    if (l.status === 'pulado') return 0
    switch (l.completion) {
      case 'pouco':
        return 0.25
      case 'metade':
        return 0.5
      case 'maior_parte':
        return 0.8
      case 'quase_tudo':
        return 1
      default:
        return 0.9
    }
  }
  const meanCompletion = avg(recentLogs.map(completionScore))
  let mealCompletion: PatientState['mealCompletion'] = 'consistente'
  if (!Number.isNaN(meanCompletion)) {
    if (meanCompletion < 0.45) mealCompletion = 'dificil'
    else if (meanCompletion < 0.72) mealCompletion = 'parcial'
  }

  const bySlot = new Map<MealSlot, number[]>()
  for (const l of recentLogs) {
    const arr = bySlot.get(l.slot) ?? []
    arr.push(completionScore(l))
    bySlot.set(l.slot, arr)
  }
  let hardestSlot: MealSlot | undefined
  let bestSlot: MealSlot | undefined
  let worst = Infinity
  let best = -Infinity
  for (const [slot, arr] of bySlot) {
    const m = avg(arr)
    if (m < worst) {
      worst = m
      hardestSlot = slot
    }
    if (m > best) {
      best = m
      bestSlot = slot
    }
  }
  // only meaningful if there is a real gap
  if (worst > 0.75) hardestSlot = undefined

  // --- Hydration ------------------------------------------------------------
  const recentHydration = hydration.filter((h) => last7.includes(h.date))
  const hydraRatio = avg(recentHydration.map((h) => Math.min(1, h.cups / Math.max(1, h.goalCups))))
  let hydrationState: PatientState['hydration'] = 'boa'
  if (!Number.isNaN(hydraRatio)) {
    if (hydraRatio < 0.5) hydrationState = 'baixa'
    else if (hydraRatio < 0.8) hydrationState = 'razoavel'
  }

  // --- Energy ----------------------------------------------------------------
  const energyScore: Record<DailyCheckIn['energy'], number> = {
    muito_baixa: 0,
    baixa: 1,
    normal: 2,
    boa: 3,
  }
  const meanEnergy = avg(recent3.map((c) => energyScore[c.energy]))
  let energy: PatientState['energy'] = 'normal'
  if (!Number.isNaN(meanEnergy)) {
    if (meanEnergy < 1.3) energy = 'baixa'
    else if (meanEnergy >= 2.4) energy = 'boa'
  }

  // --- Protein consistency & variety -----------------------------------------
  const daysWithLogs = new Set(recentLogs.map((l) => l.date))
  const daysWithProtein = new Set(
    recentLogs.filter((l) => l.tags.includes('proteina') && l.status !== 'pulado').map((l) => l.date),
  )
  const proteinRatio = daysWithLogs.size > 0 ? daysWithProtein.size / daysWithLogs.size : 1
  const proteinConsistency: PatientState['proteinConsistency'] =
    proteinRatio >= 0.8 ? 'boa' : proteinRatio >= 0.55 ? 'moderada' : 'baixa'

  const distinctItems = new Set(recentLogs.flatMap((l) => l.items.map((i) => i.toLowerCase())))
  const variety: PatientState['variety'] =
    distinctItems.size >= 14 ? 'boa' : distinctItems.size >= 8 ? 'moderada' : 'baixa'

  // --- Digestive comfort ------------------------------------------------------
  const gastroSymptoms: Symptom[] = ['nausea', 'constipacao', 'diarreia', 'desconforto_estomacal']
  const symptomDays = recentCheckIns.filter((c) =>
    c.symptoms.some((s) => gastroSymptoms.includes(s)),
  ).length
  const digestiveComfort: PatientState['digestiveComfort'] = symptomDays >= 2 ? 'observando' : 'ok'
  const recentSymptoms = [...new Set(recentCheckIns.flatMap((c) => c.symptoms))]

  // --- Hair -------------------------------------------------------------------
  const hairSignal = recentCheckIns.some((c) => c.hair === 'aumento')

  // --- Adherence ----------------------------------------------------------------
  const perDayPlanned = Math.max(1, plannedSlots.length)
  const expected = perDayPlanned * 7
  const logged = recentLogs.filter((l) => l.status !== 'pulado').length
  const adherence7d = Math.min(100, Math.round((logged / expected) * 100))

  // --- Context message & focus ---------------------------------------------------
  const { contextMessage, focus } = buildNarrative({
    appetiteMode,
    appetiteTrend,
    mealCompletion,
    hardestSlot,
    bestSlot,
    hydrationState,
    proteinConsistency,
    hairSignal,
    profile,
  })

  return {
    appetiteMode,
    appetiteTrend,
    mealCompletion,
    hardestSlot,
    bestSlot,
    hydration: hydrationState,
    energy,
    proteinConsistency,
    variety,
    digestiveComfort,
    recentSymptoms,
    hairSignal,
    adherence7d,
    checkInsLast7d: recentCheckIns.length,
    contextMessage,
    focus,
  }
}

interface NarrativeInput {
  appetiteMode: AppetiteMode
  appetiteTrend: PatientState['appetiteTrend']
  mealCompletion: PatientState['mealCompletion']
  hardestSlot?: MealSlot
  bestSlot?: MealSlot
  hydrationState: PatientState['hydration']
  proteinConsistency: PatientState['proteinConsistency']
  hairSignal: boolean
  profile: PatientProfile
}

function buildNarrative(n: NarrativeInput): {
  contextMessage: string
  focus: PatientState['focus']
} {
  // priority order: very low appetite > hardest slot > hydration > protein > steady
  if (n.appetiteMode === 'muito_reduzido') {
    return {
      contextMessage: 'Seu apetite esteve bem mais baixo nos últimos dias. Hoje vamos simplificar tudo.',
      focus: {
        title: 'Comer melhor mesmo com pouco apetite',
        why: 'Nos últimos check-ins você relatou apetite muito baixo. Refeições menores e mais simples tendem a funcionar melhor nesses dias.',
      },
    }
  }
  if (n.appetiteMode === 'reduzido') {
    const slotTxt =
      n.hardestSlot && n.bestSlot && n.hardestSlot !== n.bestSlot
        ? ` Vamos aproveitar melhor o ${SLOT_LABEL[n.bestSlot]}.`
        : ''
    return {
      contextMessage: `Seu apetite esteve mais baixo nos últimos dias. Hoje vamos simplificar.${slotTxt}`,
      focus:
        n.hardestSlot === 'jantar'
          ? {
              title: 'Não deixar tudo para o jantar',
              why: 'Seu apetite costuma cair no fim do dia. Antecipar parte da alimentação torna o dia mais leve.',
            }
          : {
              title: 'Facilitar as refeições de hoje',
              why: 'Com o apetite reduzido, opções simples e menores ajudam a manter a consistência sem esforço.',
            },
    }
  }
  if (n.hardestSlot === 'jantar' && n.mealCompletion !== 'consistente') {
    return {
      contextMessage: 'Ontem foi mais difícil terminar o jantar. Hoje vamos facilitar o fim do dia.',
      focus: {
        title: 'Deixar o jantar mais leve',
        why: 'Nos últimos dias o jantar foi a refeição mais difícil de completar. Uma opção mais simples aumenta a chance de dar certo.',
      },
    }
  }
  if (n.hydrationState === 'baixa') {
    return {
      contextMessage: 'A hidratação ficou mais baixa nos últimos dias. Hoje ela merece um pouco mais de atenção.',
      focus: {
        title: 'Beber líquidos ao longo do dia',
        why: 'Seus registros recentes sugerem menos líquidos do que o combinado no seu plano. Pequenos goles distribuídos funcionam melhor que grandes volumes de uma vez.',
      },
    }
  }
  if (n.proteinConsistency === 'baixa' || n.proteinConsistency === 'moderada') {
    return {
      contextMessage: 'Seus registros sugerem que a proteína apareceu menos nos últimos dias.',
      focus: {
        title: 'Facilitar proteína',
        why: 'Com base no que você registrou, a proteína ficou menos presente. Priorizá-la nas refeições em que você come melhor tende a funcionar.',
      },
    }
  }
  return {
    contextMessage: 'Hoje está tudo equilibrado. Mantenha a rotina simples.',
    focus: {
      title: 'Manter a consistência de hoje',
      why: 'Seus últimos dias vieram estáveis. Seguir o plano do jeito mais simples possível é o suficiente.',
    },
  }
}

export function slotLabel(slot: MealSlot): string {
  return SLOT_LABEL[slot]
}

export function isToday(date: string): boolean {
  return date === todayISO()
}
