import type { DemoDb } from '@/data/seed'
import type {
  AttentionSignal,
  MealPlanVersion,
  MealSlot,
  NextBestAction,
  NutritionCoverage,
  PatientState,
  ReviewPriority,
} from '@/domain/types'
import { computePatientState } from '@/domain/engine/patientState'
import { computeCoverage } from '@/domain/engine/coverage'
import { computeReviewPriority, detectAttentionSignals } from '@/domain/engine/attentionSignals'
import { computeNextBestAction } from '@/domain/engine/nextBestAction'
import { daysAgoISO, diffDays, todayISO } from '@/lib/dates'

/** Pure derived selectors over the demo db. Kept out of the store to stay testable. */

export function getActivePlan(db: DemoDb): MealPlanVersion {
  return db.planVersions.reduce((a, b) => (a.version > b.version ? a : b))
}

export function getPatientState(db: DemoDb): PatientState {
  const plan = getActivePlan(db)
  return computePatientState({
    profile: db.profile,
    checkIns: db.checkIns,
    mealLogs: db.mealLogs,
    hydration: db.hydration,
    plannedSlots: plan.meals.map((m) => m.slot),
  })
}

export function getCoverageToday(db: DemoDb): NutritionCoverage {
  const today = todayISO()
  return computeCoverage(
    today,
    db.mealLogs,
    db.hydration.find((h) => h.date === today),
  )
}

export function getSignals(db: DemoDb): AttentionSignal[] {
  return detectAttentionSignals({
    patientId: db.profile.id,
    checkIns: db.checkIns,
    mealLogs: db.mealLogs,
    hydration: db.hydration,
  })
}

export function getReviewPriority(db: DemoDb): ReviewPriority {
  const signals = getSignals(db)
  const last = [...db.checkIns].sort((a, b) => b.date.localeCompare(a.date))[0]
  const daysSince = last ? diffDays(last.date, todayISO()) : 99
  return computeReviewPriority(signals, daysSince)
}

export function getTodayCheckIn(db: DemoDb) {
  return db.checkIns.find((c) => c.date === todayISO())
}

export function getTodayHydration(db: DemoDb) {
  return db.hydration.find((h) => h.date === todayISO())
}

export function getTodayLogs(db: DemoDb) {
  return db.mealLogs.filter((l) => l.date === todayISO())
}

export function getLoggedSlotsToday(db: DemoDb): MealSlot[] {
  return getTodayLogs(db).map((l) => l.slot)
}

export function getLatestReport(db: DemoDb) {
  return [...db.reports].sort((a, b) => b.weekStart.localeCompare(a.weekStart))[0]
}

export function getNBA(db: DemoDb): NextBestAction {
  const plan = getActivePlan(db)
  const latestReport = getLatestReport(db)
  const planJustReviewed =
    plan.status === 'revisado' &&
    !!plan.reviewedAt &&
    plan.reviewedAt.slice(0, 10) === todayISO() &&
    db.scenario === 'plano_revisado'
  return computeNextBestAction({
    state: getPatientState(db),
    todayCheckIn: getTodayCheckIn(db),
    todayHydration: getTodayHydration(db),
    loggedSlotsToday: getLoggedSlotsToday(db),
    activePlan: plan,
    planJustReviewed,
    latestReport,
    reportSeen: latestReport ? db.reportSeenIds.includes(latestReport.id) : true,
  })
}

/** last-14-days appetite series for charts (nulls for missing days) */
export function getAppetiteSeries(db: DemoDb): { date: string; value: number | null }[] {
  const map: Record<string, number> = { muito_baixo: 0, baixo: 1, normal: 2, alto: 3 }
  return Array.from({ length: 14 }, (_, i) => {
    const date = daysAgoISO(13 - i)
    const ci = db.checkIns.find((c) => c.date === date)
    return { date, value: ci ? map[ci.appetite] : null }
  })
}

export function getCompletionSeries(db: DemoDb): { date: string; value: number | null }[] {
  const score: Record<string, number> = { pouco: 0.25, metade: 0.5, maior_parte: 0.8, quase_tudo: 1 }
  return Array.from({ length: 14 }, (_, i) => {
    const date = daysAgoISO(13 - i)
    const logs = db.mealLogs.filter((l) => l.date === date)
    if (logs.length === 0) return { date, value: null }
    const vals = logs.map((l) =>
      l.status === 'pulado' ? 0 : l.completion ? score[l.completion] : 0.9,
    )
    return { date, value: vals.reduce((a, b) => a + b, 0) / vals.length }
  })
}

export function getHydrationSeries(db: DemoDb): { date: string; value: number | null }[] {
  return Array.from({ length: 14 }, (_, i) => {
    const date = daysAgoISO(13 - i)
    const h = db.hydration.find((x) => x.date === date)
    return { date, value: h ? h.cups / h.goalCups : null }
  })
}

export function getUnreadNotifications(db: DemoDb, role: 'patient' | 'nutritionist' | 'physician') {
  return db.notifications.filter((n) => n.forRole === role && !n.read)
}

export function getHairObservations(db: DemoDb) {
  return db.checkIns
    .filter((c) => c.hair && c.hair !== 'nao_responder')
    .map((c) => ({ date: c.date, observation: c.hair!, note: c.note }))
    .sort((a, b) => a.date.localeCompare(b.date))
}
