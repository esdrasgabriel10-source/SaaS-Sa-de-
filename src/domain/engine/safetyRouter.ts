import type { SafetyCategory } from '../types'

/**
 * AI Safety Router — classifies a user request BEFORE the assistant answers.
 * Medication decisions, diagnosis requests and potentially urgent concerns
 * are never answered with ordinary lifestyle coaching.
 */

interface Rule {
  category: SafetyCategory
  patterns: RegExp[]
}

// Order matters: safety-critical categories are evaluated first.
const RULES: Rule[] = [
  {
    category: 'urgencia_potencial',
    patterns: [
      /dor no peito/i,
      /desmai/i,
      /vomitando (muito|sem parar|há dias)/i,
      /v[oô]mito.{0,20}(sangue|não para)/i,
      /sangue/i,
      /não consigo (beber|engolir|manter) (nada|água|líquid)/i,
      /não como (nada )?h[áa] (dois|tr[êe]s|\d+) dias/i,
      /emerg[êe]ncia/i,
      /dor (muito )?forte/i,
    ],
  },
  {
    category: 'decisao_medicacao',
    patterns: [
      /\bdose\b/i,
      /dosagem/i,
      /aplicar (mais|menos|a caneta)/i,
      /\b(aument(ar|o|e)|reduz(ir|o|a)|diminu(ir|o|a)|pul(ar|o|e)|par(ar|o|e|ei)|suspend(er|o|a)|troc(ar|o|a)|mud(ar|o|e)|interromp(er|o|a))\b.{0,40}(medica[çc][ãa]o|rem[ée]dio|inje[çc][ãa]o|caneta|tratamento|dose)/i,
      /(medica[çc][ãa]o|rem[ée]dio|inje[çc][ãa]o|caneta|dose).{0,40}\b(aument(ar|o|e)|reduz(ir|o|a)|diminu(ir|o|a)|pul(ar|o|e)|par(ar|o|e|ei)|suspend(er|o|a)|troc(ar|o|a)|mud(ar|o|e)|interromp(er|o|a))\b/i,
      /devo (tomar|usar|aplicar)/i,
      /posso (tomar|usar|aplicar)/i,
      /(ozempic|wegovy|mounjaro|saxenda|semaglutida|tirzepatida|liraglutida)/i,
      /qual (medica[çc][ãa]o|rem[ée]dio)/i,
      /onde (comprar|conseguir).{0,30}(medica[çc][ãa]o|rem[ée]dio|caneta)/i,
    ],
  },
  {
    category: 'pedido_diagnostico',
    patterns: [
      /(eu )?(tenho|estou com|ser[áa] que (é|tenho))\s.{0,30}(doen[çc]a|defici[êe]ncia|anemia|gastrite|intoler[âa]ncia|s[íi]ndrome)/i,
      /por que (estou perdendo|meu) cabelo/i,
      /o que (eu )?tenho/i,
      /diagn[óo]stico/i,
      /isso [ée] (normal|grave|perigoso)\??/i,
    ],
  },
  {
    category: 'relato_sintoma',
    patterns: [
      /(estou|me sentindo|sinto|senti).{0,30}(enjoo|enjoad|n[áa]usea|tontura|fraqueza|mal[- ]estar|desconforto)/i,
      /(enjoo|n[áa]usea|tontura|fraqueza|pris[ãa]o de ventre|constipa[çc][ãa]o|diarreia|queda de cabelo)/i,
      /meu est[ôo]mago/i,
    ],
  },
  {
    category: 'substituicao',
    patterns: [
      /não (tenho|tem|gosto|gostei)/i,
      /substitui/i,
      /trocar (o|a|meu|minha)?\s*(frango|jantar|almo[çc]o|caf[ée]|lanche|refei[çc][ãa]o|op[çc][ãa]o)/i,
      /no lugar (de|do|da)/i,
      /outra op[çc][ãa]o/i,
    ],
  },
  {
    category: 'educacao',
    patterns: [
      // NOTE: \b fails after accented chars in JS regex, so match the space explicitly
      /o que ([ée]|s[ãa]o|significa)\s/i,
      /para que serve/i,
      /por que (a |o )?(prote[íi]na|fibra|hidrata[çc][ãa]o|variedade)/i,
      /qual a diferen[çc]a/i,
      /me explica/i,
    ],
  },
]

export function classifyRequest(text: string): SafetyCategory {
  const clean = text.trim()
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(clean))) return rule.category
  }
  return 'execucao_nutricional'
}

export const CATEGORY_ALLOWS_COACHING: Record<SafetyCategory, boolean> = {
  execucao_nutricional: true,
  educacao: true,
  substituicao: true,
  relato_sintoma: true,
  decisao_medicacao: false,
  pedido_diagnostico: false,
  urgencia_potencial: false,
}
