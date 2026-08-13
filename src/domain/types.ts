/**
 * Domain model for the GLP-1 Care & Nutrition Operating System.
 *
 * All entities are demo-persisted locally (see services/repository.ts) but the
 * shapes are designed so a relational backend (Supabase/PostgreSQL) can be
 * plugged in later without rewriting UI logic.
 */

export type Id = string

export type Role = 'patient' | 'nutritionist' | 'physician'

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

export interface User {
  id: Id
  role: Role
  name: string
  firstName: string
  /** short professional credential shown next to the name, e.g. "CRN 12345" */
  credential?: string
  avatarHue: number
}

export interface TreatmentContext {
  /** the product only records physician-supervised treatment context */
  supervised: boolean
  /** generic label, never dosing information */
  treatmentLabel: string
  startedAt: string // ISO date
  physicianName?: string
}

export type BudgetTier = 'economico' | 'moderado' | 'flexivel'

export interface PatientProfile {
  id: Id
  userId: Id
  name: string
  firstName: string
  age: number
  goals: string[]
  likes: string[]
  dislikes: string[]
  restrictions: string[]
  mealsPerDay: number
  mealTimes: Record<MealSlot, string>
  cookingFrequency: 'raramente' | 'algumas_vezes' | 'quase_sempre'
  cookingSkill: 'basica' | 'intermediaria' | 'avancada'
  prepTime: 'ate_15' | 'ate_30' | 'mais_30'
  budget: BudgetTier
  workRoutine: string
  eatsOutPattern: string[]
  hairConcern: boolean
  treatment: TreatmentContext
  careTeam: { nutritionistId?: Id; physicianId?: Id }
}

// ---------------------------------------------------------------------------
// Check-ins & wellbeing
// ---------------------------------------------------------------------------

export type AppetiteLevel = 'muito_baixo' | 'baixo' | 'normal' | 'alto'
export type EnergyLevel = 'muito_baixa' | 'baixa' | 'normal' | 'boa'
export type HydrationLevel = 'pouca' | 'razoavel' | 'boa'
export type EatingEase = 'dificil' | 'mais_ou_menos' | 'tranquilo'
export type Symptom =
  | 'nausea'
  | 'constipacao'
  | 'diarreia'
  | 'desconforto_estomacal'
  | 'tontura'
  | 'fraqueza'
  | 'outro'
export type HairObservation = 'nenhuma' | 'talvez' | 'aumento' | 'nao_responder'

export interface DailyCheckIn {
  id: Id
  patientId: Id
  /** yyyy-mm-dd local date the check-in refers to */
  date: string
  appetite: AppetiteLevel
  energy: EnergyLevel
  hydration: HydrationLevel
  eatingEase: EatingEase
  symptoms: Symptom[]
  hair?: HairObservation
  note?: string
  createdAt: string
}

export interface HairHealthObservation {
  id: Id
  patientId: Id
  date: string
  observation: HairObservation
  note?: string
}

// ---------------------------------------------------------------------------
// Food & meals
// ---------------------------------------------------------------------------

export type MealSlot = 'cafe' | 'almoco' | 'lanche' | 'jantar'

export type FoodCategory =
  | 'proteina'
  | 'carboidrato'
  | 'fruta'
  | 'vegetal'
  | 'leguminosa'
  | 'laticinio'
  | 'outro'

/** coverage tags a food/meal contributes to the day */
export type CoverageTag = 'proteina' | 'fibra' | 'vegetal' | 'fruta' | 'laticinio' | 'base'

export interface FoodItem {
  id: Id
  name: string
  category: FoodCategory
  tags: CoverageTag[]
  /** Brazilian household measure, e.g. "2 colheres de sopa" */
  householdMeasure: string
  emoji: string
}

/** effort needed to prepare/consume — drives appetite-mode simplification */
export type MealEffort = 'minimo' | 'leve' | 'medio'

export interface Recipe {
  id: Id
  name: string
  description: string
  timeMinutes: number
  difficulty: 'facil' | 'media'
  emoji: string
  ingredients: string[]
  steps: string[]
  substitutions: string[]
  whyInPlan: string
  tags: CoverageTag[]
  effort: MealEffort
  slots: MealSlot[]
}

export interface MealAlternative {
  id: Id
  title: string
  description: string
  tags: CoverageTag[]
  effort: MealEffort
  reason: string
}

export interface PlannedMeal {
  id: Id
  slot: MealSlot
  title: string
  description: string
  /** household-measure portion guidance */
  portionHint: string
  /** why this meal is recommended for this patient */
  reason: string
  recipeId?: Id
  foods: string[]
  tags: CoverageTag[]
  effort: MealEffort
  time: string
  alternatives: MealAlternative[]
  /** simplified variant shown in reduced-appetite mode */
  lightVariant?: { title: string; description: string; portionHint: string }
  emoji: string
}

export type PlanStatus = 'gerado_ia' | 'aguardando_revisao' | 'revisado' | 'editado_apos_revisao'

export interface MealPlanVersion {
  id: Id
  patientId: Id
  version: number
  createdAt: string
  author: 'ai' | 'professional'
  status: PlanStatus
  reviewedByName?: string
  reviewedAt?: string
  /** human-readable "what changed" bullets vs previous version */
  changeSummary: string[]
  /** why the plan changed — shown to the patient on request */
  changeReason?: string
  meals: PlannedMeal[]
  professionalNote?: string
  lockedMealIds: Id[]
}

export type MealLogMethod = 'foto' | 'voz' | 'texto' | 'plano' | 'rapida' | 'manual'
export type MealLogStatus = 'comido' | 'comido_outro' | 'pulado' | 'resgatado'
/** approximate completion — deliberately imprecise ranges, never fake percentages */
export type MealCompletionLevel = 'pouco' | 'metade' | 'maior_parte' | 'quase_tudo'

/** generated plate illustration spec — no external images in demo mode */
export interface MealVisual {
  emojis: string[]
  /** 0..n palette index for the plate background */
  tone: number
}

export interface MealLog {
  id: Id
  patientId: Id
  date: string
  slot: MealSlot
  time: string
  items: string[]
  tags: CoverageTag[]
  method: MealLogMethod
  status: MealLogStatus
  completion?: MealCompletionLevel
  visual?: MealVisual
  aiDetected?: string[]
  aiConfirmed?: boolean
  note?: string
  professionalComment?: string
  createdAt: string
}

export interface QuickMeal {
  id: Id
  patientId: Id
  label: string
  items: string[]
  tags: CoverageTag[]
  slot: MealSlot
  emoji: string
}

export interface HydrationLog {
  id: Id
  patientId: Id
  date: string
  /** cups (~250ml) logged for the day */
  cups: number
  goalCups: number
}

// ---------------------------------------------------------------------------
// Derived intelligence
// ---------------------------------------------------------------------------

export type AppetiteMode = 'normal' | 'reduzido' | 'muito_reduzido'

/** central Patient State — summarizes recent context and drives personalization */
export interface PatientState {
  appetiteMode: AppetiteMode
  appetiteTrend: 'melhorando' | 'estavel' | 'reduzindo' | 'oscilando'
  mealCompletion: 'consistente' | 'parcial' | 'dificil'
  hardestSlot?: MealSlot
  bestSlot?: MealSlot
  hydration: 'boa' | 'razoavel' | 'baixa'
  energy: 'boa' | 'normal' | 'baixa'
  proteinConsistency: 'boa' | 'moderada' | 'baixa'
  variety: 'boa' | 'moderada' | 'baixa'
  digestiveComfort: 'ok' | 'observando'
  recentSymptoms: Symptom[]
  hairSignal: boolean
  /** % of planned meals with any log in the last 7 days */
  adherence7d: number
  checkInsLast7d: number
  /** contextual home headline, e.g. "Seu apetite esteve mais baixo…" */
  contextMessage: string
  /** single daily focus */
  focus: { title: string; why: string }
}

export interface CoverageCategory {
  key: 'proteina' | 'hidratacao' | 'vegetais' | 'frutas' | 'fibra' | 'variedade'
  label: string
  /** progressive, non-punitive states */
  level: 'presente' | 'parcial' | 'a_caminho'
  /** what contributed, e.g. "Ovos no café da manhã" */
  contributors: string[]
  hint?: string
}

export interface NutritionCoverage {
  date: string
  categories: CoverageCategory[]
  /** at most 1–2 gentle improvement observations */
  gaps: { text: string; oneTapAction: { label: string; items: string[]; tags: CoverageTag[] } }[]
}

export interface NextBestAction {
  id: string
  title: string
  description: string
  kind: 'hidratacao' | 'checkin' | 'refeicao' | 'plano' | 'mensagem' | 'relatorio'
  to?: string
}

export type SignalKind =
  | 'apetite'
  | 'refeicoes'
  | 'hidratacao'
  | 'digestivo'
  | 'cabelo'
  | 'variedade'

export interface AttentionSignal {
  id: Id
  patientId: Id
  createdAt: string
  kind: SignalKind
  title: string
  /** explainability: exactly why the signal appeared */
  why: string
  status: 'ativo' | 'em_acompanhamento' | 'resolvido'
}

export type ReviewPriority = 'revisar_agora' | 'revisar_hoje' | 'acompanhar' | 'estavel'

// ---------------------------------------------------------------------------
// Communication & care team
// ---------------------------------------------------------------------------

export interface Message {
  id: Id
  threadId: Id
  fromUserId: Id
  senderRole: Role
  senderName: string
  body: string
  sentAt: string
  attachment?: { kind: 'relatorio' | 'resumo' | 'foto' | 'handoff'; label: string }
  read: boolean
}

export interface MessageThread {
  id: Id
  patientId: Id
  /** patient ↔ nutritionist or patient ↔ physician or nutritionist ↔ physician */
  kind: 'nutricionista' | 'medico' | 'handoff'
  participantIds: Id[]
}

export interface ProfessionalNote {
  id: Id
  patientId: Id
  authorId: Id
  authorName: string
  body: string
  createdAt: string
  kind: 'nota' | 'revisao' | 'handoff'
}

// ---------------------------------------------------------------------------
// Reports & timeline
// ---------------------------------------------------------------------------

export interface TrendSection {
  label: string
  trend: 'melhorando' | 'estavel' | 'oscilando' | 'reduzindo'
  note: string
}

export interface WeeklyReport {
  id: Id
  patientId: Id
  weekStart: string
  weekEnd: string
  title: string
  summary: string
  appetite: TrendSection
  eating: TrendSection
  hydration: TrendSection
  consistency: TrendSection
  wellbeing: string[]
  hair?: string
  wins: string[]
  attention: string[]
  nextFocus: string
  sharedWithProfessional: boolean
}

export type TimelineKind =
  | 'tratamento'
  | 'plano'
  | 'checkin'
  | 'sintoma'
  | 'revisao'
  | 'cabelo'
  | 'meta'
  | 'relatorio'
  | 'apetite'
  | 'mensagem'

export interface TimelineEvent {
  id: Id
  patientId: Id
  date: string
  kind: TimelineKind
  title: string
  description?: string
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export type NotificationKind =
  | 'plano_pronto'
  | 'plano_revisado'
  | 'relatorio_pronto'
  | 'checkin_lembrete'
  | 'mensagem'
  | 'revisao_solicitada'

export interface AppNotification {
  id: Id
  forRole: Role
  kind: NotificationKind
  title: string
  body: string
  at: string
  read: boolean
  to?: string
}

// ---------------------------------------------------------------------------
// AI
// ---------------------------------------------------------------------------

export type SafetyCategory =
  | 'execucao_nutricional'
  | 'educacao'
  | 'substituicao'
  | 'relato_sintoma'
  | 'decisao_medicacao'
  | 'pedido_diagnostico'
  | 'urgencia_potencial'

export interface AIMemoryItem {
  id: Id
  patientId: Id
  text: string
  source: 'onboarding' | 'observado' | 'correcao' | 'manual'
  createdAt: string
}

export interface AIChatMessage {
  id: Id
  role: 'user' | 'assistant'
  body: string
  at: string
  category?: SafetyCategory
  /** optional call-to-action rendered under an assistant message */
  action?: { label: string; to: string }
}

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export interface AuditEvent {
  id: Id
  at: string
  actorId: Id
  actorName: string
  action: string
  entity: string
  entityId: Id
  previousValue?: string
  newValue?: string
}

// ---------------------------------------------------------------------------
// Demo
// ---------------------------------------------------------------------------

export type DemoScenario =
  | 'semana_normal'
  | 'apetite_baixo'
  | 'dificuldade_jantar'
  | 'fora_de_casa'
  | 'cabelo'
  | 'plano_revisado'
  | 'medico_revisar'

export interface OnboardingAnswers {
  ageConfirmed: boolean
  goals: string[]
  supervised: boolean | null
  treatmentLabel: string
  treatmentStart: string
  physicianName: string
  appetiteChange: 'diminuiu_muito' | 'diminuiu' | 'igual' | 'aumentou' | null
  mealsPerDay: number
  likes: string[]
  dislikes: string[]
  restrictions: string[]
  commonFoods: string[]
  cookingFrequency: PatientProfile['cookingFrequency'] | null
  cookingSkill: PatientProfile['cookingSkill'] | null
  prepTime: PatientProfile['prepTime'] | null
  budget: BudgetTier | null
  workRoutine: string
  eatsOut: string[]
  hydrationHabit: HydrationLevel | null
  symptoms: Symptom[]
  energy: EnergyLevel | null
  hairConcern: boolean
  hairNotes: string[]
  hasNutritionist: boolean | null
  hasPhysician: boolean | null
}
