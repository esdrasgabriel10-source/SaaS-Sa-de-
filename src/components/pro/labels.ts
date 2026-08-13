import type {
  AppetiteLevel,
  EnergyLevel,
  HairObservation,
  MealCompletionLevel,
  MealLogMethod,
  MealLogStatus,
  MealSlot,
  ReviewPriority,
} from '@/domain/types'

/** Shared PT-BR labels for the professional portal (neutral, non-judgmental). */

export const APPETITE_LABEL: Record<AppetiteLevel, string> = {
  muito_baixo: 'Apetite muito baixo',
  baixo: 'Apetite baixo',
  normal: 'Apetite normal',
  alto: 'Apetite alto',
}

export const ENERGY_LABEL: Record<EnergyLevel, string> = {
  muito_baixa: 'Energia muito baixa',
  baixa: 'Energia baixa',
  normal: 'Energia normal',
  boa: 'Energia boa',
}

export const METHOD_LABEL: Record<MealLogMethod, string> = {
  foto: 'Foto',
  voz: 'Voz',
  texto: 'Texto',
  plano: 'Do plano',
  rapida: 'Registro rápido',
  manual: 'Manual',
}

export const COMPLETION_LABEL: Record<MealCompletionLevel, string> = {
  pouco: 'Comeu um pouco',
  metade: 'Comeu cerca da metade',
  maior_parte: 'Comeu a maior parte',
  quase_tudo: 'Comeu quase tudo',
}

export const STATUS_LABEL: Record<MealLogStatus, string> = {
  comido: 'Registrada',
  comido_outro: 'Comeu outra coisa',
  pulado: 'Não aconteceu',
  resgatado: 'Resgatada',
}

export const HAIR_LABEL: Record<HairObservation, string> = {
  nenhuma: 'Sem mudança percebida',
  talvez: 'Talvez um pouco mais de queda',
  aumento: 'Aumento percebido na queda',
  nao_responder: 'Preferiu não responder',
}

export const PRIORITY_ORDER: Record<ReviewPriority, number> = {
  revisar_agora: 0,
  revisar_hoje: 1,
  acompanhar: 2,
  estavel: 3,
}

export const SLOT_FALLBACK_EMOJI: Record<MealSlot, string> = {
  cafe: '🍳',
  almoco: '🍛',
  lanche: '🥣',
  jantar: '🍲',
}
