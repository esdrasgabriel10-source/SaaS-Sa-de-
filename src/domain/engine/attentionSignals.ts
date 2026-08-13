import type { AttentionSignal, DailyCheckIn, HydrationLog, MealLog, ReviewPriority } from '../types'
import { daysAgoISO, nowISO } from '@/lib/dates'

/**
 * Attention Signals — rules-based, explainable, NOT diagnoses.
 * Thresholds are configurable and must be professionally validated before
 * any production use.
 */

export interface SignalThresholds {
  lowAppetiteDays: number
  lowAppetiteWindow: number
  incompleteMealDays: number
  lowHydrationDays: number
  gastroDays: number
  varietyFloor: number
}

export const DEFAULT_THRESHOLDS: SignalThresholds = {
  lowAppetiteDays: 3,
  lowAppetiteWindow: 4,
  incompleteMealDays: 3,
  lowHydrationDays: 3,
  gastroDays: 3,
  varietyFloor: 6,
}

interface SignalInput {
  patientId: string
  checkIns: DailyCheckIn[]
  mealLogs: MealLog[]
  hydration: HydrationLog[]
  thresholds?: SignalThresholds
}

function windowDates(n: number): string[] {
  return Array.from({ length: n }, (_, i) => daysAgoISO(i))
}

export function detectAttentionSignals(input: SignalInput): AttentionSignal[] {
  const t = input.thresholds ?? DEFAULT_THRESHOLDS
  const signals: AttentionSignal[] = []
  const mk = (kind: AttentionSignal['kind'], title: string, why: string): AttentionSignal => ({
    id: `sig-${kind}-${input.patientId}`,
    patientId: input.patientId,
    createdAt: nowISO(),
    kind,
    title,
    why,
    status: 'ativo',
  })

  // Repeated very-low appetite
  const win = windowDates(t.lowAppetiteWindow)
  const lowDays = input.checkIns.filter(
    (c) => win.includes(c.date) && (c.appetite === 'muito_baixo' || c.appetite === 'baixo'),
  ).length
  if (lowDays >= t.lowAppetiteDays) {
    signals.push(
      mk(
        'apetite',
        'Apetite reduzido com frequência',
        `Foi relatada pouca fome em ${lowDays} dos últimos ${t.lowAppetiteWindow} check-ins. Vale revisar.`,
      ),
    )
  }

  // Repeated difficulty completing meals
  const win7 = windowDates(7)
  const struggledDays = new Set(
    input.mealLogs
      .filter(
        (l) =>
          win7.includes(l.date) &&
          (l.status === 'pulado' || l.completion === 'pouco' || l.completion === 'metade'),
      )
      .map((l) => l.date),
  ).size
  if (struggledDays >= t.incompleteMealDays) {
    signals.push(
      mk(
        'refeicoes',
        'Dificuldade para completar refeições',
        `Em ${struggledDays} dos últimos 7 dias houve refeições puladas ou consumidas apenas em parte.`,
      ),
    )
  }

  // Repeated hydration difficulty
  const lowHydraDays = input.hydration.filter(
    (h) => win7.includes(h.date) && h.cups < h.goalCups * 0.5,
  ).length
  if (lowHydraDays >= t.lowHydrationDays) {
    signals.push(
      mk(
        'hidratacao',
        'Hidratação abaixo do combinado',
        `A hidratação registrada ficou abaixo da metade da meta em ${lowHydraDays} dos últimos 7 dias.`,
      ),
    )
  }

  // Repeated digestive discomfort
  const gastroDays = input.checkIns.filter(
    (c) =>
      win7.includes(c.date) &&
      c.symptoms.some((s) =>
        ['nausea', 'constipacao', 'diarreia', 'desconforto_estomacal'].includes(s),
      ),
  ).length
  if (gastroDays >= t.gastroDays) {
    signals.push(
      mk(
        'digestivo',
        'Desconforto digestivo recorrente',
        `Desconfortos digestivos foram relatados em ${gastroDays} dos últimos 7 check-ins.`,
      ),
    )
  }

  // New hair-health concern
  const hairDays = input.checkIns.filter((c) => win7.includes(c.date) && c.hair === 'aumento').length
  if (hairDays >= 1) {
    signals.push(
      mk(
        'cabelo',
        'Nova observação sobre queda de cabelo',
        `A paciente percebeu aumento na queda de cabelo em ${hairDays} check-in${hairDays > 1 ? 's' : ''} recente${hairDays > 1 ? 's' : ''}.`,
      ),
    )
  }

  // Declining food variety
  const distinct = new Set(
    input.mealLogs
      .filter((l) => win7.includes(l.date) && l.status !== 'pulado')
      .flatMap((l) => l.items.map((i) => i.toLowerCase())),
  ).size
  const hasLogs = input.mealLogs.some((l) => win7.includes(l.date))
  if (hasLogs && distinct < t.varietyFloor) {
    signals.push(
      mk(
        'variedade',
        'Variedade alimentar em queda',
        `Apenas ${distinct} alimentos diferentes apareceram nos registros dos últimos 7 dias.`,
      ),
    )
  }

  return signals
}

/**
 * Rules-based review priority for the professional queue. Non-diagnostic.
 */
export function computeReviewPriority(signals: AttentionSignal[], daysSinceLastCheckIn: number): ReviewPriority {
  const active = signals.filter((s) => s.status === 'ativo')
  const hasAppetite = active.some((s) => s.kind === 'apetite')
  const hasMeals = active.some((s) => s.kind === 'refeicoes')
  if ((hasAppetite && hasMeals) || active.length >= 3) return 'revisar_agora'
  if (active.length >= 2 || hasAppetite) return 'revisar_hoje'
  if (active.length === 1 || daysSinceLastCheckIn >= 3) return 'acompanhar'
  return 'estavel'
}
