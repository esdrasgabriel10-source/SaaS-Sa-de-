import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, Sparkles } from 'lucide-react'
import type {
  HairObservation,
  HydrationLevel,
  EnergyLevel,
  BudgetTier,
  OnboardingAnswers,
  Symptom,
} from '@/domain/types'
import { useAppStore } from '@/state/store'
import { brand } from '@/config/brand'
import { FOODS } from '@/data/foods'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DemoBadge } from '@/components/ui/Display'
import { Field, Input, OptionCards } from '@/components/ui/Form'
import { OnboardingShell } from '@/components/onboarding/OnboardingShell'
import { StepScreen } from '@/components/onboarding/StepScreen'
import { StepFooter } from '@/components/onboarding/StepFooter'
import { ChipGrid } from '@/components/onboarding/ChipGrid'

// ---------------------------------------------------------------------------
// Flow constants
// ---------------------------------------------------------------------------

const DRAFT_KEY = 'nura-onboarding-draft-v1'
const TOTAL_STEPS = 18
const AUTO_ADVANCE_MS = 250

type AppetiteChange = NonNullable<OnboardingAnswers['appetiteChange']>
type CookingFrequency = NonNullable<OnboardingAnswers['cookingFrequency']>
type CookingSkill = NonNullable<OnboardingAnswers['cookingSkill']>
type PrepTime = NonNullable<OnboardingAnswers['prepTime']>
type YesNo = 'sim' | 'nao'
type SymptomOption = Symptom | 'nenhum'

const EMPTY_ANSWERS: OnboardingAnswers = {
  ageConfirmed: false,
  goals: [],
  supervised: null,
  treatmentLabel: '',
  treatmentStart: '',
  physicianName: '',
  appetiteChange: null,
  mealsPerDay: 0,
  likes: [],
  dislikes: [],
  restrictions: [],
  commonFoods: [],
  cookingFrequency: null,
  cookingSkill: null,
  prepTime: null,
  budget: null,
  workRoutine: '',
  eatsOut: [],
  hydrationHabit: null,
  symptoms: [],
  energy: null,
  hairConcern: false,
  hairNotes: [],
  hasNutritionist: null,
  hasPhysician: null,
}

interface OnboardingDraft {
  step: number
  answers: OnboardingAnswers
  noRestrictions: boolean
  noSymptoms: boolean
  hairObservation: HairObservation | null
}

function loadDraft(): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>
    if (!parsed || typeof parsed !== 'object' || typeof parsed.answers !== 'object') return null
    return {
      step:
        typeof parsed.step === 'number'
          ? Math.min(Math.max(Math.round(parsed.step), 1), TOTAL_STEPS)
          : 1,
      answers: { ...EMPTY_ANSWERS, ...parsed.answers },
      noRestrictions: Boolean(parsed.noRestrictions),
      noSymptoms: Boolean(parsed.noSymptoms),
      hairObservation: parsed.hairObservation ?? null,
    }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

const GOAL_OPTIONS = [
  { value: 'Manter uma alimentação adequada durante o tratamento', label: 'Manter uma alimentação adequada durante o tratamento', emoji: '🍽️' },
  { value: 'Organizar minhas refeições', label: 'Organizar minhas refeições', emoji: '🗓️' },
  { value: 'Melhorar minha ingestão de proteína', label: 'Melhorar minha ingestão de proteína', emoji: '🥚' },
  { value: 'Lidar melhor com pouco apetite', label: 'Lidar melhor com pouco apetite', emoji: '🌤️' },
  { value: 'Acompanhar sintomas', label: 'Acompanhar sintomas', emoji: '📋' },
  { value: 'Cuidar melhor da minha saúde geral', label: 'Cuidar melhor da minha saúde geral', emoji: '💚' },
  { value: 'Preocupação com queda de cabelo', label: 'Preocupação com queda de cabelo', emoji: '💇' },
  { value: 'Outro', label: 'Outro', emoji: '✨' },
]

const TREATMENT_LABEL_OPTIONS = [
  { value: 'Tratamento com GLP-1 acompanhado', label: 'Tratamento com GLP-1 acompanhado' },
  { value: 'Tratamento com GIP/GLP-1 acompanhado', label: 'Tratamento com GIP/GLP-1 acompanhado' },
  { value: 'Prefiro não especificar', label: 'Prefiro não especificar' },
]

const APPETITE_OPTIONS: { value: AppetiteChange; label: string; description?: string; emoji?: string }[] = [
  { value: 'diminuiu_muito', label: 'Diminuiu muito', description: 'Quase sem fome na maior parte dos dias', emoji: '🌘' },
  { value: 'diminuiu', label: 'Diminuiu um pouco', emoji: '🌗' },
  { value: 'igual', label: 'Está parecido com antes', emoji: '🌕' },
  { value: 'aumentou', label: 'Aumentou', emoji: '🌔' },
]

const MEALS_OPTIONS: { value: '2' | '3' | '4' | '5'; label: string; description?: string }[] = [
  { value: '2', label: '2 refeições' },
  { value: '3', label: '3 refeições' },
  { value: '4', label: '4 refeições' },
  { value: '5', label: '5 refeições' },
]

const LIKE_OPTIONS = [...FOODS.map((f) => f.name), 'Vitamina', 'Sopa']
const DISLIKE_OPTIONS = [...LIKE_OPTIONS, 'Fígado']

const NONE_RESTRICTION = 'nenhuma'
const RESTRICTION_OPTIONS = [
  { value: 'Alergia a lactose', label: 'Alergia a lactose' },
  { value: 'Alergia a glúten', label: 'Alergia a glúten' },
  { value: 'Vegetariana', label: 'Vegetariana' },
  { value: 'Vegana', label: 'Vegana' },
  { value: 'Outra restrição', label: 'Outra restrição' },
  { value: NONE_RESTRICTION, label: 'Nenhuma restrição' },
]

const COMMON_FOOD_OPTIONS = [
  'Arroz',
  'Feijão',
  'Ovos',
  'Frango',
  'Carne',
  'Pão',
  'Tapioca',
  'Iogurte',
  'Frutas',
  'Legumes',
  'Sopa',
]

const COOKING_FREQUENCY_OPTIONS: { value: CookingFrequency; label: string }[] = [
  { value: 'raramente', label: 'Raramente — quase não cozinho' },
  { value: 'algumas_vezes', label: 'Algumas vezes na semana' },
  { value: 'quase_sempre', label: 'Quase sempre' },
]

const COOKING_SKILL_OPTIONS: { value: CookingSkill; label: string }[] = [
  { value: 'basica', label: 'Básica — o essencial resolve' },
  { value: 'intermediaria', label: 'Intermediária — me viro bem' },
  { value: 'avancada', label: 'Avançada — gosto de cozinhar' },
]

const PREP_TIME_OPTIONS: { value: PrepTime; label: string }[] = [
  { value: 'ate_15', label: 'Até 15 minutos' },
  { value: 'ate_30', label: 'Até 30 minutos' },
  { value: 'mais_30', label: 'Mais de 30 minutos' },
]

const BUDGET_OPTIONS: { value: BudgetTier; label: string; description?: string; emoji?: string }[] = [
  { value: 'economico', label: 'Priorizar opções econômicas', description: 'Sugestões que rendem e pesam menos no bolso', emoji: '🛒' },
  { value: 'moderado', label: 'Equilibrar custo e variedade', emoji: '⚖️' },
  { value: 'flexivel', label: 'Tenho flexibilidade', description: 'Pode sugerir sem se prender ao preço', emoji: '🧺' },
]

const EATS_OUT_OPTIONS = [
  'Almoço fora na semana',
  'Jantar fora no fim de semana',
  'Peço delivery',
  'Quase nunca como fora',
]

const HYDRATION_OPTIONS: { value: HydrationLevel; label: string; description?: string; emoji?: string }[] = [
  { value: 'pouca', label: 'Bebo pouca água', description: 'Lembrar de beber é um desafio', emoji: '🌵' },
  { value: 'razoavel', label: 'Razoável', emoji: '💧' },
  { value: 'boa', label: 'Bebo bastante água', emoji: '🌊' },
]

const NONE_SYMPTOM: SymptomOption = 'nenhum'
const SYMPTOM_OPTIONS: { value: SymptomOption; label: string }[] = [
  { value: 'nausea', label: 'Enjoo' },
  { value: 'constipacao', label: 'Prisão de ventre' },
  { value: 'diarreia', label: 'Diarreia' },
  { value: 'desconforto_estomacal', label: 'Desconforto no estômago' },
  { value: NONE_SYMPTOM, label: 'Nenhum desses' },
]

const ENERGY_OPTIONS: { value: EnergyLevel; label: string; emoji?: string }[] = [
  { value: 'muito_baixa', label: 'Muito baixa', emoji: '🪫' },
  { value: 'baixa', label: 'Mais baixa que o normal', emoji: '🔅' },
  { value: 'normal', label: 'Normal', emoji: '🔆' },
  { value: 'boa', label: 'Boa', emoji: '⚡' },
]

const HAIR_OPTIONS: { value: HairObservation; label: string }[] = [
  { value: 'nenhuma', label: 'Não notei nada diferente' },
  { value: 'talvez', label: 'Talvez, estou de olho' },
  { value: 'aumento', label: 'Sim, notei mais queda' },
  { value: 'nao_responder', label: 'Prefiro não responder' },
]

const HAIR_NOTE_OPTIONS = [
  'Mais fios no travesseiro',
  'Mais fios no banho',
  'Percebi falhas',
  'Prefiro só acompanhar',
]

const YES_NO_OPTIONS: { value: YesNo; label: string }[] = [
  { value: 'sim', label: 'Sim' },
  { value: 'nao', label: 'Ainda não' },
]

// ---------------------------------------------------------------------------
// Final observations — always exactly 3
// ---------------------------------------------------------------------------

function buildObservations(
  answers: OnboardingAnswers,
): { emoji: string; text: string }[] {
  const out: { emoji: string; text: string }[] = []
  if (answers.appetiteChange === 'diminuiu_muito' || answers.appetiteChange === 'diminuiu') {
    out.push({
      emoji: '🍽️',
      text: 'Seu apetite é menor do que antes — o plano vai priorizar refeições fáceis nos horários difíceis.',
    })
  }
  if (answers.goals.some((g) => g.toLowerCase().includes('proteína'))) {
    out.push({
      emoji: '🥚',
      text: 'Proteína no café da manhã pode ser uma prioridade útil para discutir dentro do seu plano.',
    })
  }
  if (answers.hydrationHabit === 'pouca') {
    out.push({
      emoji: '💧',
      text: 'Pequenos goles ao longo do dia vão aparecer como lembretes gentis.',
    })
  }
  if (answers.hairConcern) {
    out.push({
      emoji: '💇',
      text: 'Vamos registrar suas observações de cabelo para seus profissionais enxergarem o período completo.',
    })
  }
  if (answers.symptoms.length > 0) {
    out.push({
      emoji: '🌿',
      text: 'Com base no que você contou, refeições mais gentis com o estômago vão aparecer primeiro.',
    })
  }
  if (answers.cookingFrequency === 'raramente') {
    out.push({
      emoji: '⏱️',
      text: 'Sua rotina pede praticidade — as sugestões vão priorizar preparos rápidos ou quase prontos.',
    })
  }
  if (answers.budget === 'economico') {
    out.push({
      emoji: '🛒',
      text: 'As ideias de mercado vão priorizar opções econômicas que rendem a semana.',
    })
  }
  const fallbacks = [
    { emoji: '🌱', text: 'Seu plano começa simples e se ajusta ao que você registrar — no seu ritmo.' },
    { emoji: '💬', text: `${brand.principle} Cada ajuste do plano vem com o porquê.` },
    { emoji: '✨', text: 'Você pode revisar qualquer resposta depois, direto no seu perfil.' },
  ]
  for (const fb of fallbacks) {
    if (out.length >= 3) break
    out.push(fb)
  }
  return out.slice(0, 3)
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function OnboardingPage() {
  const navigate = useNavigate()
  const completeOnboarding = useAppStore((s) => s.completeOnboarding)

  const [draft] = useState(loadDraft)
  const [step, setStep] = useState(draft?.step ?? 1)
  const [answers, setAnswers] = useState<OnboardingAnswers>(draft?.answers ?? EMPTY_ANSWERS)
  const [noRestrictions, setNoRestrictions] = useState(draft?.noRestrictions ?? false)
  const [noSymptoms, setNoSymptoms] = useState(draft?.noSymptoms ?? false)
  const [hairObservation, setHairObservation] = useState<HairObservation | null>(
    draft?.hairObservation ?? null,
  )
  const [blocked, setBlocked] = useState(false)

  // autosave draft on every change
  useEffect(() => {
    const payload: OnboardingDraft = { step, answers, noRestrictions, noSymptoms, hairObservation }
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload))
    } catch {
      // storage unavailable — the flow still works, just without resume
    }
  }, [step, answers, noRestrictions, noSymptoms, hairObservation])

  // auto-advance timer for single-choice screens
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
    },
    [],
  )
  const cancelAdvance = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current)
      advanceTimer.current = null
    }
  }
  const next = () => {
    cancelAdvance()
    setStep((s) => Math.min(TOTAL_STEPS, s + 1))
  }
  const queueAdvance = () => {
    cancelAdvance()
    advanceTimer.current = setTimeout(() => {
      advanceTimer.current = null
      setStep((s) => Math.min(TOTAL_STEPS, s + 1))
    }, AUTO_ADVANCE_MS)
  }
  const goBack = () => {
    cancelAdvance()
    if (blocked) {
      setBlocked(false)
      return
    }
    setStep((s) => Math.max(1, s - 1))
  }

  const patch = (p: Partial<OnboardingAnswers>) => setAnswers((a) => ({ ...a, ...p }))
  const pickAndGo = (p: Partial<OnboardingAnswers>) => {
    patch(p)
    queueAdvance()
  }

  const finish = () => {
    completeOnboarding(answers)
    try {
      localStorage.removeItem(DRAFT_KEY)
    } catch {
      // ignore — draft cleanup is best-effort
    }
    navigate('/app/hoje')
  }

  const progressPct = Math.round(((step - 1) / (TOTAL_STEPS - 1)) * 100)
  const hairConcernActive = hairObservation === 'talvez' || hairObservation === 'aumento'

  // ------------------------------------------------------------------
  // Screens
  // ------------------------------------------------------------------

  const renderBlocked = () => (
    <StepScreen
      kicker="Só um detalhe"
      title="Por enquanto, este espaço é para maiores de 18 anos."
      subtitle={`Obrigado pela sinceridade. O ${brand.name} foi pensado para adultos em tratamento acompanhado por profissionais. Se quiser cuidar da sua alimentação agora, conversar com um profissional de saúde é o melhor caminho para a sua fase.`}
      footer={
        <Button variant="secondary" size="lg" full onClick={() => navigate('/')}>
          Voltar para o início
        </Button>
      }
    >
      <div className="flex justify-center py-6 text-5xl" aria-hidden>
        💙
      </div>
    </StepScreen>
  )

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="flex flex-1 animate-fade-up flex-col items-center justify-center pb-10 text-center">
            <span
              aria-hidden
              className="flex size-16 items-center justify-center rounded-3xl bg-brand-600 text-3xl font-extrabold text-white shadow-lift"
            >
              {brand.name.charAt(0)}
            </span>
            <p className="mt-3 text-sm font-extrabold uppercase tracking-[0.2em] text-brand-700">
              {brand.name}
            </p>
            <DemoBadge className="mt-4" />
            <h1 className="mt-7 max-w-sm text-[24px] font-extrabold leading-snug tracking-tight text-ink-900 text-balance">
              Vamos entender sua rotina para montar uma experiência que realmente se adapte a você.
            </h1>
            <p className="mt-3 text-sm text-ink-500">Leva menos de 3 minutos.</p>
            <div className="mt-9 w-full">
              <Button size="lg" full onClick={next}>
                Começar
              </Button>
            </div>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-ink-400">
              Sem julgamentos por aqui — só perguntas que ajudam seu plano a fazer sentido.
            </p>
          </div>
        )

      case 2:
        return (
          <StepScreen
            kicker="Para começar"
            title="Este espaço foi feito para adultos."
            subtitle="Antes de seguir: você tem 18 anos ou mais?"
          >
            <OptionCards<YesNo>
              options={[
                { value: 'sim', label: 'Tenho 18 anos ou mais', emoji: '✅' },
                { value: 'nao', label: 'Ainda não', emoji: '🌱' },
              ]}
              value={blocked ? ['nao'] : answers.ageConfirmed ? ['sim'] : []}
              onChange={([v]) => {
                if (!v) return
                if (v === 'sim') {
                  setBlocked(false)
                  pickAndGo({ ageConfirmed: true })
                } else {
                  cancelAdvance()
                  patch({ ageConfirmed: false })
                  setBlocked(true)
                }
              }}
            />
          </StepScreen>
        )

      case 3: {
        return (
          <StepScreen
            kicker="Seus objetivos"
            title="O que você quer cuidar por aqui?"
            subtitle="Escolha tudo que fizer sentido — é isso que orienta seu plano."
            footer={
              <StepFooter onContinue={next} disabled={answers.goals.length === 0} />
            }
          >
            <OptionCards<string>
              multi
              options={GOAL_OPTIONS}
              value={answers.goals}
              onChange={(goals) => patch({ goals })}
            />
          </StepScreen>
        )
      }

      case 4: {
        const supervisedValue: YesNo[] =
          answers.supervised === null ? [] : [answers.supervised ? 'sim' : 'nao']
        return (
          <StepScreen
            kicker="Contexto de tratamento"
            title="Você está atualmente em tratamento acompanhado por um médico?"
            subtitle="Sem detalhes de dose — só o contexto geral, para o plano acompanhar seu momento."
            footer={
              answers.supervised === true ? (
                <StepFooter onContinue={next} disabled={!answers.treatmentLabel} />
              ) : undefined
            }
          >
            <div className="space-y-5">
              <OptionCards<YesNo>
                options={YES_NO_OPTIONS}
                value={supervisedValue}
                onChange={([v]) => {
                  if (!v) return
                  if (v === 'sim') {
                    cancelAdvance()
                    patch({ supervised: true })
                  } else {
                    pickAndGo({ supervised: false })
                  }
                }}
              />

              {answers.supervised === true && (
                <div className="animate-fade-in space-y-5">
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-ink-700">Qual descreve melhor?</p>
                    <OptionCards<string>
                      options={TREATMENT_LABEL_OPTIONS}
                      value={answers.treatmentLabel ? [answers.treatmentLabel] : []}
                      onChange={([v]) => v && patch({ treatmentLabel: v })}
                    />
                  </div>
                  <Field
                    label="Quando começou?"
                    hint="Mês e ano aproximados — tudo bem estimar."
                    htmlFor="treatment-start"
                  >
                    <Input
                      id="treatment-start"
                      type="month"
                      value={answers.treatmentStart}
                      onChange={(e) => patch({ treatmentStart: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="Nome do médico (opcional)"
                    htmlFor="physician-name"
                  >
                    <Input
                      id="physician-name"
                      value={answers.physicianName}
                      placeholder="Ex.: Dra. Carla Menezes"
                      onChange={(e) => patch({ physicianName: e.target.value })}
                    />
                  </Field>
                </div>
              )}

              <Card tone="sage" className="flex items-start gap-2.5 p-3.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden />
                <p className="text-xs leading-relaxed text-ink-700">
                  Decisões sobre dose e medicação pertencem sempre ao seu médico — aqui a gente
                  cuida da alimentação.
                </p>
              </Card>
            </div>
          </StepScreen>
        )
      }

      case 5:
        return (
          <StepScreen
            kicker="Apetite"
            title="Como seu apetite mudou desde o início do tratamento?"
            subtitle="Não existe resposta certa — é só para o plano acompanhar você."
          >
            <OptionCards<AppetiteChange>
              options={APPETITE_OPTIONS}
              value={answers.appetiteChange ? [answers.appetiteChange] : []}
              onChange={([v]) => v && pickAndGo({ appetiteChange: v })}
            />
          </StepScreen>
        )

      case 6:
        return (
          <StepScreen
            kicker="Rotina de refeições"
            title="Quantas refeições costumam caber no seu dia?"
            subtitle="A gente monta o plano em volta da sua rotina real, não o contrário."
          >
            <OptionCards<'2' | '3' | '4' | '5'>
              columns={2}
              options={MEALS_OPTIONS}
              value={answers.mealsPerDay > 0 ? [String(answers.mealsPerDay) as '2' | '3' | '4' | '5'] : []}
              onChange={([v]) => v && pickAndGo({ mealsPerDay: Number(v) })}
            />
          </StepScreen>
        )

      case 7: {
        const nothingPicked = answers.likes.length === 0 && answers.dislikes.length === 0
        return (
          <StepScreen
            kicker="Preferências"
            title="O que costuma agradar seu prato?"
            subtitle="Opcional — toque no que combinar com você. Isso deixa as sugestões com a sua cara."
            footer={
              <StepFooter onContinue={next} onSkip={nothingPicked ? next : undefined} />
            }
          >
            <div className="space-y-6">
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-ink-700">Gosto de…</p>
                <ChipGrid
                  ariaLabel="Comidas que você gosta"
                  options={LIKE_OPTIONS}
                  value={answers.likes}
                  onChange={(likes) =>
                    setAnswers((a) => ({
                      ...a,
                      likes,
                      dislikes: a.dislikes.filter((d) => !likes.includes(d)),
                    }))
                  }
                />
              </div>
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-ink-700">Prefiro evitar…</p>
                <ChipGrid
                  ariaLabel="Comidas que você prefere evitar"
                  options={DISLIKE_OPTIONS}
                  value={answers.dislikes}
                  onChange={(dislikes) =>
                    setAnswers((a) => ({
                      ...a,
                      dislikes,
                      likes: a.likes.filter((l) => !dislikes.includes(l)),
                    }))
                  }
                />
              </div>
            </div>
          </StepScreen>
        )
      }

      case 8: {
        const hasAnswer = noRestrictions || answers.restrictions.length > 0
        return (
          <StepScreen
            kicker="Restrições"
            title="Alguma restrição alimentar que a gente deve respeitar?"
            subtitle="Suas sugestões nunca vão contra isso."
            footer={
              <StepFooter onContinue={next} onSkip={hasAnswer ? undefined : next} />
            }
          >
            <OptionCards<string>
              multi
              options={RESTRICTION_OPTIONS}
              value={noRestrictions ? [NONE_RESTRICTION] : answers.restrictions}
              onChange={(nextValues) => {
                const pickedNone = nextValues.includes(NONE_RESTRICTION) && !noRestrictions
                if (pickedNone) {
                  setNoRestrictions(true)
                  patch({ restrictions: [] })
                } else {
                  setNoRestrictions(false)
                  patch({ restrictions: nextValues.filter((r) => r !== NONE_RESTRICTION) })
                }
              }}
            />
          </StepScreen>
        )
      }

      case 9:
        return (
          <StepScreen
            kicker="Dia a dia"
            title="O que costuma aparecer na sua mesa?"
            subtitle="Opcional — toque nas comidas do seu dia a dia. O plano fala a sua língua."
            footer={
              <StepFooter
                onContinue={next}
                onSkip={answers.commonFoods.length === 0 ? next : undefined}
              />
            }
          >
            <ChipGrid
              ariaLabel="Comidas do seu dia a dia"
              options={COMMON_FOOD_OPTIONS}
              value={answers.commonFoods}
              onChange={(commonFoods) => patch({ commonFoods })}
            />
          </StepScreen>
        )

      case 10: {
        const complete =
          answers.cookingFrequency !== null &&
          answers.cookingSkill !== null &&
          answers.prepTime !== null
        return (
          <StepScreen
            kicker="Cozinha"
            title="Como é sua relação com a cozinha?"
            subtitle="Três respostas rápidas — para sugerir preparos que cabem na sua vida."
            footer={<StepFooter onContinue={next} disabled={!complete} />}
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-ink-700">Com que frequência você cozinha?</p>
                <OptionCards<CookingFrequency>
                  columns={1}
                  options={COOKING_FREQUENCY_OPTIONS}
                  value={answers.cookingFrequency ? [answers.cookingFrequency] : []}
                  onChange={([v]) => v && patch({ cookingFrequency: v })}
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-ink-700">Na cozinha, você se considera…</p>
                <OptionCards<CookingSkill>
                  columns={1}
                  options={COOKING_SKILL_OPTIONS}
                  value={answers.cookingSkill ? [answers.cookingSkill] : []}
                  onChange={([v]) => v && patch({ cookingSkill: v })}
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-ink-700">
                  Quanto tempo costuma ter para preparar?
                </p>
                <OptionCards<PrepTime>
                  columns={1}
                  options={PREP_TIME_OPTIONS}
                  value={answers.prepTime ? [answers.prepTime] : []}
                  onChange={([v]) => v && patch({ prepTime: v })}
                />
              </div>
            </div>
          </StepScreen>
        )
      }

      case 11:
        return (
          <StepScreen
            kicker="Mercado"
            title="Sobre as compras, o que faz mais sentido para você?"
            subtitle="Isso ajuda as sugestões a caberem na sua vida — sem perguntas sobre renda."
          >
            <OptionCards<BudgetTier>
              options={BUDGET_OPTIONS}
              value={answers.budget ? [answers.budget] : []}
              onChange={([v]) => v && pickAndGo({ budget: v })}
            />
          </StepScreen>
        )

      case 12:
        return (
          <StepScreen
            kicker="Rotina de vida"
            title="Como é a sua rotina?"
            subtitle="O plano se encaixa nos seus horários — não o contrário."
            footer={<StepFooter onContinue={next} />}
          >
            <div className="space-y-6">
              <Field
                label="Seu dia a dia de trabalho"
                hint="Opcional — do seu jeito, em poucas palavras."
                htmlFor="work-routine"
              >
                <Input
                  id="work-routine"
                  value={answers.workRoutine}
                  placeholder="Ex.: escritório híbrido, plantões, home office…"
                  onChange={(e) => patch({ workRoutine: e.target.value })}
                />
              </Field>
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-ink-700">Comer fora faz parte da semana?</p>
                <ChipGrid
                  ariaLabel="Padrões de comer fora"
                  options={EATS_OUT_OPTIONS}
                  value={answers.eatsOut}
                  onChange={(eatsOut) => patch({ eatsOut })}
                />
              </div>
            </div>
          </StepScreen>
        )

      case 13:
        return (
          <StepScreen
            kicker="Hidratação"
            title="E a água, como anda num dia comum?"
            subtitle="Só para saber de onde a gente parte — lembretes serão sempre gentis."
          >
            <OptionCards<HydrationLevel>
              options={HYDRATION_OPTIONS}
              value={answers.hydrationHabit ? [answers.hydrationHabit] : []}
              onChange={([v]) => v && pickAndGo({ hydrationHabit: v })}
            />
          </StepScreen>
        )

      case 14: {
        const hasAnswer = noSymptoms || answers.symptoms.length > 0
        return (
          <StepScreen
            kicker="Conforto digestivo"
            title="Nas últimas semanas, algum desconforto apareceu?"
            subtitle="Opcional — é só observação, sem alarme. Ajuda a ajustar texturas e horários."
            footer={
              <StepFooter onContinue={next} onSkip={hasAnswer ? undefined : next} />
            }
          >
            <OptionCards<SymptomOption>
              multi
              options={SYMPTOM_OPTIONS}
              value={noSymptoms ? [NONE_SYMPTOM] : answers.symptoms}
              onChange={(nextValues) => {
                const pickedNone = nextValues.includes(NONE_SYMPTOM) && !noSymptoms
                if (pickedNone) {
                  setNoSymptoms(true)
                  patch({ symptoms: [] })
                } else {
                  setNoSymptoms(false)
                  patch({
                    symptoms: nextValues.filter((s): s is Symptom => s !== NONE_SYMPTOM),
                  })
                }
              }}
            />
          </StepScreen>
        )
      }

      case 15:
        return (
          <StepScreen
            kicker="Energia"
            title="Como anda sua energia no dia a dia?"
            subtitle="Isso ajuda a calibrar o tamanho e o esforço das refeições."
          >
            <OptionCards<EnergyLevel>
              options={ENERGY_OPTIONS}
              value={answers.energy ? [answers.energy] : []}
              onChange={([v]) => v && pickAndGo({ energy: v })}
            />
          </StepScreen>
        )

      case 16:
        return (
          <StepScreen
            kicker="Cabelo"
            title="Você tem notado algo diferente na queda de cabelo?"
            subtitle="Só observação — registrar ajuda seus profissionais a enxergarem o período completo."
            footer={hairConcernActive ? <StepFooter onContinue={next} /> : undefined}
          >
            <div className="space-y-5">
              <OptionCards<HairObservation>
                options={HAIR_OPTIONS}
                value={hairObservation ? [hairObservation] : []}
                onChange={([v]) => {
                  if (!v) return
                  const concern = v === 'talvez' || v === 'aumento'
                  setHairObservation(v)
                  if (concern) {
                    cancelAdvance()
                    patch({ hairConcern: true })
                  } else {
                    patch({ hairConcern: false, hairNotes: [] })
                    queueAdvance()
                  }
                }}
              />
              {hairConcernActive && (
                <div className="animate-fade-in space-y-2.5">
                  <p className="text-sm font-semibold text-ink-700">
                    O que você percebeu? (opcional)
                  </p>
                  <ChipGrid
                    ariaLabel="Observações sobre o cabelo"
                    options={HAIR_NOTE_OPTIONS}
                    value={answers.hairNotes}
                    onChange={(hairNotes) => patch({ hairNotes })}
                  />
                </div>
              )}
            </div>
          </StepScreen>
        )

      case 17: {
        const complete = answers.hasNutritionist !== null && answers.hasPhysician !== null
        return (
          <StepScreen
            kicker="Cuidado profissional"
            title="Quem já está com você nesse cuidado?"
            subtitle="Se quiser, dá para convidar sua equipe depois — tudo no seu tempo."
            footer={<StepFooter onContinue={next} disabled={!complete} />}
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-ink-700">Você já tem nutricionista?</p>
                <OptionCards<YesNo>
                  columns={2}
                  options={YES_NO_OPTIONS}
                  value={
                    answers.hasNutritionist === null
                      ? []
                      : [answers.hasNutritionist ? 'sim' : 'nao']
                  }
                  onChange={([v]) => v && patch({ hasNutritionist: v === 'sim' })}
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-ink-700">
                  E médico acompanhando o tratamento?
                </p>
                <OptionCards<YesNo>
                  columns={2}
                  options={YES_NO_OPTIONS}
                  value={
                    answers.hasPhysician === null ? [] : [answers.hasPhysician ? 'sim' : 'nao']
                  }
                  onChange={([v]) => v && patch({ hasPhysician: v === 'sim' })}
                />
              </div>
            </div>
          </StepScreen>
        )
      }

      case 18: {
        const observations = buildObservations(answers)
        return (
          <StepScreen
            kicker="Tudo pronto"
            title="Entendi sua rotina."
            subtitle="Com base no que você contou, três coisas que seu plano já vai levar em conta:"
            footer={
              <StepFooter
                label="Criar meu dia"
                onContinue={finish}
                hint="Seu plano inicial poderá ser revisado pela sua equipe de cuidado."
              />
            }
          >
            <ul className="space-y-3">
              {observations.map((obs, i) => (
                <li
                  key={obs.text}
                  className="animate-fade-up"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <Card tone="sage" className="flex items-start gap-3 p-4">
                    <span
                      aria-hidden
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl2 bg-white text-lg shadow-soft"
                    >
                      {obs.emoji}
                    </span>
                    <p className="pt-0.5 text-sm leading-relaxed text-ink-700">{obs.text}</p>
                  </Card>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-2 rounded-xl2 bg-brand-50 p-3.5">
              <Sparkles className="size-4 shrink-0 text-brand-600" aria-hidden />
              <p className="text-xs leading-relaxed text-ink-700">
                Nada disso é fixo: seu plano se adapta ao que você registrar, sempre com explicação.
              </p>
            </div>
          </StepScreen>
        )
      }

      default:
        return null
    }
  }

  return (
    <OnboardingShell
      progressPct={progressPct}
      showBack={blocked || step > 1}
      onBack={goBack}
    >
      <div key={blocked ? 'blocked' : step} className="flex flex-1 flex-col">
        {blocked ? renderBlocked() : renderStep()}
      </div>
    </OnboardingShell>
  )
}
