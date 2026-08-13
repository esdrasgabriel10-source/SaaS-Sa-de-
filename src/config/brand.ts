/**
 * Centralized brand configuration.
 * The product name is temporary — change it here and it changes everywhere.
 */
export const brand = {
  name: 'NURA',
  tagline: 'Seu cuidado nutricional durante o tratamento.',
  assistantName: 'Nura AI',
  assistantShortName: 'Nura',
  demoBadge: 'Protótipo — dados fictícios',
  principle: 'Nada muda sem explicação.',
} as const

export type Brand = typeof brand
