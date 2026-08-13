import type { DemoDb } from '@/data/seed'
import type { CareContext } from './provider'
import { getActivePlan, getCoverageToday, getPatientState, getTodayLogs } from '@/state/selectors'
import { daysAgoISO } from '@/lib/dates'

const SYMPTOM_LABEL: Record<string, string> = {
  nausea: 'enjoo',
  constipacao: 'prisão de ventre',
  diarreia: 'diarreia',
  desconforto_estomacal: 'desconforto no estômago',
  tontura: 'tontura',
  fraqueza: 'fraqueza',
  outro: 'outros desconfortos',
}

/** Assembles the structured context the AI assistant receives before answering. */
export function buildCareContext(db: DemoDb): CareContext {
  const state = getPatientState(db)
  const plan = getActivePlan(db)
  const coverage = getCoverageToday(db)
  const todayLogs = getTodayLogs(db)
  const nutritionist = db.users.find((u) => u.role === 'nutritionist')
  const physician = db.users.find((u) => u.role === 'physician')

  const planMealTitles: CareContext['planMealTitles'] = {}
  for (const m of plan.meals) planMealTitles[m.slot] = m.title

  return {
    firstName: db.profile.firstName,
    appetiteMode: state.appetiteMode,
    hardestSlot: state.hardestSlot,
    bestSlot: state.bestSlot,
    proteinConsistency: state.proteinConsistency,
    hydration: state.hydration,
    todayCoverageGaps: coverage.gaps.map((g) => g.text),
    todayLoggedItems: todayLogs.filter((l) => l.status !== 'pulado').flatMap((l) => l.items),
    planMealTitles,
    planChangeReason: plan.changeReason,
    memories: db.aiMemory.map((m) => m.text),
    likes: db.profile.likes,
    dislikes: db.profile.dislikes,
    restrictions: db.profile.restrictions,
    professionalName: nutritionist?.name,
    physicianName: physician?.name,
    recentSymptoms: state.recentSymptoms.map((s) => SYMPTOM_LABEL[s] ?? s),
  }
}

/** low-appetite day count over the last 7 days (for professional summaries) */
export function countLowAppetiteDays(db: DemoDb): number {
  const last7 = Array.from({ length: 7 }, (_, i) => daysAgoISO(i))
  return db.checkIns.filter(
    (c) => last7.includes(c.date) && (c.appetite === 'baixo' || c.appetite === 'muito_baixo'),
  ).length
}

/** recent "aumento" hair mentions (for professional summaries) */
export function countHairMentions(db: DemoDb): number {
  const last14 = Array.from({ length: 14 }, (_, i) => daysAgoISO(i))
  return db.checkIns.filter((c) => last14.includes(c.date) && c.hair === 'aumento').length
}
