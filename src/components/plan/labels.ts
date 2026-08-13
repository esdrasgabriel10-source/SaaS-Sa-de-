import type { CoverageTag, MealEffort } from '@/domain/types'

/** PT-BR display labels shared by the plan & recipe screens. */

export const TAG_LABEL: Record<CoverageTag, string> = {
  proteina: 'Proteína',
  fibra: 'Fibra',
  vegetal: 'Vegetais',
  fruta: 'Fruta',
  laticinio: 'Laticínio',
  base: 'Base',
}

export const EFFORT_LABEL: Record<MealEffort, string> = {
  minimo: 'Esforço mínimo',
  leve: 'Preparo leve',
  medio: 'Preparo médio',
}

/** lower = easier — used to pick the lowest-effort alternative */
export const EFFORT_RANK: Record<MealEffort, number> = {
  minimo: 0,
  leve: 1,
  medio: 2,
}
