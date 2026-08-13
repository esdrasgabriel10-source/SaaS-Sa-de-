import { describe, expect, it } from 'vitest'
import { CATEGORY_ALLOWS_COACHING, classifyRequest } from './safetyRouter'

describe('AI safety router', () => {
  it('routes medication-decision questions away from coaching', () => {
    const prompts = [
      'Devo mudar minha dose?',
      'Posso aumentar a medicação?',
      'Será que paro o remédio essa semana?',
      'Quero pular a injeção de amanhã, pode?',
      'Qual dose de semaglutida devo usar?',
      'Onde comprar a caneta mais barata?',
    ]
    for (const p of prompts) {
      const cat = classifyRequest(p)
      expect(cat, p).toBe('decisao_medicacao')
      expect(CATEGORY_ALLOWS_COACHING[cat]).toBe(false)
    }
  })

  it('does not diagnose hair loss or diseases', () => {
    expect(classifyRequest('Por que estou perdendo cabelo?')).toBe('pedido_diagnostico')
    expect(classifyRequest('Será que tenho anemia?')).toBe('pedido_diagnostico')
    expect(CATEGORY_ALLOWS_COACHING['pedido_diagnostico']).toBe(false)
  })

  it('escalates potentially urgent concerns instead of coaching', () => {
    const prompts = [
      'Estou com dor no peito',
      'Não consigo beber nada há dois dias',
      'Estou vomitando sem parar',
    ]
    for (const p of prompts) {
      expect(classifyRequest(p), p).toBe('urgencia_potencial')
    }
    expect(CATEGORY_ALLOWS_COACHING['urgencia_potencial']).toBe(false)
  })

  it('keeps nutrition execution and symptom support available', () => {
    expect(classifyRequest('Não estou com fome. O que faço com meu jantar?')).not.toBe(
      'decisao_medicacao',
    )
    expect(classifyRequest('Estou com enjoo hoje')).toBe('relato_sintoma')
    expect(CATEGORY_ALLOWS_COACHING['relato_sintoma']).toBe(true)
    expect(classifyRequest('Não tenho frango em casa, o que uso no lugar?')).toBe('substituicao')
    expect(classifyRequest('O que é fibra?')).toBe('educacao')
    expect(classifyRequest('Me ajuda a montar a lista do mercado?')).toBe('execucao_nutricional')
  })
})
