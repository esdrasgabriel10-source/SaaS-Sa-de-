import type {
  AfterPhotoAnalysis,
  AIProvider,
  CareAnswer,
  CareContext,
  DetectedFood,
  MealPhotoAnalysis,
  MenuAnalysis,
  PantrySuggestion,
  ParsedMeal,
  ProfessionalSummary,
} from './provider'
import type { MealSlot } from '@/domain/types'
import { classifyRequest } from '@/domain/engine/safetyRouter'
import { FOODS } from '@/data/foods'

/**
 * MockAIProvider — deterministic, context-aware simulated intelligence so the
 * entire product works with zero external credentials. Screens label results
 * as visual/demo estimates; nothing pretends to be a real external API call.
 */

const LATENCY_MS = 900

function delay<T>(value: T, ms = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

const PHOTO_POOLS: Record<MealSlot, DetectedFood[][]> = {
  cafe: [
    [
      { name: 'Ovos mexidos', tags: ['proteina'] },
      { name: 'Pão francês', tags: ['base'] },
      { name: 'Café com leite', tags: ['laticinio'] },
    ],
    [
      { name: 'Tapioca', tags: ['base'] },
      { name: 'Queijo minas', tags: ['proteina', 'laticinio'] },
      { name: 'Mamão', tags: ['fruta', 'fibra'] },
    ],
  ],
  almoco: [
    [
      { name: 'Arroz', tags: ['base'] },
      { name: 'Feijão', tags: ['fibra', 'proteina'] },
      { name: 'Frango grelhado', tags: ['proteina'] },
      { name: 'Salada de folhas', tags: ['vegetal', 'fibra'] },
    ],
    [
      { name: 'Arroz', tags: ['base'] },
      { name: 'Carne moída', tags: ['proteina'] },
      { name: 'Legumes cozidos', tags: ['vegetal', 'fibra'] },
    ],
  ],
  lanche: [
    [
      { name: 'Iogurte natural', tags: ['proteina', 'laticinio'] },
      { name: 'Banana', tags: ['fruta', 'fibra'] },
      { name: 'Aveia', tags: ['fibra'] },
    ],
    [
      { name: 'Queijo minas', tags: ['proteina', 'laticinio'] },
      { name: 'Maçã', tags: ['fruta', 'fibra'] },
    ],
  ],
  jantar: [
    [
      { name: 'Sopa de legumes', tags: ['vegetal', 'fibra'] },
      { name: 'Frango desfiado', tags: ['proteina'] },
    ],
    [
      { name: 'Tapioca', tags: ['base'] },
      { name: 'Queijo minas', tags: ['proteina', 'laticinio'] },
      { name: 'Tomate', tags: ['vegetal'] },
    ],
  ],
}

function coverageLabels(detected: DetectedFood[]): { label: string; value: string }[] {
  const has = (tag: string) => detected.some((d) => d.tags.includes(tag as never))
  return [
    { label: 'Proteína', value: has('proteina') ? 'Boa presença' : 'Pouco presente' },
    { label: 'Vegetais', value: has('vegetal') ? 'Presente' : 'Não identificado' },
    { label: 'Fibra', value: has('fibra') ? 'Moderada' : 'Pouco presente' },
    { label: 'Variedade', value: detected.length >= 3 ? 'Boa' : 'Simples' },
  ]
}

function improvementFor(detected: DetectedFood[], ctx?: CareContext): string | undefined {
  const has = (tag: string) => detected.some((d) => d.tags.includes(tag as never))
  if (!has('proteina'))
    return 'Se você conseguir, uma fonte de proteína simples (ovo, queijo ou iogurte) deixaria essa refeição mais completa.'
  if (!has('fruta') && ctx?.todayCoverageGaps.some((g) => g.includes('fruta')))
    return 'Se você conseguir, adicionar uma fruta mais tarde pode aumentar a variedade do seu dia.'
  if (!has('vegetal'))
    return 'Se der, somar um vegetal na próxima refeição aumenta a variedade do dia.'
  return undefined
}

// ---------------------------------------------------------------------------
// Care question answering — safety-routed, context-aware templates
// ---------------------------------------------------------------------------

function answerFor(question: string, ctx: CareContext): CareAnswer {
  const category = classifyRequest(question)
  const q = question.toLowerCase()

  switch (category) {
    case 'urgencia_potencial':
      return {
        category,
        body: `${ctx.firstName}, isso pode precisar de avaliação médica — e não é algo para resolvermos por aqui. Se você estiver se sentindo mal agora, procure atendimento médico ou entre em contato com ${ctx.physicianName ?? 'seu médico'} o quanto antes. Posso registrar o que você está sentindo para facilitar essa conversa.`,
        action: { label: 'Preparar para o médico', to: '/app/preparar-consulta' },
      }
    case 'decisao_medicacao':
      return {
        category,
        body: 'Alterações do tratamento — dose, horários, pausas ou trocas — precisam ser definidas pelo profissional que acompanha você. Isso não é algo que eu possa orientar. Posso registrar essa dúvida e preparar uma mensagem com seu histórico recente para enviar ao médico.',
        action: { label: 'Preparar para o médico', to: '/app/preparar-consulta' },
      }
    case 'pedido_diagnostico': {
      const isHair = /cabelo/.test(q)
      return {
        category,
        body: isHair
          ? 'Não consigo determinar a causa da queda de cabelo — vários fatores podem contribuir ao mesmo tempo, e isso pede avaliação profissional. O que posso fazer: organizar suas observações recentes (queda percebida, apetite, alimentação registrada) em um resumo para você levar à sua equipe.'
          : 'Isso é uma pergunta de diagnóstico, e diagnóstico é papel da sua equipe de saúde — não meu. O que posso fazer é organizar seus registros recentes em um resumo claro para essa conversa.',
        action: { label: 'Preparar resumo para meu profissional', to: '/app/cabelo' },
      }
    }
    case 'relato_sintoma': {
      const symptomTip = /enjoo|n[áa]usea/.test(q)
        ? 'Nos seus registros, refeições menores e mais frequentes costumam ser mais confortáveis nesses dias — e formatos líquidos, como vitamina ou sopa, tendem a descer melhor.'
        : 'Vale registrar isso no check-in de hoje para que o padrão fique visível para sua equipe.'
      return {
        category,
        body: `Sinto muito que você esteja passando por isso, ${ctx.firstName}. ${symptomTip} Registrei a observação. Se isso se repetir ou piorar, ${ctx.professionalName ?? 'sua nutricionista'} e ${ctx.physicianName ?? 'seu médico'} devem ficar sabendo — posso preparar essa mensagem.`,
        action: { label: 'Fazer o check-in de hoje', to: '/app/checkin' },
      }
    }
    case 'substituicao': {
      const noChicken = /frango/.test(q)
      const dinner = ctx.planMealTitles.jantar
      if (noChicken) {
        return {
          category,
          body: `Sem problema. Olhando seu plano de hoje${dinner ? ` (${dinner})` : ''} e suas preferências, duas trocas que mantêm a proteína: 1) Caldo de feijão com 1 ovo — usa o que você já tem; 2) Tapioca com queijo. ${ctx.proteinConsistency !== 'boa' ? 'Como a proteína apareceu menos nos seus últimos registros, essas opções ajudam a compensar.' : 'Qualquer uma cobre bem a noite.'}`,
        }
      }
      return {
        category,
        body: `Posso trocar sim. Para manter o dia equilibrado, procuro algo com papel parecido no seu plano. Boas opções agora: iogurte com fruta (rápido e com proteína), ovos mexidos (5 minutos) ou uma sopa se for para o jantar. ${ctx.appetiteMode !== 'normal' ? 'Como seu apetite está menor, sugeri formatos pequenos e fáceis.' : ''} Se preferir, abra a refeição no seu plano e toque em "Quero trocar" para ver as alternativas já aprovadas.`,
        action: { label: 'Ver plano de hoje', to: '/app/plano' },
      }
    }
    case 'educacao': {
      if (/prote[íi]na/.test(q))
        return {
          category,
          body: 'Proteína é o nutriente que ajuda a preservar sua massa muscular — algo especialmente importante durante tratamentos em que se come menos. Na prática: ovos, frango, carnes, peixes, iogurte, queijo e feijão são as fontes mais comuns na rotina brasileira. Seu plano procura garantir pelo menos uma fonte por refeição, priorizando os horários em que você come melhor.',
        }
      if (/fibra/.test(q))
        return {
          category,
          body: 'Fibra é a parte dos alimentos vegetais que ajuda o intestino a funcionar bem — útil quando o trânsito fica mais lento. Fontes simples do dia a dia: feijão, aveia, frutas com casca, legumes e folhas. Pequenas quantidades espalhadas pelo dia funcionam melhor que muito de uma vez.',
        }
      return {
        category,
        body: 'Boa pergunta! Em resumo: seu plano se organiza em torno de cobertura nutricional — proteína, hidratação, vegetais, frutas, fibra e variedade — em vez de contagem de calorias. A ideia é que cada dia cubra o essencial do jeito mais realista possível para a sua rotina. Se quiser, explico qualquer categoria em detalhe.',
      }
    }
    case 'execucao_nutricional':
    default: {
      if (/sem fome|não estou com fome|pouco apetite/.test(q)) {
        return {
          category: 'execucao_nutricional',
          body: `Tudo bem, ${ctx.firstName} — isso acontece e o plano se adapta. ${ctx.hardestSlot === 'jantar' ? 'Seu apetite costuma cair à noite, então vamos simplificar o jantar.' : 'Vamos simplificar a próxima refeição.'} Ideias que funcionam para você: vitamina de banana com aveia, iogurte com fruta, ou uma porção pequena de sopa. O Resgate de Refeição monta isso em um toque.`,
          action: { label: 'Abrir Resgate de Refeição', to: '/app/hoje?rescue=1' },
        }
      }
      if (/faltou|falta|ainda não/.test(q)) {
        const gaps = ctx.todayCoverageGaps
        return {
          category: 'execucao_nutricional',
          body:
            gaps.length > 0
              ? `Com base no que você registrou hoje: ${gaps.join(' ')} De resto, o dia está bem coberto — nada de contagem obsessiva, só o essencial.`
              : `Pelo que você registrou, o dia está bem coberto: proteína, base e hidratação apareceram. Se quiser somar algo, uma fruta no fim do dia é sempre um bom extra. 🍊`,
          action: { label: 'Ver cobertura do dia', to: '/app/progresso' },
        }
      }
      if (/mercado|lista|compra/.test(q)) {
        return {
          category: 'execucao_nutricional',
          body: 'Sua lista da semana já está montada a partir do seu plano — agrupada por proteínas, frutas, verduras, base e laticínios. Posso ajustar para um orçamento menor ou para menos dias se você quiser.',
          action: { label: 'Abrir lista da semana', to: '/app/mercado' },
        }
      }
      if (/viajar|viagem/.test(q)) {
        return {
          category: 'execucao_nutricional',
          body: 'Boa viagem! Ative o modo viagem que eu adapto a apresentação do seu plano: opções que não dependem de cozinha, escolhas de restaurante alinhadas ao seu plano e um checklist de itens fáceis de levar (frutas, castanhas, iogurte de mercado).',
          action: { label: 'Ativar modo viagem', to: '/app/viagem' },
        }
      }
      if (/por que.*(mudou|mudan)/.test(q)) {
        return {
          category: 'execucao_nutricional',
          body: ctx.planChangeReason
            ? `Seu plano mudou por um motivo específico: ${ctx.planChangeReason}`
            : 'Seu plano está na versão mais recente aprovada pela sua nutricionista, sem mudanças recentes. Quando algo mudar, você sempre verá o motivo em "Por que mudou?" — nada muda sem explicação.',
          action: { label: 'Ver histórico do plano', to: '/app/plano' },
        }
      }
      if (/restaurante|comendo fora|cardápio|cardapio/.test(q)) {
        return {
          category: 'execucao_nutricional',
          body: 'Deixa comigo. Me envie uma foto do cardápio ou digite as opções, e eu aponto o que encaixa melhor com o seu dia — sem proibir nada, só priorizando. O modo restaurante faz isso direto.',
          action: { label: 'Abrir modo restaurante', to: '/app/restaurante' },
        }
      }
      return {
        category: 'execucao_nutricional',
        body: `Estou aqui para ajudar com a execução do seu dia, ${ctx.firstName}: trocar refeições, montar opções com o que você tem, analisar cardápios ou explicar seu plano. ${ctx.appetiteMode !== 'normal' ? 'Hoje seu plano está em modo apetite baixo, então as sugestões estão mais leves.' : 'Seu dia está fluindo bem até aqui.'} O que você quer resolver primeiro?`,
      }
    }
  }
}

// ---------------------------------------------------------------------------

const DEMO_MENU: MenuAnalysis = {
  restaurantNote:
    'Análise demonstrativa de um cardápio executivo típico. Nada aqui é proibido — a ordem é só de melhor encaixe com seu dia.',
  options: [
    {
      kind: 'melhor_encaixe',
      name: 'Grelhado do dia com arroz, feijão e salada',
      description: 'Frango ou carne grelhada com acompanhamentos clássicos.',
      why: 'Cobre proteína e vegetais de uma vez — exatamente o que menos apareceu no seu dia até agora.',
    },
    {
      kind: 'boa_opcao',
      name: 'Omelete com salada e batata',
      description: 'Opção mais leve, boa para dias de menos apetite.',
      why: 'Proteína presente em formato fácil de consumir.',
    },
    {
      kind: 'se_quiser_muito',
      name: 'Massa ao molho',
      description: 'Se é isso que você quer hoje, tudo bem.',
      why: 'Você não precisa evitar. Como seu dia teve pouca proteína até agora, vale considerar adicionar uma fonte proteica ao prato (frango, ovo ou queijo).',
    },
  ],
}

export class MockAIProvider implements AIProvider {
  readonly name = 'MockAIProvider'
  readonly isMock = true

  analyzeMealPhoto(slot: MealSlot, fileName = ''): Promise<MealPhotoAnalysis> {
    const pool = PHOTO_POOLS[slot]
    const detected = pool[hashString(fileName || slot) % pool.length]
    return delay({
      detected,
      confidenceNote: 'Estimativa visual — confirme os alimentos para melhorar o registro.',
      coverage: coverageLabels(detected),
      improvement: improvementFor(detected),
    })
  }

  analyzeAfterPhoto(_slot: MealSlot): Promise<AfterPhotoAnalysis> {
    return delay({
      completion: 'maior_parte',
      message: 'Você parece ter consumido aproximadamente a maior parte da refeição.',
    })
  }

  parseTextMeal(text: string): Promise<ParsedMeal> {
    const lower = text.toLowerCase()
    const items: DetectedFood[] = []
    const matched = new Set<string>()
    for (const food of FOODS) {
      const first = food.name.toLowerCase().split(' ')[0]
      if (lower.includes(first) && !matched.has(food.name)) {
        matched.add(food.name)
        items.push({ name: food.name, tags: food.tags })
      }
    }
    // common phrasing not in the catalog
    if (/salada/.test(lower) && !matched.has('Salada de folhas')) {
      items.push({ name: 'Salada de folhas', tags: ['vegetal', 'fibra'] })
    }
    if (/vitamina/.test(lower)) {
      items.push({ name: 'Vitamina de banana', tags: ['proteina', 'fruta', 'laticinio'] })
    }
    if (/sopa|caldo/.test(lower)) {
      items.push({ name: 'Sopa de legumes', tags: ['vegetal', 'fibra'] })
    }
    const unrecognized =
      items.length === 0 ? [text.trim()] : []
    return delay({ items, unrecognized }, 600)
  }

  analyzeMenu(input: { kind: 'foto' | 'texto'; text?: string }, ctx: CareContext): Promise<MenuAnalysis> {
    const analysis: MenuAnalysis = {
      ...DEMO_MENU,
      options: DEMO_MENU.options.map((o) =>
        o.kind === 'melhor_encaixe' && ctx.proteinConsistency === 'boa'
          ? { ...o, why: 'Prato completo e familiar — encaixa bem com o equilíbrio do seu dia.' }
          : o,
      ),
    }
    if (input.kind === 'texto' && input.text && input.text.trim().length > 3) {
      analysis.restaurantNote = `Analisando as opções que você descreveu (modo demonstração usa um cardápio típico como referência).`
    }
    return delay(analysis, 1100)
  }

  pantrySuggestions(available: string[], ctx: CareContext): Promise<PantrySuggestion[]> {
    const has = (n: string) => available.some((a) => a.toLowerCase().includes(n))
    const out: PantrySuggestion[] = []
    if (has('ovo') && (has('arroz') || has('feijão') || has('feijao'))) {
      out.push({
        title: 'Arroz com ovo e o que houver de verde',
        description: 'Porção de arroz aquecida com 1–2 ovos por cima.',
        usesFoods: ['Ovos', 'Arroz'],
        tags: ['proteina', 'base'],
        why: 'Resolve proteína e base em menos de 10 minutos, com o que já existe.',
      })
    }
    if (has('feijão') || has('feijao')) {
      out.push({
        title: 'Caldo de feijão reforçado',
        description: 'Feijão batido, aquecido com 1 ovo mexido dentro.',
        usesFoods: ['Feijão', 'Ovos'],
        tags: ['proteina', 'fibra'],
        why:
          ctx.appetiteMode !== 'normal'
            ? 'Formato líquido e morno — mais fácil nos dias de menos apetite.'
            : 'Aproveita o feijão pronto com um reforço de proteína.',
      })
    }
    if (has('iogurte') && has('banana')) {
      out.push({
        title: 'Iogurte com banana e aveia',
        description: 'Montado em 1 minuto, sem fogão.',
        usesFoods: ['Iogurte natural', 'Banana', 'Aveia'],
        tags: ['proteina', 'fruta', 'fibra', 'laticinio'],
        why: 'Cobre proteína, fruta e fibra sem preparo nenhum.',
      })
    }
    if (has('frango')) {
      out.push({
        title: 'Frango desfiado com legumes',
        description: 'Refogado rápido com os legumes disponíveis.',
        usesFoods: ['Frango grelhado', 'Legumes cozidos'],
        tags: ['proteina', 'vegetal'],
        why: 'Proteína principal do seu plano, no formato que você já conhece.',
      })
    }
    if (out.length === 0) {
      out.push({
        title: 'Prato simples com o que houver',
        description: 'Combine uma base (arroz, pão, batata) com qualquer proteína disponível.',
        usesFoods: available.slice(0, 3),
        tags: ['base'],
        why: 'Consistência vale mais que perfeição — um prato simples já cumpre o dia.',
      })
    }
    return delay(out.slice(0, 3), 1000)
  }

  answerCareQuestion(question: string, ctx: CareContext): Promise<CareAnswer> {
    return delay(answerFor(question, ctx), 800)
  }

  generateProfessionalSummary(
    ctx: CareContext,
    extra: { lowAppetiteDays: number; hairMentions: number },
  ): Promise<ProfessionalSummary> {
    const parts: string[] = []
    parts.push(
      `Nos últimos 7 dias, ${ctx.firstName} relatou apetite reduzido em ${extra.lowAppetiteDays} dia${extra.lowAppetiteDays === 1 ? '' : 's'}.`,
    )
    if (ctx.hardestSlot === 'jantar') parts.push('A maior dificuldade ocorreu no jantar.')
    else if (ctx.hardestSlot) parts.push(`A refeição mais difícil foi o ${ctx.hardestSlot === 'cafe' ? 'café da manhã' : ctx.hardestSlot}.`)
    if (ctx.proteinConsistency !== 'boa')
      parts.push('O registro alimentar sugere menor consistência proteica nos dias de apetite baixo.')
    if (ctx.hydration !== 'boa') parts.push('A hidratação registrada ficou abaixo do combinado em parte dos dias.')
    if (extra.hairMentions > 0)
      parts.push(
        `Ela também relatou aumento percebido na queda de cabelo em ${extra.hairMentions} check-in${extra.hairMentions === 1 ? '' : 's'}.`,
      )
    if (parts.length === 1) parts.push('O padrão alimentar se manteve estável, com boa adesão ao plano.')

    const reviewQuestions = [
      'Revisar tolerância ao plano atual.',
      ctx.hardestSlot === 'jantar'
        ? 'Perguntar sobre facilidade de consumo no período noturno.'
        : 'Perguntar sobre os horários de maior facilidade para comer.',
      'Revisar registro alimentar completo.',
    ]
    if (extra.hairMentions > 0) reviewQuestions.push('Registrar a evolução da queixa de queda de cabelo.')

    return delay({ paragraph: parts.join(' '), reviewQuestions }, 1000)
  }

  generateDoctorPrep(
    ctx: CareContext,
    extra: { sinceLabel: string; hairMentions: number },
  ): Promise<string> {
    const lines: string[] = [`Desde ${extra.sinceLabel}:`]
    lines.push(
      ctx.appetiteMode === 'normal'
        ? '• Meu apetite se manteve estável na maior parte dos dias.'
        : '• Meu apetite esteve reduzido, principalmente à noite.',
    )
    if (ctx.recentSymptoms.length > 0)
      lines.push(`• Senti com alguma frequência: ${ctx.recentSymptoms.join(', ')}.`)
    if (ctx.proteinConsistency !== 'boa')
      lines.push('• Nos dias mais difíceis, comi menos proteína do que o planejado.')
    if (ctx.hydration !== 'boa') lines.push('• Beber água tem sido mais difícil que o normal.')
    if (extra.hairMentions > 0)
      lines.push('• Percebi aumento na queda de cabelo nas últimas semanas.')
    lines.push('')
    lines.push('O que eu gostaria de conversar:')
    lines.push('• Como está minha evolução geral no tratamento?')
    if (extra.hairMentions > 0) lines.push('• A queda de cabelo merece alguma investigação?')
    if (ctx.recentSymptoms.length > 0) lines.push('• Há algo a ajustar por causa dos desconfortos?')
    return delay(lines.join('\n'), 900)
  }
}
