import type {
  AppetiteMode,
  DailyCheckIn,
  PatientState,
  Symptom,
} from '@/domain/types'
import type { DemoDb } from '@/data/seed'
import { daysAgoISO } from '@/lib/dates'

/**
 * Clinical-calm PT-BR labels and small helpers for the physician portal.
 * Everything here is descriptive language — never diagnosis, never dosing.
 */

export const SYMPTOM_LABEL: Record<Symptom, string> = {
  nausea: 'enjoo',
  constipacao: 'prisão de ventre',
  diarreia: 'diarreia',
  desconforto_estomacal: 'desconforto no estômago',
  tontura: 'tontura',
  fraqueza: 'fraqueza',
  outro: 'outro desconforto',
}

export const APPETITE_MODE_LABEL: Record<AppetiteMode, string> = {
  normal: 'dentro do habitual',
  reduzido: 'reduzido',
  muito_reduzido: 'muito reduzido',
}

export const APPETITE_TREND_LABEL: Record<PatientState['appetiteTrend'], string> = {
  melhorando: 'com tendência de melhora',
  estavel: 'estável no período',
  reduzindo: 'em queda em relação à semana anterior',
  oscilando: 'oscilando entre dias melhores e mais difíceis',
}

/** short chip label for the patient list */
export function appetiteChipLabel(mode: AppetiteMode): string {
  if (mode === 'normal') return 'Apetite habitual'
  if (mode === 'reduzido') return 'Apetite reduzido'
  return 'Apetite muito reduzido'
}

export interface SymptomFrequency {
  symptom: Symptom
  label: string
  count: number
}

/** how often each symptom appeared in check-ins over the last 7 days */
export function symptomFrequency7d(checkIns: DailyCheckIn[]): SymptomFrequency[] {
  const last7 = new Set(Array.from({ length: 7 }, (_, i) => daysAgoISO(i)))
  const counts = new Map<Symptom, number>()
  for (const ci of checkIns) {
    if (!last7.has(ci.date)) continue
    for (const s of ci.symptoms) counts.set(s, (counts.get(s) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([symptom, count]) => ({ symptom, label: SYMPTOM_LABEL[symptom], count }))
    .sort((a, b) => b.count - a.count)
}

/** referral flag: explicit scenario, or an unread handoff message from the nutritionist */
export function hasActiveHandoff(db: DemoDb): boolean {
  if (db.scenario === 'medico_revisar') return true
  return db.messages.some(
    (m) => m.threadId === 'th-handoff' && !m.read && m.senderRole === 'nutritionist',
  )
}

/** whether a structured handoff note exists among the professional notes */
export function hasHandoffNote(db: DemoDb): boolean {
  return db.notes.some((n) => n.kind === 'handoff')
}
