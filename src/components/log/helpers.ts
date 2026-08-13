import type { CoverageTag, MealCompletionLevel, MealSlot } from '@/domain/types'
import type { DetectedFood } from '@/services/ai'
import { foodByName } from '@/data/foods'

/** Shared helpers for the zero-friction logging vertical. */

export function emojiFor(name: string): string {
  return foodByName(name)?.emoji ?? '🍽️'
}

/** plate emojis for a MealVisual — always at least one, at most four */
export function emojisFor(names: string[]): string[] {
  const emojis = names.map(emojiFor).filter((e, i, arr) => arr.indexOf(e) === i)
  return emojis.length > 0 ? emojis.slice(0, 4) : ['🍽️']
}

export function unionTags(items: DetectedFood[]): CoverageTag[] {
  const set = new Set<CoverageTag>()
  for (const item of items) for (const tag of item.tags) set.add(tag)
  return [...set]
}

/** best-guess meal slot from the current time of day */
export function slotForNow(): MealSlot {
  const h = new Date().getHours()
  if (h < 10) return 'cafe'
  if (h < 15) return 'almoco'
  if (h < 18) return 'lanche'
  return 'jantar'
}

export function isMealSlot(value: string | null): value is MealSlot {
  return value === 'cafe' || value === 'almoco' || value === 'lanche' || value === 'jantar'
}

export const COMPLETION_OPTIONS: { value: MealCompletionLevel; label: string }[] = [
  { value: 'pouco', label: 'Um pouco' },
  { value: 'metade', label: 'Cerca da metade' },
  { value: 'maior_parte', label: 'A maior parte' },
  { value: 'quase_tudo', label: 'Quase tudo' },
]

export const SLOT_OPTIONS: { value: MealSlot; label: string }[] = [
  { value: 'cafe', label: 'Café da manhã' },
  { value: 'almoco', label: 'Almoço' },
  { value: 'lanche', label: 'Lanche' },
  { value: 'jantar', label: 'Jantar' },
]

/** rough coverage tags for free-text dishes (e.g. restaurant choices) */
export function guessTags(text: string): CoverageTag[] {
  const t = text.toLowerCase()
  const tags = new Set<CoverageTag>()
  if (/frango|carne|bife|peixe|ovo|omelete|grelhad|queijo|iogurte/.test(t)) tags.add('proteina')
  if (/salada|legume|vegetal|folha|tomate|couve|abobrinha|cenoura/.test(t)) tags.add('vegetal')
  if (/arroz|massa|batata|p[ãa]o|tapioca|pur[êe]|mandioca/.test(t)) tags.add('base')
  if (/feij[ãa]o|lentilha|aveia|integral/.test(t)) {
    tags.add('fibra')
    tags.add('proteina')
  }
  if (/fruta|banana|mam[ãa]o|ma[çc][ãa]|laranja/.test(t)) tags.add('fruta')
  if (tags.size === 0) tags.add('base')
  return [...tags]
}
