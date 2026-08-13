import type {
  CoverageTag,
  MealCompletionLevel,
  MealSlot,
  SafetyCategory,
} from '@/domain/types'

/**
 * AI provider abstraction. UI components never call model providers directly —
 * they go through this interface. Demo mode uses MockAIProvider; a real
 * server-side adapter can be plugged in later without touching screens.
 */

export interface DetectedFood {
  name: string
  tags: CoverageTag[]
}

export interface MealPhotoAnalysis {
  detected: DetectedFood[]
  /** always framed as an estimate, never certainty */
  confidenceNote: string
  coverage: { label: string; value: string }[]
  improvement?: string
}

export interface AfterPhotoAnalysis {
  completion: MealCompletionLevel
  message: string
}

export interface ParsedMeal {
  items: DetectedFood[]
  unrecognized: string[]
}

export interface MenuOption {
  name: string
  description: string
  why: string
  kind: 'melhor_encaixe' | 'boa_opcao' | 'se_quiser_muito'
}

export interface MenuAnalysis {
  restaurantNote: string
  options: MenuOption[]
}

export interface PantrySuggestion {
  title: string
  description: string
  usesFoods: string[]
  tags: CoverageTag[]
  why: string
}

export interface CareAnswer {
  body: string
  category: SafetyCategory
  action?: { label: string; to: string }
}

/** structured patient context assembled by services/ai/context.ts */
export interface CareContext {
  firstName: string
  appetiteMode: 'normal' | 'reduzido' | 'muito_reduzido'
  hardestSlot?: MealSlot
  bestSlot?: MealSlot
  proteinConsistency: 'boa' | 'moderada' | 'baixa'
  hydration: 'boa' | 'razoavel' | 'baixa'
  todayCoverageGaps: string[]
  todayLoggedItems: string[]
  planMealTitles: Partial<Record<MealSlot, string>>
  planChangeReason?: string
  memories: string[]
  likes: string[]
  dislikes: string[]
  restrictions: string[]
  professionalName?: string
  physicianName?: string
  recentSymptoms: string[]
}

export interface ProfessionalSummary {
  paragraph: string
  reviewQuestions: string[]
}

export interface AIProvider {
  readonly name: string
  readonly isMock: boolean
  analyzeMealPhoto: (slot: MealSlot, fileName?: string) => Promise<MealPhotoAnalysis>
  analyzeAfterPhoto: (slot: MealSlot) => Promise<AfterPhotoAnalysis>
  parseTextMeal: (text: string) => Promise<ParsedMeal>
  analyzeMenu: (input: { kind: 'foto' | 'texto'; text?: string }, ctx: CareContext) => Promise<MenuAnalysis>
  pantrySuggestions: (available: string[], ctx: CareContext) => Promise<PantrySuggestion[]>
  answerCareQuestion: (question: string, ctx: CareContext) => Promise<CareAnswer>
  generateProfessionalSummary: (ctx: CareContext, extra: { lowAppetiteDays: number; hairMentions: number }) => Promise<ProfessionalSummary>
  generateDoctorPrep: (ctx: CareContext, extra: { sinceLabel: string; hairMentions: number }) => Promise<string>
}
