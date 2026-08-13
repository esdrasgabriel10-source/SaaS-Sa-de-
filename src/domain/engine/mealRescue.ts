import type { MealAlternative, MealSlot, PatientProfile } from '../types'

/**
 * Meal Rescue — when the patient taps "Estou sem fome", offer realistic,
 * simpler alternatives instead of leaving them stuck. Options respect the
 * patient's recorded preferences/restrictions and stay within nutrition
 * execution (never medical treatment).
 */

export type RescueCapacity = 'quase_nada' | 'algo_pequeno' | 'refeicao_menor' | 'nao_sei'

export interface RescueOption {
  id: string
  category: 'pequeno_simples' | 'facil_preparar' | 'facil_consumir' | 'ja_em_casa'
  title: string
  description: string
  tags: MealAlternative['tags']
  why: string
}

interface RescueInput {
  capacity: RescueCapacity
  slot: MealSlot
  profile: Pick<PatientProfile, 'dislikes' | 'restrictions' | 'likes'>
  /** whether protein has been low today — biases options toward protein */
  proteinLowToday: boolean
}

const BASE_OPTIONS: RescueOption[] = [
  {
    id: 'resc-iogurte-banana',
    category: 'pequeno_simples',
    title: 'Iogurte com banana amassada',
    description: '1 pote de iogurte natural + ½ banana. Pronto em 1 minuto.',
    tags: ['proteina', 'fruta', 'laticinio'],
    why: 'Pequeno, fácil de consumir e ainda traz proteína.',
  },
  {
    id: 'resc-vitamina',
    category: 'facil_consumir',
    title: 'Vitamina de banana com aveia',
    description: '1 copo de leite + 1 banana + 1 colher de aveia, batidos.',
    tags: ['proteina', 'fruta', 'fibra', 'laticinio'],
    why: 'Beber costuma ser mais fácil que mastigar quando o apetite está baixo.',
  },
  {
    id: 'resc-ovos',
    category: 'facil_preparar',
    title: 'Ovos mexidos com pão',
    description: '2 ovos mexidos + 1 fatia de pão. Cerca de 5 minutos.',
    tags: ['proteina', 'base'],
    why: 'Preparo rápido e uma boa presença de proteína.',
  },
  {
    id: 'resc-sopa',
    category: 'facil_consumir',
    title: 'Sopa ou caldo que você tiver',
    description: 'Uma concha de caldo de feijão ou sopa de legumes, morna.',
    tags: ['proteina', 'vegetal', 'fibra'],
    why: 'Alimentos mornos e líquidos tendem a descer melhor em dias difíceis.',
  },
  {
    id: 'resc-queijo-fruta',
    category: 'ja_em_casa',
    title: 'Queijo com uma fruta',
    description: '1 fatia de queijo + 1 fruta que você tiver em casa.',
    tags: ['proteina', 'fruta', 'laticinio'],
    why: 'Sem preparo nenhum — só montar o prato.',
  },
  {
    id: 'resc-tapioca',
    category: 'facil_preparar',
    title: 'Tapioca simples com queijo',
    description: '1 tapioca pequena com queijo. Cerca de 5 minutos.',
    tags: ['base', 'proteina', 'laticinio'],
    why: 'Leve, familiar e rápida de fazer.',
  },
  {
    id: 'resc-arroz-ovo',
    category: 'ja_em_casa',
    title: 'Arroz com ovo frito',
    description: 'Uma porção pequena do arroz que já existe + 1 ovo.',
    tags: ['base', 'proteina'],
    why: 'Usa o que provavelmente já está pronto na sua cozinha.',
  },
  {
    id: 'resc-mamao',
    category: 'pequeno_simples',
    title: 'Mamão com aveia',
    description: '½ mamão papaia + 1 colher de aveia.',
    tags: ['fruta', 'fibra'],
    why: 'Pequeno, fresco e gentil com o estômago.',
  },
]

const CAPACITY_LIMIT: Record<RescueCapacity, number> = {
  quase_nada: 2,
  algo_pequeno: 3,
  refeicao_menor: 3,
  nao_sei: 3,
}

function violatesRestrictions(opt: RescueOption, profile: RescueInput['profile']): boolean {
  const text = `${opt.title} ${opt.description}`.toLowerCase()
  const vegetarian = profile.restrictions.some((r) => /vegetarian|vegano|vegetariana/i.test(r))
  const lactoseFree = profile.restrictions.some((r) => /lactose/i.test(r))
  if (vegetarian && /(frango|carne|peixe)/.test(text)) return true
  if (lactoseFree && /(leite|iogurte|queijo)/.test(text)) return true
  return profile.dislikes.some((d) => d.length > 2 && text.includes(d.toLowerCase()))
}

export function buildRescueOptions(input: RescueInput): RescueOption[] {
  let pool = BASE_OPTIONS.filter((o) => !violatesRestrictions(o, input.profile))

  if (input.capacity === 'quase_nada') {
    // prioritize drinkable / tiny formats
    pool = pool.filter((o) => o.category === 'facil_consumir' || o.category === 'pequeno_simples')
    if (pool.length === 0) pool = BASE_OPTIONS.slice(0, 2)
  }

  const scored = pool
    .map((o) => {
      let score = 0
      if (input.proteinLowToday && o.tags.includes('proteina')) score += 2
      if (input.capacity === 'quase_nada' && o.category === 'facil_consumir') score += 2
      if (input.capacity === 'algo_pequeno' && o.category === 'pequeno_simples') score += 1
      if (input.capacity === 'refeicao_menor' && o.category === 'facil_preparar') score += 1
      if (input.slot === 'jantar' && o.category === 'ja_em_casa') score += 1
      if (input.profile.likes.some((l) => `${o.title}`.toLowerCase().includes(l.toLowerCase())))
        score += 1
      return { o, score }
    })
    .sort((a, b) => b.score - a.score)

  return scored.slice(0, CAPACITY_LIMIT[input.capacity]).map((s) => s.o)
}
