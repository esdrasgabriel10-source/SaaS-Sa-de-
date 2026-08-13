import { describe, expect, it } from 'vitest'
import { computePatientState } from './patientState'
import { computeCoverage } from './coverage'
import { buildRescueOptions } from './mealRescue'
import { computeReviewPriority, detectAttentionSignals } from './attentionSignals'
import { buildSeedDb, DEMO_PROFILE } from '@/data/seed'
import { getActivePlan, getPatientState, getSignals } from '@/state/selectors'
import { daysAgoISO, todayISO } from '@/lib/dates'
import type { DailyCheckIn, HydrationLog, MealLog } from '../types'

function checkIn(daysAgo: number, appetite: DailyCheckIn['appetite'], extra?: Partial<DailyCheckIn>): DailyCheckIn {
  return {
    id: `t-ci-${daysAgo}`,
    patientId: 'p-ana',
    date: daysAgoISO(daysAgo),
    appetite,
    energy: 'normal',
    hydration: 'boa',
    eatingEase: 'tranquilo',
    symptoms: [],
    createdAt: `${daysAgoISO(daysAgo)}T20:00:00`,
    ...extra,
  }
}

function meal(daysAgo: number, slot: MealLog['slot'], extra?: Partial<MealLog>): MealLog {
  return {
    id: `t-ml-${daysAgo}-${slot}`,
    patientId: 'p-ana',
    date: daysAgoISO(daysAgo),
    slot,
    time: '12:00',
    items: ['Arroz', 'Frango grelhado'],
    tags: ['base', 'proteina'],
    method: 'plano',
    status: 'comido',
    completion: 'quase_tudo',
    createdAt: `${daysAgoISO(daysAgo)}T12:00:00`,
    ...extra,
  }
}

function hydra(daysAgo: number, cups: number): HydrationLog {
  return { id: `t-hy-${daysAgo}`, patientId: 'p-ana', date: daysAgoISO(daysAgo), cups, goalCups: 8 }
}

describe('Patient State engine', () => {
  it('detects very reduced appetite from recent check-ins', () => {
    const state = computePatientState({
      profile: DEMO_PROFILE,
      checkIns: [checkIn(0, 'muito_baixo'), checkIn(1, 'muito_baixo'), checkIn(2, 'baixo')],
      mealLogs: [],
      hydration: [],
      plannedSlots: ['cafe', 'almoco', 'jantar'],
    })
    expect(state.appetiteMode).toBe('muito_reduzido')
    expect(state.focus.title.toLowerCase()).toContain('pouco apetite')
  })

  it('identifies dinner as the hardest slot and adapts the focus', () => {
    const logs = [0, 1, 2, 3].flatMap((d) => [
      meal(d, 'cafe', { completion: 'quase_tudo' }),
      meal(d, 'jantar', { completion: 'pouco' }),
    ])
    const state = computePatientState({
      profile: DEMO_PROFILE,
      checkIns: [checkIn(0, 'baixo'), checkIn(1, 'baixo'), checkIn(2, 'baixo')],
      mealLogs: logs,
      hydration: [],
      plannedSlots: ['cafe', 'jantar'],
    })
    expect(state.hardestSlot).toBe('jantar')
    expect(state.bestSlot).toBe('cafe')
  })

  it('stays calm on a normal week', () => {
    const state = computePatientState({
      profile: DEMO_PROFILE,
      checkIns: [0, 1, 2, 3, 4].map((d) => checkIn(d, 'normal')),
      mealLogs: [0, 1, 2].flatMap((d) => [meal(d, 'cafe'), meal(d, 'almoco'), meal(d, 'jantar')]),
      hydration: [0, 1, 2].map((d) => hydra(d, 7)),
      plannedSlots: ['cafe', 'almoco', 'jantar'],
    })
    expect(state.appetiteMode).toBe('normal')
    expect(state.contextMessage.toLowerCase()).toContain('equilibrado')
  })
})

describe('Nutrition Coverage engine', () => {
  it('computes progressive, non-punitive coverage levels', () => {
    const today = todayISO()
    const logs = [
      meal(0, 'cafe', { items: ['Ovos', 'Pão francês'], tags: ['proteina', 'base'] }),
      meal(0, 'almoco', {
        items: ['Arroz', 'Feijão', 'Frango grelhado', 'Salada de folhas'],
        tags: ['base', 'fibra', 'proteina', 'vegetal'],
      }),
    ]
    const coverage = computeCoverage(today, logs, hydra(0, 6))
    const protein = coverage.categories.find((c) => c.key === 'proteina')!
    expect(protein.level).toBe('presente')
    expect(protein.contributors.length).toBeGreaterThan(0)
    const fruit = coverage.categories.find((c) => c.key === 'frutas')!
    expect(fruit.level).toBe('a_caminho')
    // gaps are limited and phrased with a one-tap resolution
    expect(coverage.gaps.length).toBeLessThanOrEqual(2)
    expect(coverage.gaps[0]?.oneTapAction.label).toBeTruthy()
  })

  it('skipped meals do not count toward coverage', () => {
    const logs = [meal(0, 'almoco', { status: 'pulado' })]
    const coverage = computeCoverage(todayISO(), logs, undefined)
    const protein = coverage.categories.find((c) => c.key === 'proteina')!
    expect(protein.level).toBe('a_caminho')
  })
})

describe('Meal Rescue engine', () => {
  const profile = { likes: ['iogurte'], dislikes: ['peixe'], restrictions: [] }

  it('offers only easy-to-consume formats when capacity is minimal', () => {
    const opts = buildRescueOptions({
      capacity: 'quase_nada',
      slot: 'jantar',
      profile,
      proteinLowToday: false,
    })
    expect(opts.length).toBeGreaterThan(0)
    expect(opts.length).toBeLessThanOrEqual(2)
    expect(opts.every((o) => o.category === 'facil_consumir' || o.category === 'pequeno_simples')).toBe(true)
  })

  it('prioritizes protein when the day has been low on it', () => {
    const opts = buildRescueOptions({
      capacity: 'algo_pequeno',
      slot: 'jantar',
      profile,
      proteinLowToday: true,
    })
    expect(opts[0].tags).toContain('proteina')
  })

  it('respects dietary restrictions', () => {
    const opts = buildRescueOptions({
      capacity: 'refeicao_menor',
      slot: 'almoco',
      profile: { likes: [], dislikes: [], restrictions: ['vegetariana'] },
      proteinLowToday: false,
    })
    for (const o of opts) {
      expect(`${o.title} ${o.description}`.toLowerCase()).not.toMatch(/frango|carne|peixe/)
    }
  })
})

describe('Attention Signals engine', () => {
  it('raises an explainable signal after repeated low appetite', () => {
    const signals = detectAttentionSignals({
      patientId: 'p-ana',
      checkIns: [checkIn(0, 'muito_baixo'), checkIn(1, 'baixo'), checkIn(2, 'muito_baixo'), checkIn(3, 'normal')],
      mealLogs: [],
      hydration: [],
    })
    const appetite = signals.find((s) => s.kind === 'apetite')
    expect(appetite).toBeDefined()
    expect(appetite!.why).toMatch(/\d/) // explainability: cites the actual counts
  })

  it('stays quiet on a stable week', () => {
    const signals = detectAttentionSignals({
      patientId: 'p-ana',
      checkIns: [0, 1, 2, 3, 4, 5, 6].map((d) => checkIn(d, 'normal')),
      mealLogs: [0, 1, 2, 3, 4, 5, 6].flatMap((d) => [
        meal(d, 'cafe', { items: [`Item${d}a`, `Item${d}b`] }),
        meal(d, 'almoco', { items: [`Prato${d}`, 'Salada de folhas'], tags: ['proteina', 'vegetal'] }),
      ]),
      hydration: [0, 1, 2, 3, 4, 5, 6].map((d) => hydra(d, 7)),
    })
    expect(signals).toHaveLength(0)
  })

  it('maps signals to review priorities without diagnosing', () => {
    expect(computeReviewPriority([], 0)).toBe('estavel')
    expect(computeReviewPriority([], 4)).toBe('acompanhar')
    const sig = (kind: 'apetite' | 'refeicoes') => ({
      id: `s-${kind}`,
      patientId: 'p',
      createdAt: '',
      kind,
      title: '',
      why: '',
      status: 'ativo' as const,
    })
    expect(computeReviewPriority([sig('apetite')], 0)).toBe('revisar_hoje')
    expect(computeReviewPriority([sig('apetite'), sig('refeicoes')], 0)).toBe('revisar_agora')
  })
})

describe('Demo seed integrity', () => {
  it('loads a rich, current demo for every scenario', () => {
    const scenarios = [
      'semana_normal',
      'apetite_baixo',
      'dificuldade_jantar',
      'fora_de_casa',
      'cabelo',
      'plano_revisado',
      'medico_revisar',
    ] as const
    for (const scenario of scenarios) {
      const db = buildSeedDb(scenario)
      expect(db.checkIns.length).toBeGreaterThanOrEqual(20)
      expect(db.mealLogs.length).toBeGreaterThan(80)
      expect(db.reports).toHaveLength(4)
      expect(db.timeline.length).toBeGreaterThanOrEqual(19)
      expect(db.planVersions.length).toBeGreaterThanOrEqual(3)
      expect(db.messages.length).toBeGreaterThanOrEqual(7)
      expect(db.aiMemory.length).toBeGreaterThanOrEqual(6)
      // today exists so the app feels alive on first launch
      expect(db.mealLogs.some((l) => l.date === todayISO())).toBe(true)
      // plan versioning: versions are sequential and the latest is reviewed
      const active = getActivePlan(db)
      expect(active.version).toBe(Math.max(...db.planVersions.map((v) => v.version)))
      expect(active.status).toBe('revisado')
      expect(active.reviewedByName).toContain('Marina')
    }
  })

  it('scenarios meaningfully change the derived state', () => {
    const low = getPatientState(buildSeedDb('apetite_baixo'))
    expect(low.appetiteMode).not.toBe('normal')

    const normal = getPatientState(buildSeedDb('semana_normal'))
    expect(normal.appetiteMode).toBe('normal')

    const hair = buildSeedDb('cabelo')
    expect(getSignals(hair).some((s) => s.kind === 'cabelo')).toBe(true)

    const doctor = buildSeedDb('medico_revisar')
    const doctorSignals = getSignals(doctor)
    expect(doctorSignals.length).toBeGreaterThanOrEqual(2)
  })

  it('professional override: latest reviewed plan supersedes older AI drafts', () => {
    const db = buildSeedDb('semana_normal')
    const active = getActivePlan(db)
    const v1 = db.planVersions.find((v) => v.version === 1)!
    expect(v1.author).toBe('ai')
    expect(active.author).toBe('professional')
    // locked meals from the professional persist in the active plan
    expect(active.lockedMealIds).toContain('pm-cafe')
    // dinner was adapted by the professional (v3 differs from v1)
    const v1Dinner = v1.meals.find((m) => m.slot === 'jantar')!
    const activeDinner = active.meals.find((m) => m.slot === 'jantar')!
    expect(activeDinner.title).not.toBe(v1Dinner.title)
    expect(active.changeReason).toBeTruthy()
  })
})
