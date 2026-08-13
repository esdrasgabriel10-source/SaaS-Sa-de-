import type {
  AIChatMessage,
  AIMemoryItem,
  AppNotification,
  AuditEvent,
  DailyCheckIn,
  DemoScenario,
  HydrationLog,
  MealLog,
  MealPlanVersion,
  MealSlot,
  Message,
  MessageThread,
  PatientProfile,
  PlannedMeal,
  ProfessionalNote,
  QuickMeal,
  TimelineEvent,
  User,
  WeeklyReport,
} from '@/domain/types'
import { daysAgoDateTime, daysAgoISO, weekdayName } from '@/lib/dates'

/**
 * Demo seed — ~4 weeks of realistic fictional history for the demo patient,
 * generated relative to "today" so the product always feels alive.
 * All people and data here are fictional.
 */

export interface DemoDb {
  users: User[]
  profile: PatientProfile
  checkIns: DailyCheckIn[]
  mealLogs: MealLog[]
  hydration: HydrationLog[]
  planVersions: MealPlanVersion[]
  quickMeals: QuickMeal[]
  threads: MessageThread[]
  messages: Message[]
  notes: ProfessionalNote[]
  reports: WeeklyReport[]
  timeline: TimelineEvent[]
  notifications: AppNotification[]
  aiMemory: AIMemoryItem[]
  chat: AIChatMessage[]
  audit: AuditEvent[]
  scenario: DemoScenario
  onboardingDone: boolean
  reportSeenIds: string[]
}

// Deterministic RNG so the demo is stable between reloads.
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const USERS: User[] = [
  { id: 'u-ana', role: 'patient', name: 'Ana Martins', firstName: 'Ana', avatarHue: 174 },
  {
    id: 'u-marina',
    role: 'nutritionist',
    name: 'Dra. Marina Costa',
    firstName: 'Marina',
    credential: 'Nutricionista · CRN 12345 (fictício)',
    avatarHue: 152,
  },
  {
    id: 'u-rafael',
    role: 'physician',
    name: 'Dr. Rafael Almeida',
    firstName: 'Rafael',
    credential: 'Médico · CRM 67890 (fictício)',
    avatarHue: 205,
  },
]

const MEAL_TIMES: Record<MealSlot, string> = {
  cafe: '07:30',
  almoco: '12:30',
  lanche: '16:00',
  jantar: '19:30',
}

export const DEMO_PROFILE: PatientProfile = {
  id: 'p-ana',
  userId: 'u-ana',
  name: 'Ana Martins',
  firstName: 'Ana',
  age: 38,
  goals: [
    'manter uma alimentação adequada durante o tratamento',
    'lidar melhor com pouco apetite',
    'preocupação com queda de cabelo',
  ],
  likes: ['iogurte', 'banana', 'frango', 'tapioca', 'sopa'],
  dislikes: ['peixe', 'fígado'],
  restrictions: [],
  mealsPerDay: 4,
  mealTimes: MEAL_TIMES,
  cookingFrequency: 'algumas_vezes',
  cookingSkill: 'intermediaria',
  prepTime: 'ate_15',
  budget: 'moderado',
  workRoutine: 'Escritório híbrido, dias cheios de reunião',
  eatsOutPattern: ['Almoço fora às terças'],
  hairConcern: true,
  treatment: {
    supervised: true,
    treatmentLabel: 'Tratamento com GLP-1 acompanhado pelo médico',
    startedAt: daysAgoISO(88),
    physicianName: 'Dr. Rafael Almeida',
  },
  careTeam: { nutritionistId: 'u-marina', physicianId: 'u-rafael' },
}

// ---------------------------------------------------------------------------
// Plan versions
// ---------------------------------------------------------------------------

function planMeals(variant: 'v1' | 'v2' | 'v3'): PlannedMeal[] {
  const cafe: PlannedMeal = {
    id: 'pm-cafe',
    slot: 'cafe',
    title: 'Ovos mexidos com pão e café com leite',
    description: '2 ovos mexidos, 1 fatia de pão francês e 1 xícara de café com leite.',
    portionHint: '2 ovos · 1 fatia de pão · 1 xícara',
    reason: 'Você come melhor de manhã — começar o dia com proteína aproveita seu melhor horário.',
    recipeId: 'r-ovos-mexidos',
    foods: ['Ovos', 'Pão francês', 'Café com leite'],
    tags: ['proteina', 'base', 'laticinio'],
    effort: 'leve',
    time: MEAL_TIMES.cafe,
    emoji: '🍳',
    alternatives: [
      {
        id: 'alt-cafe-1',
        title: 'Tapioca com queijo',
        description: '1 tapioca média com 1 fatia de queijo minas.',
        tags: ['proteina', 'laticinio', 'base'],
        effort: 'leve',
        reason: 'Mesma presença de proteína, formato que você gosta.',
      },
      {
        id: 'alt-cafe-2',
        title: 'Vitamina de banana com aveia',
        description: '1 copo de leite batido com banana e aveia.',
        tags: ['proteina', 'fruta', 'fibra', 'laticinio'],
        effort: 'minimo',
        reason: 'Opção líquida para manhãs de menos fome.',
      },
    ],
    lightVariant: {
      title: 'Vitamina de banana com aveia',
      description: 'Opção líquida: 1 copo de leite batido com banana e 1 colher de aveia.',
      portionHint: '1 copo',
    },
  }

  const almoco: PlannedMeal = {
    id: 'pm-almoco',
    slot: 'almoco',
    title: 'Arroz, feijão, frango grelhado e salada',
    description: 'O clássico que funciona: porção ajustada ao seu apetite atual.',
    portionHint: '3 col. de arroz · 1 concha de feijão · 1 filé (palma da mão) · salada',
    reason: 'Comida familiar aumenta a chance de completar a refeição.',
    recipeId: 'r-arroz-feijao-frango',
    foods: ['Arroz', 'Feijão', 'Frango grelhado', 'Salada de folhas'],
    tags: ['proteina', 'fibra', 'vegetal', 'base'],
    effort: 'leve',
    time: MEAL_TIMES.almoco,
    emoji: '🍛',
    alternatives: [
      {
        id: 'alt-almoco-1',
        title: 'Salada completa com frango',
        description: 'Folhas, cenoura, tomate e frango desfiado.',
        tags: ['proteina', 'vegetal', 'fibra'],
        effort: 'leve',
        reason: 'Mais vegetais no dia, mesmo tempo de preparo.',
      },
      {
        id: 'alt-almoco-2',
        title: 'Omelete de forno com legumes',
        description: '1 quadrado da omelete que já está pronta na geladeira.',
        tags: ['proteina', 'vegetal', 'laticinio'],
        effort: 'minimo',
        reason: 'Zero preparo na hora — já está pronto.',
      },
    ],
    lightVariant: {
      title: 'Porção reduzida do clássico',
      description: 'Metade da porção usual, com o frango desfiado para facilitar.',
      portionHint: '2 col. de arroz · ½ concha · frango desfiado',
    },
  }

  const lanche: PlannedMeal = {
    id: 'pm-lanche',
    slot: 'lanche',
    title: 'Iogurte com mamão e aveia',
    description: '1 pote de iogurte natural com 2 fatias de mamão e aveia.',
    portionHint: '1 pote · 2 fatias · 1 colher',
    reason: 'Formato pequeno que soma proteína, fruta e fibra de uma vez.',
    recipeId: 'r-iogurte-frutas',
    foods: ['Iogurte natural', 'Mamão', 'Aveia'],
    tags: ['proteina', 'fruta', 'fibra', 'laticinio'],
    effort: 'minimo',
    time: MEAL_TIMES.lanche,
    emoji: '🥣',
    alternatives: [
      {
        id: 'alt-lanche-1',
        title: 'Banana com aveia',
        description: '1 banana amassada com 1 colher de aveia.',
        tags: ['fruta', 'fibra'],
        effort: 'minimo',
        reason: 'Ainda mais simples, sem laticínio.',
      },
      {
        id: 'alt-lanche-2',
        title: 'Queijo com maçã',
        description: '1 fatia de queijo minas + 1 maçã.',
        tags: ['proteina', 'fruta', 'laticinio'],
        effort: 'minimo',
        reason: 'Sem preparo nenhum.',
      },
    ],
  }

  const jantarV1: PlannedMeal = {
    id: 'pm-jantar',
    slot: 'jantar',
    title: 'Frango desfiado com legumes e arroz',
    description: 'Frango desfiado refogado com legumes e uma porção de arroz.',
    portionHint: '3 col. de frango · 4 col. de legumes · 2 col. de arroz',
    reason: 'Jantar completo com proteína e vegetais.',
    recipeId: 'r-frango-desfiado',
    foods: ['Frango grelhado', 'Legumes cozidos', 'Arroz'],
    tags: ['proteina', 'vegetal', 'fibra', 'base'],
    effort: 'medio',
    time: MEAL_TIMES.jantar,
    emoji: '🍗',
    alternatives: [
      {
        id: 'alt-jantar-1',
        title: 'Tapioca com queijo e tomate',
        description: 'Pronta em 7 minutos.',
        tags: ['proteina', 'laticinio', 'base', 'vegetal'],
        effort: 'leve',
        reason: 'Alternativa rápida para noites corridas.',
      },
      {
        id: 'alt-jantar-2',
        title: 'Caldo de feijão reforçado',
        description: 'Feijão batido com 1 ovo e couve.',
        tags: ['proteina', 'fibra', 'vegetal'],
        effort: 'leve',
        reason: 'Usa o que já existe na cozinha.',
      },
    ],
    lightVariant: {
      title: 'Sopa de legumes com frango',
      description: 'Versão em sopa, morna e fácil de consumir.',
      portionHint: '1 prato fundo',
    },
  }

  const jantarV3: PlannedMeal = {
    ...jantarV1,
    title: 'Sopa de legumes com frango',
    description: 'Jantar morno e fácil de consumir — pensado para o fim do dia.',
    portionHint: '1 prato fundo · frango desfiado incluído',
    reason:
      'Nos últimos dias o jantar foi a refeição mais difícil. Sopas tendem a descer melhor à noite.',
    recipeId: 'r-sopa-legumes',
    foods: ['Legumes cozidos', 'Frango grelhado', 'Batata'],
    emoji: '🍲',
    effort: 'leve',
  }

  if (variant === 'v1') return [cafe, almoco, lanche, jantarV1]
  if (variant === 'v2')
    return [cafe, almoco, lanche, { ...jantarV1, effort: 'leve', portionHint: '2 col. de frango · 3 col. de legumes · 2 col. de arroz' }]
  return [cafe, almoco, lanche, jantarV3]
}

function buildPlanVersions(scenario: DemoScenario): MealPlanVersion[] {
  const v3CreatedDaysAgo = scenario === 'plano_revisado' ? 0 : 5
  const versions: MealPlanVersion[] = [
    {
      id: 'plan-v1',
      patientId: 'p-ana',
      version: 1,
      createdAt: daysAgoDateTime(27, '09:10'),
      author: 'ai',
      status: 'revisado',
      reviewedByName: 'Dra. Marina Costa',
      reviewedAt: daysAgoDateTime(26, '14:30'),
      changeSummary: ['Plano inicial criado a partir do seu onboarding.'],
      changeReason:
        'Primeiro plano, montado a partir das suas preferências e da rotina que você descreveu.',
      meals: planMeals('v1'),
      professionalNote: 'Começamos com porções moderadas. Ajustamos conforme a sua resposta.',
      lockedMealIds: [],
    },
    {
      id: 'plan-v2',
      patientId: 'p-ana',
      version: 2,
      createdAt: daysAgoDateTime(13, '10:45'),
      author: 'professional',
      status: 'revisado',
      reviewedByName: 'Dra. Marina Costa',
      reviewedAt: daysAgoDateTime(13, '10:45'),
      changeSummary: ['Porção do jantar reduzida.', 'Jantar marcado como refeição leve.'],
      changeReason:
        'Você relatou menos fome à noite em vários check-ins. Reduzimos a porção do jantar para caber melhor no seu apetite real.',
      meals: planMeals('v2'),
      professionalNote: 'Se o jantar continuar difícil, vamos testar formatos líquidos.',
      lockedMealIds: ['pm-cafe'],
    },
    {
      id: 'plan-v3',
      patientId: 'p-ana',
      version: 3,
      createdAt: daysAgoDateTime(v3CreatedDaysAgo, '08:20'),
      author: 'professional',
      status: 'revisado',
      reviewedByName: 'Dra. Marina Costa',
      reviewedAt: daysAgoDateTime(v3CreatedDaysAgo, '08:20'),
      changeSummary: [
        'Jantar trocado por sopa de legumes com frango.',
        'Café da manhã ganhou alternativa líquida.',
        'Lanche mantido como estava.',
      ],
      changeReason:
        'Nos últimos dias você relatou menos fome no jantar e conseguiu completar apenas parte da refeição. Trocamos o jantar por uma versão em sopa e antecipamos parte da alimentação para o período da manhã.',
      meals: planMeals('v3'),
      professionalNote:
        'Ana, ajustei o jantar para um formato mais fácil. Me conte como foi a experiência esta semana. — Marina',
      lockedMealIds: ['pm-cafe'],
    },
  ]
  return versions
}

// ---------------------------------------------------------------------------
// Daily history
// ---------------------------------------------------------------------------

type DayShape = {
  appetite: DailyCheckIn['appetite']
  energy: DailyCheckIn['energy']
  hydrationCups: number
  eatingEase: DailyCheckIn['eatingEase']
  symptoms: DailyCheckIn['symptoms']
  hair?: DailyCheckIn['hair']
  skipCheckIn?: boolean
  dinnerStruggle?: boolean
  ateOut?: boolean
}

function shapeForDay(daysAgo: number, scenario: DemoScenario, rnd: () => number): DayShape {
  const date = daysAgoISO(daysAgo)
  const weekday = weekdayName(date)
  const isTuesday = weekday === 'terça'

  // Baseline arc: nausea early (weeks 3-4 ago), gradual appetite oscillation,
  // dinner harder in the recent week, hair observation appearing later.
  let shape: DayShape = {
    appetite: rnd() < 0.25 ? 'baixo' : 'normal',
    energy: rnd() < 0.3 ? 'baixa' : 'normal',
    hydrationCups: 4 + Math.floor(rnd() * 5),
    eatingEase: rnd() < 0.25 ? 'mais_ou_menos' : 'tranquilo',
    symptoms: [],
    ateOut: isTuesday,
  }

  if (daysAgo >= 20 && rnd() < 0.35) shape.symptoms = ['nausea']
  if (daysAgo >= 14 && daysAgo < 20 && rnd() < 0.2) shape.symptoms = ['desconforto_estomacal']
  if (daysAgo === 12) shape.hair = 'talvez'
  if (daysAgo === 5) shape.hair = 'aumento'
  if (daysAgo >= 4 && daysAgo <= 9) {
    // recent week: dinner tends to be harder
    if (rnd() < 0.5) {
      shape.appetite = 'baixo'
      shape.dinnerStruggle = true
      shape.eatingEase = 'mais_ou_menos'
    }
  }
  if (rnd() < 0.12) shape.skipCheckIn = true

  // Scenario overlays affect the most recent days (0–3).
  if (daysAgo <= 3) {
    switch (scenario) {
      case 'apetite_baixo':
        shape = {
          ...shape,
          appetite: daysAgo <= 1 ? 'muito_baixo' : 'baixo',
          energy: 'baixa',
          eatingEase: 'dificil',
          dinnerStruggle: true,
          hydrationCups: 3 + Math.floor(rnd() * 2),
          symptoms: daysAgo === 1 ? ['nausea'] : shape.symptoms,
          skipCheckIn: false,
        }
        break
      case 'dificuldade_jantar':
        shape = {
          ...shape,
          appetite: 'baixo',
          dinnerStruggle: true,
          eatingEase: 'mais_ou_menos',
          skipCheckIn: false,
        }
        break
      case 'fora_de_casa':
        shape = { ...shape, ateOut: daysAgo === 0 || isTuesday, skipCheckIn: false }
        break
      case 'cabelo':
        shape = {
          ...shape,
          hair: daysAgo <= 2 ? 'aumento' : shape.hair,
          skipCheckIn: false,
        }
        break
      case 'medico_revisar':
        shape = {
          ...shape,
          appetite: daysAgo <= 2 ? 'muito_baixo' : 'baixo',
          energy: 'muito_baixa',
          eatingEase: 'dificil',
          dinnerStruggle: true,
          hydrationCups: 2 + Math.floor(rnd() * 2),
          symptoms: daysAgo <= 2 ? ['nausea', 'fraqueza'] : shape.symptoms,
          hair: daysAgo === 1 ? 'aumento' : shape.hair,
          skipCheckIn: false,
        }
        break
      case 'semana_normal':
        shape = {
          ...shape,
          appetite: 'normal',
          energy: daysAgo === 0 ? 'boa' : shape.energy,
          eatingEase: 'tranquilo',
          dinnerStruggle: false,
          hydrationCups: 6 + Math.floor(rnd() * 3),
          skipCheckIn: false,
        }
        break
      case 'plano_revisado':
        shape = { ...shape, skipCheckIn: false }
        break
    }
  }

  // Today: check-in not yet done (the user does it live), meals partially logged.
  if (daysAgo === 0) shape.skipCheckIn = true

  return shape
}

const MEAL_ITEM_POOL: Record<MealSlot, { items: string[]; tags: MealLog['tags']; visual: string[] }[]> = {
  cafe: [
    { items: ['Ovos', 'Pão francês', 'Café com leite'], tags: ['proteina', 'base', 'laticinio'], visual: ['🍳', '🥖', '☕'] },
    { items: ['Tapioca', 'Queijo minas', 'Café com leite'], tags: ['base', 'proteina', 'laticinio'], visual: ['🫓', '🧀', '☕'] },
    { items: ['Iogurte natural', 'Banana', 'Aveia'], tags: ['proteina', 'fruta', 'fibra', 'laticinio'], visual: ['🥣', '🍌', '🌾'] },
    { items: ['Vitamina de banana', 'Aveia'], tags: ['proteina', 'fruta', 'fibra', 'laticinio'], visual: ['🥤', '🍌'] },
  ],
  almoco: [
    { items: ['Arroz', 'Feijão', 'Frango grelhado', 'Salada de folhas'], tags: ['base', 'fibra', 'proteina', 'vegetal'], visual: ['🍚', '🫘', '🍗', '🥬'] },
    { items: ['Arroz', 'Feijão', 'Carne moída', 'Legumes cozidos'], tags: ['base', 'fibra', 'proteina', 'vegetal'], visual: ['🍚', '🫘', '🥩', '🥕'] },
    { items: ['Salada completa', 'Frango desfiado', 'Tomate'], tags: ['vegetal', 'proteina', 'fibra'], visual: ['🥗', '🍗', '🍅'] },
    { items: ['Omelete de forno', 'Arroz', 'Salada de folhas'], tags: ['proteina', 'base', 'vegetal'], visual: ['🥧', '🍚', '🥬'] },
  ],
  lanche: [
    { items: ['Iogurte natural', 'Mamão', 'Aveia'], tags: ['proteina', 'fruta', 'fibra', 'laticinio'], visual: ['🥣', '🧡', '🌾'] },
    { items: ['Banana', 'Aveia'], tags: ['fruta', 'fibra'], visual: ['🍌', '🌾'] },
    { items: ['Queijo minas', 'Maçã'], tags: ['proteina', 'laticinio', 'fruta'], visual: ['🧀', '🍎'] },
  ],
  jantar: [
    { items: ['Sopa de legumes', 'Frango desfiado'], tags: ['vegetal', 'fibra', 'proteina'], visual: ['🍲', '🍗'] },
    { items: ['Frango desfiado', 'Legumes cozidos', 'Arroz'], tags: ['proteina', 'vegetal', 'base'], visual: ['🍗', '🥕', '🍚'] },
    { items: ['Tapioca', 'Queijo minas', 'Tomate'], tags: ['base', 'proteina', 'laticinio', 'vegetal'], visual: ['🫓', '🧀', '🍅'] },
    { items: ['Caldo de feijão', 'Ovos'], tags: ['fibra', 'proteina'], visual: ['🍜', '🥚'] },
  ],
}

const RESTAURANT_MEALS = [
  { items: ['Prato executivo: arroz, feijão, bife', 'Salada'], tags: ['base', 'fibra', 'proteina', 'vegetal'] as MealLog['tags'], visual: ['🍽️', '🥩', '🥗'] },
  { items: ['Marmita: frango, arroz integral', 'Legumes'], tags: ['proteina', 'base', 'fibra', 'vegetal'] as MealLog['tags'], visual: ['🍱', '🍗', '🥕'] },
]

function buildHistory(scenario: DemoScenario) {
  const rnd = mulberry32(20260813)
  const checkIns: DailyCheckIn[] = []
  const mealLogs: MealLog[] = []
  const hydration: HydrationLog[] = []

  for (let d = 28; d >= 0; d--) {
    const date = daysAgoISO(d)
    const shape = shapeForDay(d, scenario, rnd)

    if (!shape.skipCheckIn) {
      checkIns.push({
        id: `ci-${date}`,
        patientId: 'p-ana',
        date,
        appetite: shape.appetite,
        energy: shape.energy,
        hydration: shape.hydrationCups >= 6 ? 'boa' : shape.hydrationCups >= 4 ? 'razoavel' : 'pouca',
        eatingEase: shape.eatingEase,
        symptoms: shape.symptoms,
        hair: shape.hair,
        note:
          d === 5 && shape.hair === 'aumento'
            ? 'Percebi mais fios no travesseiro esta semana.'
            : undefined,
        createdAt: daysAgoDateTime(d, '20:30'),
      })
    }

    hydration.push({
      id: `hy-${date}`,
      patientId: 'p-ana',
      date,
      cups: d === 0 ? Math.min(3, shape.hydrationCups) : shape.hydrationCups,
      goalCups: 8,
    })

    // Meals: today only breakfast logged (rest of the day happens live).
    const slots: MealSlot[] = d === 0 ? ['cafe'] : ['cafe', 'almoco', 'lanche', 'jantar']
    for (const slot of slots) {
      const isDinner = slot === 'jantar'
      const lowDay = shape.appetite === 'muito_baixo' || shape.appetite === 'baixo'
      const struggling = isDinner && shape.dinnerStruggle

      const pool = MEAL_ITEM_POOL[slot]
      let choice = pool[Math.floor(rnd() * pool.length)]
      if (slot === 'almoco' && shape.ateOut) {
        choice = RESTAURANT_MEALS[Math.floor(rnd() * RESTAURANT_MEALS.length)]
      }

      let status: MealLog['status'] = 'comido'
      let completion: MealLog['completion'] = 'quase_tudo'
      let method: MealLog['method'] = rnd() < 0.35 ? 'foto' : rnd() < 0.5 ? 'plano' : 'texto'

      if (struggling) {
        if (rnd() < 0.35 && scenario !== 'semana_normal') {
          status = 'resgatado'
          completion = 'metade'
          choice = { items: ['Vitamina de banana', 'Aveia'], tags: ['proteina', 'fruta', 'fibra', 'laticinio'], visual: ['🥤', '🍌'] }
          method = 'rapida'
        } else {
          completion = rnd() < 0.5 ? 'pouco' : 'metade'
        }
      } else if (lowDay && rnd() < 0.4) {
        completion = 'maior_parte'
      }
      if (scenario === 'medico_revisar' && d <= 2 && isDinner) {
        status = 'pulado'
        completion = undefined
      }

      mealLogs.push({
        id: `ml-${date}-${slot}`,
        patientId: 'p-ana',
        date,
        slot,
        time: MEAL_TIMES[slot],
        items: choice.items,
        tags: choice.tags,
        method,
        status,
        completion,
        visual: { emojis: choice.visual, tone: Math.floor(rnd() * 4) },
        aiDetected: method === 'foto' ? choice.items : undefined,
        aiConfirmed: method === 'foto' ? true : undefined,
        note: shape.ateOut && slot === 'almoco' ? 'Almoço fora com o time' : undefined,
        professionalComment:
          d === 6 && slot === 'cafe'
            ? 'Ótima escolha de café da manhã, Ana! Esse formato tem funcionado bem. — Marina'
            : undefined,
        createdAt: daysAgoDateTime(d, MEAL_TIMES[slot]),
      })
    }
  }

  return { checkIns, mealLogs, hydration }
}

// ---------------------------------------------------------------------------
// Reports, timeline, messages, memory
// ---------------------------------------------------------------------------

function buildReports(scenario: DemoScenario): WeeklyReport[] {
  const mk = (
    idx: number,
    startDaysAgo: number,
    partial: Partial<WeeklyReport>,
  ): WeeklyReport => ({
    id: `rep-${idx}`,
    patientId: 'p-ana',
    weekStart: daysAgoISO(startDaysAgo),
    weekEnd: daysAgoISO(startDaysAgo - 6),
    title: `Semana ${idx}`,
    summary: '',
    appetite: { label: 'Apetite', trend: 'estavel', note: '' },
    eating: { label: 'Alimentação', trend: 'estavel', note: '' },
    hydration: { label: 'Hidratação', trend: 'estavel', note: '' },
    consistency: { label: 'Consistência', trend: 'estavel', note: '' },
    wellbeing: [],
    wins: [],
    attention: [],
    nextFocus: '',
    sharedWithProfessional: idx < 4,
    ...partial,
  })

  return [
    mk(1, 27, {
      summary: 'Semana de adaptação: enjoos no início, mas você encontrou um ritmo de 4 refeições.',
      appetite: { label: 'Apetite', trend: 'oscilando', note: 'Dias de enjoo alternaram com dias normais.' },
      eating: { label: 'Alimentação', trend: 'melhorando', note: 'O café da manhã foi a refeição mais consistente.' },
      hydration: { label: 'Hidratação', trend: 'estavel', note: 'Média de 5 copos por dia.' },
      consistency: { label: 'Consistência', trend: 'melhorando', note: '6 de 7 dias com registros.' },
      wellbeing: ['Náusea relatada em 3 dias, mais leve no fim da semana.'],
      wins: ['Você registrou refeições todos os dias úteis.', 'Proteína presente em 5 dos 7 cafés da manhã.'],
      attention: ['Náusea recorrente no início da semana — compartilhado com a Dra. Marina.'],
      nextFocus: 'Manter o café da manhã forte e observar o enjoo.',
    }),
    mk(2, 20, {
      summary: 'O enjoo diminuiu e a rotina firmou. A hidratação foi o ponto mais fraco.',
      appetite: { label: 'Apetite', trend: 'melhorando', note: 'Mais dias de apetite normal que na semana 1.' },
      eating: { label: 'Alimentação', trend: 'estavel', note: 'Almoços completos; jantares um pouco menores.' },
      hydration: { label: 'Hidratação', trend: 'reduzindo', note: '3 dias abaixo da metade da meta.' },
      consistency: { label: 'Consistência', trend: 'estavel', note: 'Check-ins em 6 de 7 dias.' },
      wellbeing: ['Um episódio de desconforto estomacal.'],
      wins: ['Almoço fora na terça com boa escolha de prato.', 'Primeira semana sem náusea desde o início.'],
      attention: ['Hidratação abaixo do combinado em 3 dias.'],
      nextFocus: 'Água ao alcance da mão durante o trabalho.',
    }),
    mk(3, 13, {
      summary: 'Semana estável, com um padrão novo aparecendo: o jantar ficou mais difícil.',
      appetite: { label: 'Apetite', trend: 'oscilando', note: 'Manhãs boas, noites com menos fome.' },
      eating: { label: 'Alimentação', trend: 'oscilando', note: 'Jantar completado apenas em parte em 3 dias.' },
      hydration: { label: 'Hidratação', trend: 'melhorando', note: 'Meta atingida em 4 dias.' },
      consistency: { label: 'Consistência', trend: 'estavel', note: 'Registros consistentes.' },
      wellbeing: ['Você notou "talvez um pouco" mais queda de cabelo em um check-in.'],
      hair: 'Primeira observação registrada: "talvez um pouco" de aumento na queda.',
      wins: ['Você usou o Resgate de Refeição pela primeira vez — e funcionou.'],
      attention: ['Jantar parcial em 3 dias — a Dra. Marina ajustou o plano.'],
      nextFocus: 'Testar o jantar em formato mais leve.',
    }),
    mk(4, 6, {
      summary:
        scenario === 'semana_normal'
          ? 'Semana equilibrada: o novo jantar em sopa encaixou bem na sua rotina.'
          : 'O novo formato de jantar ajudou, mas o apetite seguiu baixo em parte dos dias.',
      appetite: {
        label: 'Apetite',
        trend: scenario === 'semana_normal' ? 'estavel' : 'reduzindo',
        note:
          scenario === 'semana_normal'
            ? 'Apetite estável na maior parte dos dias.'
            : 'Pouca fome relatada em 4 dos últimos 7 dias, principalmente à noite.',
      },
      eating: {
        label: 'Alimentação',
        trend: scenario === 'semana_normal' ? 'melhorando' : 'oscilando',
        note: 'A sopa do jantar foi completada com mais frequência que o jantar anterior.',
      },
      hydration: { label: 'Hidratação', trend: 'estavel', note: 'Média de 5–6 copos por dia.' },
      consistency: { label: 'Consistência', trend: 'melhorando', note: 'Check-ins todos os dias.' },
      wellbeing: ['Energia mais baixa nos dias de menos apetite.'],
      hair: 'Você percebeu aumento na queda em um check-in. Registrado para revisão profissional.',
      wins: ['7 dias seguidos cuidando da sua rotina.', 'Proteína presente mesmo nos dias difíceis.'],
      attention: ['Apetite reduzido recorrente — vale conversar com a equipe.'],
      nextFocus: 'Aproveitar as manhãs, quando comer é mais fácil para você.',
      sharedWithProfessional: false,
    }),
  ]
}

function buildTimeline(scenario: DemoScenario): TimelineEvent[] {
  const ev = (
    daysAgo: number,
    kind: TimelineEvent['kind'],
    title: string,
    description?: string,
  ): TimelineEvent => ({
    id: `tl-${kind}-${daysAgo}-${title.slice(0, 8)}`,
    patientId: 'p-ana',
    date: daysAgoISO(daysAgo),
    kind,
    title,
    description,
  })

  const events: TimelineEvent[] = [
    ev(88, 'tratamento', 'Contexto de tratamento registrado', 'Tratamento com GLP-1 acompanhado pelo Dr. Rafael Almeida.'),
    ev(28, 'meta', 'Objetivos definidos no onboarding', 'Alimentação adequada, lidar com pouco apetite e atenção ao cabelo.'),
    ev(27, 'plano', 'Primeiro plano nutricional criado', 'Gerado com IA a partir do seu perfil.'),
    ev(26, 'revisao', 'Plano revisado pela Dra. Marina', 'Versão 1 aprovada com pequenas notas.'),
    ev(24, 'sintoma', 'Náusea relatada', 'Relatada em check-ins do início da semana 1.'),
    ev(21, 'relatorio', 'Resumo da semana 1 pronto'),
    ev(19, 'apetite', 'Apetite melhorou', 'Mais dias de apetite normal que na semana anterior.'),
    ev(17, 'sintoma', 'Desconforto estomacal pontual'),
    ev(14, 'relatorio', 'Resumo da semana 2 pronto'),
    ev(13, 'plano', 'Plano ajustado: jantar reduzido', 'A Dra. Marina reduziu a porção do jantar.'),
    ev(12, 'cabelo', 'Primeira observação sobre cabelo', '"Talvez um pouco" mais queda percebida.'),
    ev(10, 'checkin', 'Resgate de Refeição usado pela primeira vez', 'Jantar substituído por vitamina em dia difícil.'),
    ev(9, 'apetite', 'Padrão identificado: menos fome à noite', 'Jantares completados apenas em parte.'),
    ev(7, 'relatorio', 'Resumo da semana 3 pronto'),
    ev(6, 'mensagem', 'Comentário da Dra. Marina', 'Elogio ao padrão de café da manhã.'),
    ev(5, 'cabelo', 'Aumento percebido na queda de cabelo', 'Registrado no check-in com nota.'),
    ev(5, 'plano', 'Plano ajustado: jantar em sopa', 'Adaptação ao apetite noturno reduzido.'),
    ev(3, 'checkin', 'Semana de check-ins completos'),
    ev(1, 'relatorio', 'Resumo da semana 4 pronto'),
  ]

  if (scenario === 'cabelo') {
    events.push(ev(1, 'cabelo', 'Nova preocupação com queda de cabelo', 'Aumento percebido em check-ins seguidos.'))
  }
  if (scenario === 'plano_revisado') {
    events.push(ev(0, 'revisao', 'Plano revisado pela Dra. Marina', 'Jantar em sopa e alternativa líquida no café.'))
  }
  if (scenario === 'medico_revisar') {
    events.push(ev(1, 'sintoma', 'Dias seguidos de náusea e fraqueza', 'Encaminhado para revisão do Dr. Rafael.'))
  }

  return events
}

function buildMessages(scenario: DemoScenario): { threads: MessageThread[]; messages: Message[] } {
  const threads: MessageThread[] = [
    { id: 'th-nutri', patientId: 'p-ana', kind: 'nutricionista', participantIds: ['u-ana', 'u-marina'] },
    { id: 'th-medico', patientId: 'p-ana', kind: 'medico', participantIds: ['u-ana', 'u-rafael'] },
    { id: 'th-handoff', patientId: 'p-ana', kind: 'handoff', participantIds: ['u-marina', 'u-rafael'] },
  ]

  const msg = (
    id: string,
    threadId: string,
    fromUserId: string,
    senderRole: Message['senderRole'],
    senderName: string,
    body: string,
    daysAgo: number,
    time: string,
    extra?: Partial<Message>,
  ): Message => ({
    id,
    threadId,
    fromUserId,
    senderRole,
    senderName,
    body,
    sentAt: daysAgoDateTime(daysAgo, time),
    read: daysAgo > 0,
    ...extra,
  })

  const messages: Message[] = [
    msg('m-1', 'th-nutri', 'u-marina', 'nutritionist', 'Dra. Marina Costa', 'Oi, Ana! Revisei seu primeiro plano. Comece leve e me conte como foi a primeira semana. Qualquer dúvida, estou por aqui. 🌱', 26, '14:40'),
    msg('m-2', 'th-nutri', 'u-ana', 'patient', 'Ana Martins', 'Obrigada, Marina! O enjoo das manhãs melhorou depois que passei o café para mais tarde.', 24, '09:15'),
    msg('m-3', 'th-nutri', 'u-marina', 'nutritionist', 'Dra. Marina Costa', 'Ótima adaptação. Vi no seu resumo que a hidratação caiu um pouco — deixa uma garrafinha na mesa do trabalho e me diz se ajuda.', 19, '11:20'),
    msg('m-4', 'th-nutri', 'u-ana', 'patient', 'Ana Martins', 'Compartilhando meu resumo da semana 3. O jantar está mesmo mais difícil…', 7, '20:10', {
      attachment: { kind: 'relatorio', label: 'Resumo da semana 3' },
    }),
    msg('m-5', 'th-nutri', 'u-marina', 'nutritionist', 'Dra. Marina Costa', 'Vi seu resumo, Ana. Ajustei o jantar para um formato de sopa — mais fácil de consumir à noite. O plano novo já está no seu app. 💚', 5, '08:25'),
    msg('m-6', 'th-nutri', 'u-ana', 'patient', 'Ana Martins', 'A sopa desceu muito melhor! Consegui terminar quase tudo ontem.', 3, '21:05'),
    msg('m-7', 'th-medico', 'u-rafael', 'physician', 'Dr. Rafael Almeida', 'Ana, tudo bem? Lembrando que nossa consulta de acompanhamento está chegando. Se algo mudar antes disso, me avise por aqui.', 9, '16:00'),
  ]

  if (scenario === 'medico_revisar') {
    messages.push(
      msg('m-8', 'th-handoff', 'u-marina', 'nutritionist', 'Dra. Marina Costa', 'Rafael, encaminho a Ana para sua revisão. Nos últimos 3 dias: apetite muito baixo, náusea e fraqueza recorrentes, jantares pulados. Já simplifiquei o plano ao máximo do lado nutricional. Pergunta: faz sentido antecipar a consulta?', 0, '09:30', {
        attachment: { kind: 'handoff', label: 'Resumo estruturado do período' },
        read: false,
      }),
    )
  }
  if (scenario === 'plano_revisado') {
    messages.push(
      msg('m-9', 'th-nutri', 'u-marina', 'nutritionist', 'Dra. Marina Costa', 'Ana, acabei de revisar seu plano. Troquei o jantar por uma sopa e deixei uma opção líquida no café. Veja em "O que mudou?" e me conte o que achar. 💚', 0, '08:30', { read: false }),
    )
  }

  return { threads, messages }
}

function buildNotes(scenario: DemoScenario): ProfessionalNote[] {
  const notes: ProfessionalNote[] = [
    {
      id: 'note-1',
      patientId: 'p-ana',
      authorId: 'u-marina',
      authorName: 'Dra. Marina Costa',
      body: 'Paciente adaptou bem o horário do café da manhã para lidar com náusea matinal. Padrão alimentar de base sólido (arroz/feijão). Preferência clara por formatos simples.',
      createdAt: daysAgoDateTime(19, '11:30'),
      kind: 'nota',
    },
    {
      id: 'note-2',
      patientId: 'p-ana',
      authorId: 'u-marina',
      authorName: 'Dra. Marina Costa',
      body: 'Padrão consistente: apetite cai à noite. Jantar completado parcialmente em 3+ dias/semana. Ajustei plano para sopa no jantar (v3). Reavaliar em 1 semana.',
      createdAt: daysAgoDateTime(5, '08:35'),
      kind: 'revisao',
    },
    {
      id: 'note-3',
      patientId: 'p-ana',
      authorId: 'u-marina',
      authorName: 'Dra. Marina Costa',
      body: 'Paciente relatou aumento percebido na queda de cabelo (2 check-ins). Sem conduta nutricional isolada por ora; monitorar proteína e variedade. Sinalizar ao Dr. Rafael na próxima revisão.',
      createdAt: daysAgoDateTime(4, '17:50'),
      kind: 'nota',
    },
  ]
  if (scenario === 'medico_revisar') {
    notes.push({
      id: 'note-4',
      patientId: 'p-ana',
      authorId: 'u-marina',
      authorName: 'Dra. Marina Costa',
      body: 'HANDOFF → Dr. Rafael. Período: últimos 3 dias. Padrões: apetite muito baixo, náusea + fraqueza recorrentes, jantares pulados, hidratação < 50% da meta. Intervenções nutricionais já feitas: plano simplificado ao mínimo, formatos líquidos. Pergunta: antecipar consulta?',
      createdAt: daysAgoDateTime(0, '09:30'),
      kind: 'handoff',
    })
  }
  return notes
}

function buildNotifications(scenario: DemoScenario): AppNotification[] {
  const n = (
    id: string,
    forRole: AppNotification['forRole'],
    kind: AppNotification['kind'],
    title: string,
    body: string,
    daysAgo: number,
    time: string,
    to?: string,
    read = false,
  ): AppNotification => ({ id, forRole, kind, title, body, at: daysAgoDateTime(daysAgo, time), read, to })

  const base: AppNotification[] = [
    n('nt-1', 'patient', 'relatorio_pronto', 'Seu resumo da semana está pronto', 'Veja o que aconteceu na semana 4 e qual é o próximo foco.', 1, '08:00', '/app/relatorios', false),
    n('nt-2', 'patient', 'mensagem', 'Nova mensagem da Dra. Marina', '"Vi seu resumo, Ana. Ajustei o jantar…"', 5, '08:25', '/app/mensagens', true),
    n('nt-3', 'patient', 'plano_revisado', 'Plano revisado pela Dra. Marina', 'O jantar mudou para um formato mais leve. Veja o que mudou.', 5, '08:20', '/app/plano', true),
    n('nt-4', 'patient', 'checkin_lembrete', 'Como foi seu dia?', 'Seu check-in de hoje leva menos de um minuto.', 0, '18:00', '/app/checkin', false),
    n('nt-5', 'nutritionist', 'revisao_solicitada', 'Ana Martins: sinais de atenção ativos', 'Apetite reduzido recorrente na última semana.', 1, '07:30', '/pro/pacientes/p-ana', false),
    n('nt-6', 'nutritionist', 'mensagem', 'Ana Martins enviou o resumo da semana 3', 'Com nota sobre dificuldade no jantar.', 7, '20:10', '/pro/mensagens', true),
    n('nt-7', 'physician', 'mensagem', 'Lembrete de consulta se aproximando', 'Ana Martins tem acompanhamento agendado.', 2, '10:00', '/medico/pacientes/p-ana', true),
  ]

  if (scenario === 'plano_revisado') {
    base.unshift(
      n('nt-8', 'patient', 'plano_revisado', 'Marina ajustou seu plano', 'Veja o que mudou no seu jantar e no café da manhã.', 0, '08:30', '/app/plano', false),
    )
  }
  if (scenario === 'medico_revisar') {
    base.unshift(
      n('nt-9', 'physician', 'revisao_solicitada', 'Dra. Marina encaminhou Ana Martins', 'Handoff estruturado: apetite muito baixo + sintomas recorrentes.', 0, '09:30', '/medico/pacientes/p-ana', false),
    )
  }
  return base
}

const AI_MEMORY: AIMemoryItem[] = [
  { id: 'mem-1', patientId: 'p-ana', text: 'Você prefere café da manhã salgado.', source: 'onboarding', createdAt: daysAgoDateTime(28, '10:00') },
  { id: 'mem-2', patientId: 'p-ana', text: 'Seu apetite costuma ser menor à noite.', source: 'observado', createdAt: daysAgoDateTime(9, '20:00') },
  { id: 'mem-3', patientId: 'p-ana', text: 'Você não gosta de peixe.', source: 'onboarding', createdAt: daysAgoDateTime(28, '10:00') },
  { id: 'mem-4', patientId: 'p-ana', text: 'Costuma almoçar fora às terças.', source: 'observado', createdAt: daysAgoDateTime(14, '13:00') },
  { id: 'mem-5', patientId: 'p-ana', text: 'Prefere receitas de até 15 minutos.', source: 'onboarding', createdAt: daysAgoDateTime(28, '10:00') },
  { id: 'mem-6', patientId: 'p-ana', text: 'Formatos líquidos (vitaminas, sopas) funcionam melhor nos dias difíceis.', source: 'observado', createdAt: daysAgoDateTime(4, '21:00') },
]

const QUICK_MEALS: QuickMeal[] = [
  { id: 'qm-1', patientId: 'p-ana', label: 'Seu café de sempre', items: ['Ovos', 'Pão francês', 'Café com leite'], tags: ['proteina', 'base', 'laticinio'], slot: 'cafe', emoji: '🍳' },
  { id: 'qm-2', patientId: 'p-ana', label: 'Almoço do trabalho', items: ['Prato executivo: arroz, feijão, bife', 'Salada'], tags: ['base', 'fibra', 'proteina', 'vegetal'], slot: 'almoco', emoji: '🍱' },
  { id: 'qm-3', patientId: 'p-ana', label: 'Jantar rápido', items: ['Tapioca', 'Queijo minas', 'Tomate'], tags: ['base', 'proteina', 'laticinio', 'vegetal'], slot: 'jantar', emoji: '🫓' },
  { id: 'qm-4', patientId: 'p-ana', label: 'Lanche de sempre', items: ['Iogurte natural', 'Mamão', 'Aveia'], tags: ['proteina', 'fruta', 'fibra', 'laticinio'], slot: 'lanche', emoji: '🥣' },
]

const SEED_CHAT: AIChatMessage[] = [
  {
    id: 'chat-1',
    role: 'user',
    body: 'O que ainda faltou na minha alimentação hoje?',
    at: daysAgoDateTime(2, '17:30'),
  },
  {
    id: 'chat-2',
    role: 'assistant',
    body: 'Com base no que você registrou hoje: proteína e base estão bem cobertas (ovos de manhã, frango no almoço). O que ainda não apareceu foi fruta. Se fizer sentido, uma banana ou 2 fatias de mamão no lanche já completam a variedade do dia. 🍌',
    at: daysAgoDateTime(2, '17:30'),
    category: 'execucao_nutricional',
  },
  {
    id: 'chat-3',
    role: 'user',
    body: 'Não tenho frango em casa para o jantar. O que uso no lugar?',
    at: daysAgoDateTime(1, '18:45'),
  },
  {
    id: 'chat-4',
    role: 'assistant',
    body: 'Sem problema. Olhando seu plano e o que costuma ter na sua cozinha, duas trocas que mantêm a proteína do jantar: 1) Caldo de feijão com 1 ovo — usa o feijão que já existe; 2) Tapioca com queijo. Como seu almoço de hoje já teve boa proteína, qualquer uma das duas cobre bem a noite.',
    at: daysAgoDateTime(1, '18:46'),
    category: 'substituicao',
  },
]

const AUDIT: AuditEvent[] = [
  {
    id: 'au-1',
    at: daysAgoDateTime(26, '14:30'),
    actorId: 'u-marina',
    actorName: 'Dra. Marina Costa',
    action: 'plan.review.approve',
    entity: 'MealPlanVersion',
    entityId: 'plan-v1',
    previousValue: 'gerado_ia',
    newValue: 'revisado',
  },
  {
    id: 'au-2',
    at: daysAgoDateTime(13, '10:45'),
    actorId: 'u-marina',
    actorName: 'Dra. Marina Costa',
    action: 'plan.edit',
    entity: 'MealPlanVersion',
    entityId: 'plan-v2',
    previousValue: 'v1: jantar porção padrão',
    newValue: 'v2: jantar porção reduzida',
  },
  {
    id: 'au-3',
    at: daysAgoDateTime(5, '08:20'),
    actorId: 'u-marina',
    actorName: 'Dra. Marina Costa',
    action: 'plan.edit',
    entity: 'MealPlanVersion',
    entityId: 'plan-v3',
    previousValue: 'v2: jantar frango com legumes',
    newValue: 'v3: jantar sopa de legumes com frango',
  },
]

// ---------------------------------------------------------------------------

export function buildSeedDb(scenario: DemoScenario): DemoDb {
  const { checkIns, mealLogs, hydration } = buildHistory(scenario)
  const { threads, messages } = buildMessages(scenario)

  return {
    users: USERS,
    profile: DEMO_PROFILE,
    checkIns,
    mealLogs,
    hydration,
    planVersions: buildPlanVersions(scenario),
    quickMeals: QUICK_MEALS,
    threads,
    messages,
    notes: buildNotes(scenario),
    reports: buildReports(scenario),
    timeline: buildTimeline(scenario),
    notifications: buildNotifications(scenario),
    aiMemory: AI_MEMORY,
    chat: SEED_CHAT,
    audit: AUDIT,
    scenario,
    onboardingDone: true,
    reportSeenIds: scenario === 'semana_normal' ? ['rep-4'] : [],
  }
}
