import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  AIChatMessage,
  AIMemoryItem,
  CoverageTag,
  DailyCheckIn,
  DemoScenario,
  MealCompletionLevel,
  MealLog,
  MealLogMethod,
  MealPlanVersion,
  MealSlot,
  MealVisual,
  Message,
  OnboardingAnswers,
  PlannedMeal,
  ProfessionalNote,
  Role,
} from '@/domain/types'
import { buildSeedDb, type DemoDb } from '@/data/seed'
import { demoStorage } from '@/services/repository'
import { nowISO, nowTime, todayISO } from '@/lib/dates'

/**
 * Central demo store. Persisted locally (localStorage) so the demo survives
 * refresh; the seed is rebuilt when the calendar day changes so history always
 * stays relative to "today". The persistence layer is the swap point for a
 * real backend later (see services/repository.ts).
 */

let idCounter = 0
function uid(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`
}

export interface LogMealInput {
  slot: MealSlot
  items: string[]
  tags: CoverageTag[]
  method: MealLogMethod
  status: MealLog['status']
  completion?: MealCompletionLevel
  visual?: MealVisual
  aiDetected?: string[]
  aiConfirmed?: boolean
  note?: string
}

export interface DraftPlanState {
  meals: PlannedMeal[]
  changeSummary: string[]
  changeReason: string
  baseVersion: number
  lockedMealIds: string[]
  professionalNote: string
}

interface AppStore {
  role: Role
  db: DemoDb
  seededOn: string
  demoPanelOpen: boolean
  draftPlan: DraftPlanState | null

  setRole: (role: Role) => void
  setDemoPanelOpen: (open: boolean) => void
  applyScenario: (scenario: DemoScenario) => void
  resetDemo: () => void
  ensureFreshSeed: () => void

  completeOnboarding: (answers: OnboardingAnswers) => void
  startOnboarding: () => void

  logMeal: (input: LogMealInput) => void
  updateMealLog: (id: string, patch: Partial<MealLog>) => void
  addHydrationCup: () => void
  submitCheckIn: (
    data: Omit<DailyCheckIn, 'id' | 'patientId' | 'date' | 'createdAt'>,
  ) => void

  sendMessage: (threadId: string, body: string, attachment?: Message['attachment']) => void
  markThreadRead: (threadId: string) => void

  appendChat: (msg: Omit<AIChatMessage, 'id' | 'at'>) => void
  addMemory: (text: string, source?: AIMemoryItem['source']) => void
  updateMemory: (id: string, text: string) => void
  removeMemory: (id: string) => void

  markNotificationRead: (id: string) => void
  markAllNotificationsRead: (role: Role) => void
  markReportSeen: (id: string) => void
  shareReportWithProfessional: (id: string) => void

  addProfessionalNote: (body: string, kind?: ProfessionalNote['kind']) => void
  addMealComment: (mealLogId: string, comment: string) => void

  startDraftPlan: (draft: DraftPlanState) => void
  updateDraftMeal: (mealId: string, patch: Partial<PlannedMeal>) => void
  toggleDraftLock: (mealId: string) => void
  setDraftMeta: (patch: Partial<Pick<DraftPlanState, 'changeReason' | 'professionalNote'>>) => void
  discardDraft: () => void
  approveDraftPlan: () => void

  addTimeline: (kind: DemoDb['timeline'][number]['kind'], title: string, description?: string) => void
}

function seedFor(scenario: DemoScenario): { db: DemoDb; seededOn: string } {
  return { db: buildSeedDb(scenario), seededOn: todayISO() }
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      role: 'patient',
      ...seedFor('semana_normal'),
      demoPanelOpen: false,
      draftPlan: null,

      setRole: (role) => set({ role }),
      setDemoPanelOpen: (open) => set({ demoPanelOpen: open }),

      applyScenario: (scenario) => set({ ...seedFor(scenario), draftPlan: null }),
      resetDemo: () => set({ ...seedFor(get().db.scenario), draftPlan: null }),

      ensureFreshSeed: () => {
        if (get().seededOn !== todayISO()) {
          set({ ...seedFor(get().db.scenario), draftPlan: null })
        }
      },

      startOnboarding: () =>
        set((s) => ({ db: { ...s.db, onboardingDone: false } })),

      completeOnboarding: (answers) =>
        set((s) => {
          const profile = { ...s.db.profile }
          if (answers.goals.length > 0) profile.goals = answers.goals
          if (answers.likes.length > 0) profile.likes = answers.likes
          if (answers.dislikes.length > 0) profile.dislikes = answers.dislikes
          profile.restrictions = answers.restrictions
          profile.hairConcern = answers.hairConcern
          if (answers.mealsPerDay > 0) profile.mealsPerDay = answers.mealsPerDay
          if (answers.cookingFrequency) profile.cookingFrequency = answers.cookingFrequency
          if (answers.cookingSkill) profile.cookingSkill = answers.cookingSkill
          if (answers.prepTime) profile.prepTime = answers.prepTime
          if (answers.budget) profile.budget = answers.budget
          if (answers.workRoutine) profile.workRoutine = answers.workRoutine
          if (answers.supervised !== null) {
            profile.treatment = {
              ...profile.treatment,
              supervised: answers.supervised,
              treatmentLabel: answers.treatmentLabel || profile.treatment.treatmentLabel,
              physicianName: answers.physicianName || profile.treatment.physicianName,
            }
          }
          return { db: { ...s.db, profile, onboardingDone: true } }
        }),

      logMeal: (input) =>
        set((s) => {
          const log: MealLog = {
            id: uid('ml'),
            patientId: s.db.profile.id,
            date: todayISO(),
            time: nowTime(),
            createdAt: nowISO(),
            ...input,
          }
          return { db: { ...s.db, mealLogs: [...s.db.mealLogs, log] } }
        }),

      updateMealLog: (id, patch) =>
        set((s) => ({
          db: {
            ...s.db,
            mealLogs: s.db.mealLogs.map((l) => (l.id === id ? { ...l, ...patch } : l)),
          },
        })),

      addHydrationCup: () =>
        set((s) => {
          const today = todayISO()
          const existing = s.db.hydration.find((h) => h.date === today)
          const hydration = existing
            ? s.db.hydration.map((h) =>
                h.date === today ? { ...h, cups: Math.min(h.cups + 1, 15) } : h,
              )
            : [
                ...s.db.hydration,
                { id: uid('hy'), patientId: s.db.profile.id, date: today, cups: 1, goalCups: 8 },
              ]
          return { db: { ...s.db, hydration } }
        }),

      submitCheckIn: (data) =>
        set((s) => {
          const today = todayISO()
          const checkIn: DailyCheckIn = {
            id: uid('ci'),
            patientId: s.db.profile.id,
            date: today,
            createdAt: nowISO(),
            ...data,
          }
          const checkIns = [...s.db.checkIns.filter((c) => c.date !== today), checkIn]
          const timeline = [
            ...s.db.timeline,
            {
              id: uid('tl'),
              patientId: s.db.profile.id,
              date: today,
              kind: 'checkin' as const,
              title: 'Check-in do dia concluído',
            },
          ]
          return { db: { ...s.db, checkIns, timeline } }
        }),

      sendMessage: (threadId, body, attachment) =>
        set((s) => {
          const sender = s.db.users.find((u) => u.role === s.role) ?? s.db.users[0]
          const msg: Message = {
            id: uid('m'),
            threadId,
            fromUserId: sender.id,
            senderRole: sender.role,
            senderName: sender.name,
            body,
            sentAt: nowISO(),
            attachment,
            read: false,
          }
          return { db: { ...s.db, messages: [...s.db.messages, msg] } }
        }),

      markThreadRead: (threadId) =>
        set((s) => ({
          db: {
            ...s.db,
            messages: s.db.messages.map((m) =>
              m.threadId === threadId ? { ...m, read: true } : m,
            ),
          },
        })),

      appendChat: (msg) =>
        set((s) => ({
          db: { ...s.db, chat: [...s.db.chat, { ...msg, id: uid('chat'), at: nowISO() }] },
        })),

      addMemory: (text, source = 'manual') =>
        set((s) => ({
          db: {
            ...s.db,
            aiMemory: [
              ...s.db.aiMemory,
              { id: uid('mem'), patientId: s.db.profile.id, text, source, createdAt: nowISO() },
            ],
          },
        })),

      updateMemory: (id, text) =>
        set((s) => ({
          db: {
            ...s.db,
            aiMemory: s.db.aiMemory.map((m) => (m.id === id ? { ...m, text } : m)),
          },
        })),

      removeMemory: (id) =>
        set((s) => ({
          db: { ...s.db, aiMemory: s.db.aiMemory.filter((m) => m.id !== id) },
        })),

      markNotificationRead: (id) =>
        set((s) => ({
          db: {
            ...s.db,
            notifications: s.db.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
          },
        })),

      markAllNotificationsRead: (role) =>
        set((s) => ({
          db: {
            ...s.db,
            notifications: s.db.notifications.map((n) =>
              n.forRole === role ? { ...n, read: true } : n,
            ),
          },
        })),

      markReportSeen: (id) =>
        set((s) =>
          s.db.reportSeenIds.includes(id)
            ? s
            : { db: { ...s.db, reportSeenIds: [...s.db.reportSeenIds, id] } },
        ),

      shareReportWithProfessional: (id) =>
        set((s) => {
          const report = s.db.reports.find((r) => r.id === id)
          if (!report) return s
          const reports = s.db.reports.map((r) =>
            r.id === id ? { ...r, sharedWithProfessional: true } : r,
          )
          const sender = s.db.users.find((u) => u.role === 'patient')!
          const msg: Message = {
            id: uid('m'),
            threadId: 'th-nutri',
            fromUserId: sender.id,
            senderRole: 'patient',
            senderName: sender.name,
            body: `Compartilhando meu resumo: ${report.title}.`,
            sentAt: nowISO(),
            attachment: { kind: 'relatorio', label: report.title },
            read: false,
          }
          return { db: { ...s.db, reports, messages: [...s.db.messages, msg] } }
        }),

      addProfessionalNote: (body, kind = 'nota') =>
        set((s) => {
          const author = s.db.users.find((u) => u.role === s.role) ?? s.db.users[1]
          return {
            db: {
              ...s.db,
              notes: [
                ...s.db.notes,
                {
                  id: uid('note'),
                  patientId: s.db.profile.id,
                  authorId: author.id,
                  authorName: author.name,
                  body,
                  createdAt: nowISO(),
                  kind,
                },
              ],
            },
          }
        }),

      addMealComment: (mealLogId, comment) =>
        set((s) => ({
          db: {
            ...s.db,
            mealLogs: s.db.mealLogs.map((l) =>
              l.id === mealLogId ? { ...l, professionalComment: comment } : l,
            ),
          },
        })),

      startDraftPlan: (draft) => set({ draftPlan: draft }),

      updateDraftMeal: (mealId, patch) =>
        set((s) =>
          s.draftPlan
            ? {
                draftPlan: {
                  ...s.draftPlan,
                  meals: s.draftPlan.meals.map((m) => (m.id === mealId ? { ...m, ...patch } : m)),
                },
              }
            : s,
        ),

      toggleDraftLock: (mealId) =>
        set((s) =>
          s.draftPlan
            ? {
                draftPlan: {
                  ...s.draftPlan,
                  lockedMealIds: s.draftPlan.lockedMealIds.includes(mealId)
                    ? s.draftPlan.lockedMealIds.filter((id) => id !== mealId)
                    : [...s.draftPlan.lockedMealIds, mealId],
                },
              }
            : s,
        ),

      setDraftMeta: (patch) =>
        set((s) => (s.draftPlan ? { draftPlan: { ...s.draftPlan, ...patch } } : s)),

      discardDraft: () => set({ draftPlan: null }),

      approveDraftPlan: () =>
        set((s) => {
          if (!s.draftPlan) return s
          const reviewer = s.db.users.find((u) => u.role === 'nutritionist')!
          const version = s.draftPlan.baseVersion + 1
          const newPlan: MealPlanVersion = {
            id: uid('plan'),
            patientId: s.db.profile.id,
            version,
            createdAt: nowISO(),
            author: 'professional',
            status: 'revisado',
            reviewedByName: reviewer.name,
            reviewedAt: nowISO(),
            changeSummary:
              s.draftPlan.changeSummary.length > 0
                ? s.draftPlan.changeSummary
                : ['Plano ajustado pela nutricionista.'],
            changeReason: s.draftPlan.changeReason,
            meals: s.draftPlan.meals,
            professionalNote: s.draftPlan.professionalNote || undefined,
            lockedMealIds: s.draftPlan.lockedMealIds,
          }
          const audit = [
            ...s.db.audit,
            {
              id: uid('au'),
              at: nowISO(),
              actorId: reviewer.id,
              actorName: reviewer.name,
              action: 'plan.review.approve',
              entity: 'MealPlanVersion',
              entityId: newPlan.id,
              previousValue: `v${s.draftPlan.baseVersion}`,
              newValue: `v${version}`,
            },
          ]
          const timeline = [
            ...s.db.timeline,
            {
              id: uid('tl'),
              patientId: s.db.profile.id,
              date: todayISO(),
              kind: 'revisao' as const,
              title: `Plano revisado pela ${reviewer.name}`,
              description: s.draftPlan.changeSummary.join(' '),
            },
          ]
          const notifications = [
            ...s.db.notifications,
            {
              id: uid('nt'),
              forRole: 'patient' as const,
              kind: 'plano_revisado' as const,
              title: 'Seu plano foi revisado',
              body: 'Sua nutricionista ajustou seu plano. Veja o que mudou.',
              at: nowISO(),
              read: false,
              to: '/app/plano',
            },
          ]
          return {
            draftPlan: null,
            db: {
              ...s.db,
              planVersions: [...s.db.planVersions, newPlan],
              audit,
              timeline,
              notifications,
            },
          }
        }),

      addTimeline: (kind, title, description) =>
        set((s) => ({
          db: {
            ...s.db,
            timeline: [
              ...s.db.timeline,
              { id: uid('tl'), patientId: s.db.profile.id, date: todayISO(), kind, title, description },
            ],
          },
        })),
    }),
    {
      name: 'nura-demo-v1',
      storage: createJSONStorage(() => demoStorage),
      version: 1,
    },
  ),
)

export function useDb(): DemoDb {
  return useAppStore((s) => s.db)
}
