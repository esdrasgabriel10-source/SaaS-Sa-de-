import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Check, Luggage } from 'lucide-react'
import type { MealSlot } from '@/domain/types'
import { slotLabel } from '@/domain/engine/patientState'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { ChoiceChip } from '@/components/ui/Chip'
import { PageHeader, SectionTitle } from '@/components/ui/Display'

/**
 * Vou viajar — three questions turn the plan into a travel-friendly version:
 * simple meal formats, restaurant guidance and a packing checklist.
 * Deterministic content; no AI call needed.
 */

type TravelDays = '1_2' | '3_5' | 'mais'
type Kitchen = 'sim' | 'nao'
type Restaurants = 'sim' | 'as_vezes' | 'nao'

interface TravelMeal {
  slot: MealSlot
  emoji: string
  title: string
  description: string
}

function buildTravelMeals(kitchen: Kitchen, restaurants: Restaurants): TravelMeal[] {
  const eatOut = restaurants !== 'nao'

  if (kitchen === 'sim') {
    return [
      {
        slot: 'cafe',
        emoji: '🍳',
        title: 'Ovos mexidos ou iogurte com fruta',
        description:
          'Preparo de 5 minutos com itens fáceis de achar em qualquer mercado — 2 ovos, ou 1 pote de iogurte com banana.',
      },
      {
        slot: 'almoco',
        emoji: eatOut ? '🍽️' : '🍛',
        title: eatOut ? 'Restaurante: prato simples' : 'Arroz com ovo e legumes',
        description: eatOut
          ? 'Um prato feito com proteína + arroz e salada funciona em qualquer cidade. Metade da porção já pode ser suficiente.'
          : 'Uma panela só: arroz, ovo por cima e os legumes que encontrar por lá.',
      },
      {
        slot: 'lanche',
        emoji: '🥣',
        title: 'Iogurte de mercado ou fruta com queijo',
        description: '1 pote de iogurte, ou 1 fruta + 1 fatia de queijo. Zero preparo.',
      },
      {
        slot: 'jantar',
        emoji: '🫓',
        title: 'Tapioca com queijo',
        description: 'Pronta em minutos e leve para a noite — no mesmo espírito do seu plano.',
      },
    ]
  }

  return [
    {
      slot: 'cafe',
      emoji: '🥣',
      title: 'Iogurte de mercado com fruta',
      description:
        '1 pote de iogurte + 1 banana ou 2 fatias de mamão — do mercado ou do café do hotel.',
    },
    {
      slot: 'almoco',
      emoji: eatOut ? '🍽️' : '🧺',
      title: eatOut ? 'Restaurante: prato simples' : 'Lanche montado: pão, queijo e fruta',
      description: eatOut
        ? 'Um prato feito com proteína + arroz e salada funciona em qualquer cidade. Metade da porção já pode ser suficiente.'
        : 'Sem cozinha por perto: um sanduíche simples de queijo + 1 fruta cobre bem o meio do dia.',
    },
    {
      slot: 'lanche',
      emoji: '🍎',
      title: 'Fruta + castanhas ou queijo',
      description: 'Fácil de carregar na bolsa e de encontrar em qualquer parada.',
    },
    {
      slot: 'jantar',
      emoji: eatOut ? '🍲' : '🫓',
      title: eatOut ? 'Restaurante: algo morno e leve' : 'Tapioca pronta com queijo',
      description: eatOut
        ? 'Sopas e caldos costumam descer melhor à noite — igual ao seu plano em casa.'
        : 'Tapioca pronta de mercado + 1 fatia de queijo: sem fogão, sem esforço.',
    },
  ]
}

function buildChecklist(days: TravelDays, kitchen: Kitchen): string[] {
  const items = [
    'Garrafa de água para o trajeto',
    'Lanches que viajam bem: castanhas, maçã, barrinha simples',
  ]
  if (kitchen === 'sim') {
    items.push('Lista rápida de mercado para a chegada: ovos, iogurte, frutas e aveia')
  } else {
    items.push('No mercado da chegada: iogurte, queijo, frutas e tapioca pronta')
  }
  if (days !== '1_2') {
    items.push('Planejar uma ida ao mercado no meio da viagem')
  }
  items.push('Seus horários de refeição anotados — manter o ritmo ajuda o apetite')
  return items
}

export default function ViagemPage() {
  const [days, setDays] = useState<TravelDays | null>(null)
  const [kitchen, setKitchen] = useState<Kitchen | null>(null)
  const [restaurants, setRestaurants] = useState<Restaurants | null>(null)
  const [checkedItems, setCheckedItems] = useState<string[]>([])

  const ready = days !== null && kitchen !== null && restaurants !== null

  const toggleItem = (item: string) =>
    setCheckedItems((current) =>
      current.includes(item) ? current.filter((i) => i !== item) : [...current, item],
    )

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <Link
        to="/app/plano"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-400 transition-colors hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao plano
      </Link>

      <PageHeader
        title="Vou viajar"
        subtitle="Três perguntas e montamos uma versão do seu plano que cabe na mala."
        className="mt-4 animate-fade-up"
      />

      {/* The 3 questions */}
      <Card className="mt-5 space-y-5 p-5 animate-fade-up">
        <fieldset>
          <legend className="text-sm font-semibold text-ink-700">Quantos dias de viagem?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <ChoiceChip selected={days === '1_2'} onClick={() => setDays('1_2')}>
              1–2 dias
            </ChoiceChip>
            <ChoiceChip selected={days === '3_5'} onClick={() => setDays('3_5')}>
              3–5 dias
            </ChoiceChip>
            <ChoiceChip selected={days === 'mais'} onClick={() => setDays('mais')}>
              Mais de 5
            </ChoiceChip>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-ink-700">
            Terá cozinha onde vai ficar?
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <ChoiceChip selected={kitchen === 'sim'} onClick={() => setKitchen('sim')}>
              Sim
            </ChoiceChip>
            <ChoiceChip selected={kitchen === 'nao'} onClick={() => setKitchen('nao')}>
              Não
            </ChoiceChip>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-ink-700">
            Vai comer em restaurantes?
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <ChoiceChip selected={restaurants === 'sim'} onClick={() => setRestaurants('sim')}>
              Sim
            </ChoiceChip>
            <ChoiceChip
              selected={restaurants === 'as_vezes'}
              onClick={() => setRestaurants('as_vezes')}
            >
              Às vezes
            </ChoiceChip>
            <ChoiceChip selected={restaurants === 'nao'} onClick={() => setRestaurants('nao')}>
              Não
            </ChoiceChip>
          </div>
        </fieldset>
      </Card>

      {!ready && (
        <p className="mt-4 flex items-center gap-2 px-1 text-sm text-ink-400 animate-fade-in">
          <Luggage className="size-4" aria-hidden />
          Responda as três perguntas e sua versão de viagem aparece aqui.
        </p>
      )}

      {ready && kitchen !== null && restaurants !== null && days !== null && (
        <div className="animate-fade-up">
          {/* Travel-friendly day plan */}
          <section className="mt-7 space-y-3">
            <SectionTitle>Um dia típico da viagem</SectionTitle>
            {buildTravelMeals(kitchen, restaurants).map((meal, i) => (
              <Card
                key={meal.slot}
                className="flex items-start gap-3.5 p-4 animate-fade-up"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-xl2 bg-gradient-to-br from-brand-50 to-sage-100 text-xl"
                  aria-hidden
                >
                  {meal.emoji}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                    {slotLabel(meal.slot)}
                  </p>
                  <p className="text-[15px] font-bold text-ink-900">{meal.title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-ink-500">
                    {meal.description}
                  </p>
                </div>
              </Card>
            ))}

            {restaurants !== 'nao' && (
              <Card tone="brand" className="p-4">
                <p className="text-sm font-bold text-ink-900">Nos restaurantes</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-700">
                  O modo restaurante ajuda a escolher na hora: você descreve o cardápio e recebe
                  sugestões que conversam com o seu plano.
                </p>
                <Link
                  to="/app/restaurante"
                  className="mt-2.5 inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline"
                >
                  Abrir modo restaurante
                  <ArrowUpRight className="size-4" aria-hidden />
                </Link>
              </Card>
            )}
          </section>

          {/* Packing checklist */}
          <section className="mt-7 space-y-3">
            <SectionTitle>O que levar</SectionTitle>
            <Card className="divide-y divide-sage-100 p-1">
              {buildChecklist(days, kitchen).map((item) => {
                const checked = checkedItems.includes(item)
                return (
                  <button
                    key={item}
                    onClick={() => toggleItem(item)}
                    aria-pressed={checked}
                    className="flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-sage-50"
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                        checked
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-sage-200 bg-white text-transparent',
                      )}
                      aria-hidden
                    >
                      <Check className="size-3.5" />
                    </span>
                    <span
                      className={cn(
                        'text-sm leading-relaxed',
                        checked ? 'text-ink-400 line-through decoration-sage-200' : 'text-ink-700',
                      )}
                    >
                      {item}
                    </span>
                  </button>
                )
              })}
            </Card>
          </section>

          {/* Gentle note */}
          <Card tone="sage" className="mt-6 p-4">
            <p className="text-[13px] leading-relaxed text-ink-700">
              💛 Em viagem, consistência vale mais que perfeição. Ficar perto do plano já é um
              ótimo resultado — e ele volta ao ritmo de sempre quando você voltar.
            </p>
          </Card>
        </div>
      )}
    </div>
  )
}
