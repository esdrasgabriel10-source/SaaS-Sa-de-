import type { ReviewPriority } from '@/domain/types'

/**
 * Additional demo patients for the professional portal so the priority queue
 * feels real. They are display-only summaries (fictional); Ana Martins is the
 * fully interactive patient.
 */

export interface ProPatientSummary {
  id: string
  name: string
  age: number
  avatarHue: number
  priority: ReviewPriority
  priorityWhy: string
  treatmentLabel: string
  lastCheckIn: string
  adherence7d: number
  appetiteNote: string
  highlight: string
  interactive: boolean
}

export const EXTRA_PATIENTS: ProPatientSummary[] = [
  {
    id: 'p-carlos',
    name: 'Carlos Souza',
    age: 45,
    avatarHue: 32,
    priority: 'revisar_hoje',
    priorityWhy: 'Hidratação abaixo da metade da meta em 4 dos últimos 7 dias.',
    treatmentLabel: 'Tratamento com GLP-1 acompanhado',
    lastCheckIn: 'ontem',
    adherence7d: 71,
    appetiteNote: 'Apetite estável, hidratação difícil em dias de trabalho externo.',
    highlight: 'Pediu sugestões para levar marmita — respondido na terça.',
    interactive: false,
  },
  {
    id: 'p-beatriz',
    name: 'Beatriz Lima',
    age: 29,
    avatarHue: 300,
    priority: 'acompanhar',
    priorityWhy: 'Variedade alimentar em queda leve nas últimas 2 semanas.',
    treatmentLabel: 'Tratamento com GIP/GLP-1 acompanhado',
    lastCheckIn: 'hoje',
    adherence7d: 88,
    appetiteNote: 'Apetite normal; repete as mesmas 5 refeições da semana.',
    highlight: 'Plano novo com mais variedade aguardando revisão.',
    interactive: false,
  },
  {
    id: 'p-joao',
    name: 'João Pedro Nunes',
    age: 52,
    avatarHue: 210,
    priority: 'estavel',
    priorityWhy: 'Sem sinais ativos; consistência alta há 3 semanas.',
    treatmentLabel: 'Tratamento com GLP-1 acompanhado',
    lastCheckIn: 'hoje',
    adherence7d: 94,
    appetiteNote: 'Rotina redonda; check-ins diários completos.',
    highlight: 'Meta de hidratação batida em 6 de 7 dias. 👏',
    interactive: false,
  },
]
