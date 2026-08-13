import type {
  CoverageCategory,
  CoverageTag,
  HydrationLog,
  MealLog,
  NutritionCoverage,
} from '../types'

/**
 * Daily Nutrition Coverage — a gentle, non-punitive view of whether today's
 * logged eating pattern appears to cover the major nutritional priorities.
 * Deliberately NOT calorie accounting and NOT medical certainty.
 */

function levelFor(count: number, partial: number, full: number): CoverageCategory['level'] {
  if (count >= full) return 'presente'
  if (count >= partial) return 'parcial'
  return 'a_caminho'
}

function contributorsFor(logs: MealLog[], tag: CoverageTag, slotLabels: Record<string, string>): string[] {
  return logs
    .filter((l) => l.status !== 'pulado' && l.tags.includes(tag))
    .map((l) => {
      const item = l.items.find((_, idx) => idx === 0) ?? 'Refeição'
      return `${item} no ${slotLabels[l.slot] ?? l.slot}`
    })
    .slice(0, 3)
}

const SLOT_LABELS: Record<string, string> = {
  cafe: 'café da manhã',
  almoco: 'almoço',
  lanche: 'lanche',
  jantar: 'jantar',
}

export function computeCoverage(
  date: string,
  logs: MealLog[],
  hydration: HydrationLog | undefined,
): NutritionCoverage {
  const dayLogs = logs.filter((l) => l.date === date && l.status !== 'pulado')

  const countTag = (tag: CoverageTag) => dayLogs.filter((l) => l.tags.includes(tag)).length

  const protein = countTag('proteina')
  const veg = countTag('vegetal')
  const fruit = countTag('fruta')
  const fiber = countTag('fibra')

  const distinct = new Set(dayLogs.flatMap((l) => l.items.map((i) => i.toLowerCase()))).size
  const cups = hydration?.cups ?? 0
  const goal = hydration?.goalCups ?? 8

  const categories: CoverageCategory[] = [
    {
      key: 'proteina',
      label: 'Proteína',
      level: levelFor(protein, 1, 2),
      contributors: contributorsFor(dayLogs, 'proteina', SLOT_LABELS),
      hint:
        protein === 0
          ? 'Nenhuma fonte registrada até agora. Ovos, frango ou iogurte são opções simples.'
          : undefined,
    },
    {
      key: 'hidratacao',
      label: 'Hidratação',
      level: cups >= goal * 0.8 ? 'presente' : cups >= goal * 0.4 ? 'parcial' : 'a_caminho',
      contributors: cups > 0 ? [`${cups} copo${cups > 1 ? 's' : ''} registrado${cups > 1 ? 's' : ''}`] : [],
      hint: cups < goal * 0.4 ? 'Pequenos goles ao longo do dia contam.' : undefined,
    },
    {
      key: 'vegetais',
      label: 'Vegetais',
      level: levelFor(veg, 1, 2),
      contributors: contributorsFor(dayLogs, 'vegetal', SLOT_LABELS),
    },
    {
      key: 'frutas',
      label: 'Frutas',
      level: levelFor(fruit, 1, 1),
      contributors: contributorsFor(dayLogs, 'fruta', SLOT_LABELS),
    },
    {
      key: 'fibra',
      label: 'Fibra',
      level: levelFor(fiber, 1, 2),
      contributors: contributorsFor(dayLogs, 'fibra', SLOT_LABELS),
    },
    {
      key: 'variedade',
      label: 'Variedade',
      level: distinct >= 8 ? 'presente' : distinct >= 4 ? 'parcial' : 'a_caminho',
      contributors: distinct > 0 ? [`${distinct} alimentos diferentes hoje`] : [],
    },
  ]

  // At most 2 gentle gaps, each with a one-tap resolution
  const gaps: NutritionCoverage['gaps'] = []
  if (fruit === 0 && dayLogs.length > 0) {
    gaps.push({
      text: 'Hoje ainda não apareceu nenhuma fruta nos seus registros.',
      oneTapAction: { label: 'Adicionar uma fruta', items: ['Banana'], tags: ['fruta', 'fibra'] },
    })
  }
  if (veg === 0 && dayLogs.length > 0 && gaps.length < 2) {
    gaps.push({
      text: 'Você registrou poucas fontes de vegetais hoje.',
      oneTapAction: {
        label: 'Adicionar legumes no jantar',
        items: ['Legumes cozidos'],
        tags: ['vegetal', 'fibra'],
      },
    })
  }
  if (protein === 0 && dayLogs.length > 0 && gaps.length < 2) {
    gaps.push({
      text: 'A proteína ficou menos presente até agora.',
      oneTapAction: {
        label: 'Ver opção simples de proteína',
        items: ['Ovos mexidos'],
        tags: ['proteina'],
      },
    })
  }

  return { date, categories, gaps: gaps.slice(0, 2) }
}
