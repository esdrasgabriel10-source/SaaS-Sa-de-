import type { DemoDb } from '@/data/seed'
import type { ReviewPriority } from '@/domain/types'
import { EXTRA_PATIENTS } from '@/data/proPatients'
import { getPatientState, getReviewPriority, getSignals } from '@/state/selectors'
import { relativeLabel } from '@/lib/dates'
import { PRIORITY_ORDER } from './labels'

/**
 * Queue rows for the professional portal: Ana (live, computed via selectors)
 * plus the display-only demo patients, sorted by explainable priority.
 */

export interface QueueRow {
  id: string
  name: string
  age: number
  avatarHue: number
  priority: ReviewPriority
  /** explainability — exactly why this row has this priority */
  whys: string[]
  treatmentLabel: string
  adherence7d: number
  lastCheckIn: string
  interactive: boolean
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function buildAnaRow(db: DemoDb): QueueRow {
  const state = getPatientState(db)
  const signals = getSignals(db)
  const lastCheckIn = [...db.checkIns].sort((a, b) => b.date.localeCompare(a.date))[0]
  const anaUser = db.users.find((u) => u.role === 'patient')
  return {
    id: db.profile.id,
    name: db.profile.name,
    age: db.profile.age,
    avatarHue: anaUser?.avatarHue ?? 174,
    priority: getReviewPriority(db),
    whys:
      signals.length > 0
        ? signals.map((s) => s.why)
        : ['Sem sinais ativos no momento; rotina consistente nos últimos check-ins.'],
    treatmentLabel: db.profile.treatment.treatmentLabel,
    adherence7d: state.adherence7d,
    lastCheckIn: lastCheckIn ? relativeLabel(lastCheckIn.date) : 'Sem check-ins',
    interactive: true,
  }
}

export function buildQueueRows(db: DemoDb): QueueRow[] {
  const extras: QueueRow[] = EXTRA_PATIENTS.map((p) => ({
    id: p.id,
    name: p.name,
    age: p.age,
    avatarHue: p.avatarHue,
    priority: p.priority,
    whys: [p.priorityWhy],
    treatmentLabel: p.treatmentLabel,
    adherence7d: p.adherence7d,
    lastCheckIn: capitalize(p.lastCheckIn),
    interactive: false,
  }))
  return [buildAnaRow(db), ...extras].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
  )
}
