import { useEffect, useMemo, useState } from 'react'
import { Check, RotateCcw, ShoppingBasket, Sparkles, X } from 'lucide-react'
import type { FoodCategory } from '@/domain/types'
import type { CareAnswer } from '@/services/ai'
import { useDb } from '@/state/store'
import { getActivePlan } from '@/state/selectors'
import { getAIProvider, buildCareContext } from '@/services/ai'
import { RECIPES, foodByName } from '@/data/foods'
import { cn } from '@/lib/cn'
import { brand } from '@/config/brand'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { AITyping, EmptyState } from '@/components/ui/Feedback'

/**
 * Lista da semana — derived from the active plan's foods + recipe
 * ingredients, grouped by market section. Bought/removed state is local to
 * the device (localStorage), because a shopping list is a personal scratchpad.
 */

const STORAGE_KEY = 'nura-market-v1'

interface MarketItem {
  key: string
  name: string
  measure?: string
  emoji?: string
  category: FoodCategory | 'outro'
}

interface MarketPrefs {
  bought: string[]
  removed: string[]
}

function loadPrefs(): MarketPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MarketPrefs>
      return {
        bought: Array.isArray(parsed.bought) ? parsed.bought : [],
        removed: Array.isArray(parsed.removed) ? parsed.removed : [],
      }
    }
  } catch {
    // corrupted storage — start fresh
  }
  return { bought: [], removed: [] }
}

/** strips household quantities from a recipe ingredient for display */
function cleanIngredientName(raw: string): string {
  const withoutParens = raw.replace(/\s*\(.*?\)\s*/g, ' ').trim()
  const parts = withoutParens.split(/\s+de\s+/i)
  const last = parts[parts.length - 1]
    .replace(/^[\d½¼¾]+\s*/, '')
    .replace(/\s+a gosto$/i, '')
    .trim()
  if (last.length === 0) return withoutParens
  return last.charAt(0).toUpperCase() + last.slice(1)
}

function resolveIngredient(raw: string): MarketItem {
  const direct = foodByName(raw.trim())
  if (direct) {
    return {
      key: direct.name.toLowerCase(),
      name: direct.name,
      measure: direct.householdMeasure,
      emoji: direct.emoji,
      category: direct.category,
    }
  }
  for (const word of raw.toLowerCase().split(/[\s,]+/)) {
    if (word.length < 4) continue
    const food = foodByName(word)
    if (food) {
      return {
        key: food.name.toLowerCase(),
        name: food.name,
        measure: food.householdMeasure,
        emoji: food.emoji,
        category: food.category,
      }
    }
  }
  const cleaned = cleanIngredientName(raw)
  return { key: cleaned.toLowerCase(), name: cleaned, category: 'outro' }
}

const GROUPS: { label: string; categories: (FoodCategory | 'outro')[] }[] = [
  { label: 'Proteínas', categories: ['proteina', 'leguminosa'] },
  { label: 'Frutas', categories: ['fruta'] },
  { label: 'Verduras e legumes', categories: ['vegetal'] },
  { label: 'Carboidratos e base', categories: ['carboidrato'] },
  { label: 'Laticínios', categories: ['laticinio'] },
  { label: 'Outros', categories: ['outro'] },
]

const QUICK_ASKS: { label: string; question: string; markBought?: string[] }[] = [
  { label: 'Deixe mais barato', question: 'Consegue deixar a lista do mercado mais barata?' },
  { label: 'Quero comprar para 3 dias', question: 'Quero fazer compras só para 3 dias — como ajusto a lista?' },
  {
    label: 'Já tenho ovos e arroz',
    question: 'Já tenho ovos e arroz em casa. O que posso tirar da lista de compras?',
    markBought: ['ovos', 'arroz'],
  },
]

export default function MercadoPage() {
  const db = useDb()
  const plan = getActivePlan(db)
  const [prefs, setPrefs] = useState<MarketPrefs>(loadPrefs)
  const [asking, setAsking] = useState<string | null>(null)
  const [aiReply, setAiReply] = useState<{ question: string; answer: CareAnswer } | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    } catch {
      // storage unavailable — list still works for the session
    }
  }, [prefs])

  const items = useMemo(() => {
    const map = new Map<string, MarketItem>()
    const push = (raw: string) => {
      const item = resolveIngredient(raw)
      if (!map.has(item.key)) map.set(item.key, item)
    }
    for (const meal of plan.meals) {
      for (const food of meal.foods) push(food)
      if (meal.recipeId) {
        const recipe = RECIPES.find((r) => r.id === meal.recipeId)
        for (const ingredient of recipe?.ingredients ?? []) push(ingredient)
      }
    }
    return Array.from(map.values())
  }, [plan])

  const visible = items.filter((i) => !prefs.removed.includes(i.key))
  const boughtCount = visible.filter((i) => prefs.bought.includes(i.key)).length

  const toggleBought = (key: string) => {
    setPrefs((p) => ({
      ...p,
      bought: p.bought.includes(key) ? p.bought.filter((k) => k !== key) : [...p.bought, key],
    }))
  }

  const removeItem = (key: string) => {
    setPrefs((p) => ({ ...p, removed: [...p.removed, key] }))
  }

  const restoreRemoved = () => {
    setPrefs((p) => ({ ...p, removed: [] }))
  }

  const ask = async (quick: (typeof QUICK_ASKS)[number]) => {
    if (asking) return
    setAsking(quick.label)
    setAiReply(null)
    if (quick.markBought) {
      setPrefs((p) => ({
        ...p,
        bought: [...new Set([...p.bought, ...quick.markBought!])],
      }))
    }
    try {
      const answer = await getAIProvider().answerCareQuestion(quick.question, buildCareContext(db))
      setAiReply({ question: quick.label, answer })
    } finally {
      setAsking(null)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="animate-fade-up">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Lista da semana</h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Montada a partir do seu plano atual — só o que as suas refeições realmente usam.
        </p>
        <div className="mt-3 flex items-center gap-2.5">
          <Chip tone="brand">
            <ShoppingBasket className="size-3" aria-hidden />
            {boughtCount} de {visible.length} itens comprados
          </Chip>
          {prefs.removed.length > 0 && (
            <button
              onClick={restoreRemoved}
              className="flex items-center gap-1 text-xs font-semibold text-ink-400 transition-colors hover:text-brand-700"
            >
              <RotateCcw className="size-3" aria-hidden />
              Restaurar {prefs.removed.length} removido{prefs.removed.length > 1 ? 's' : ''}
            </button>
          )}
        </div>
        {visible.length > 0 && (
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-sage-100"
            role="img"
            aria-label={`${boughtCount} de ${visible.length} itens comprados`}
          >
            <div
              className="h-full rounded-full bg-brand-500 transition-all duration-300"
              style={{ width: `${visible.length > 0 ? (boughtCount / visible.length) * 100 : 0}%` }}
            />
          </div>
        )}
      </header>

      {/* AI quick-asks */}
      <div className="mt-5 animate-fade-up">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
          Ajustar com a {brand.assistantShortName}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {QUICK_ASKS.map((quick) => (
            <button
              key={quick.label}
              onClick={() => void ask(quick)}
              disabled={asking !== null}
              className="flex items-center gap-1.5 rounded-full border border-sage-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-ink-700 shadow-soft transition-colors hover:border-brand-300 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Sparkles className="size-3.5 text-brand-600" aria-hidden />
              {quick.label}
            </button>
          ))}
        </div>

        {asking && (
          <Card tone="brand" className="mt-3 flex items-center gap-2 px-4 py-2.5">
            <Sparkles className="size-4 shrink-0 text-brand-700" aria-hidden />
            <AITyping />
          </Card>
        )}
        {aiReply && (
          <Card tone="brand" className="mt-3 animate-fade-up p-4">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden />
              <div className="min-w-0">
                <p className="text-xs font-bold text-brand-700">
                  {brand.assistantShortName} · sobre “{aiReply.question}”
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-700">{aiReply.answer.body}</p>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Grouped list */}
      {visible.length === 0 ? (
        <EmptyState
          className="mt-6"
          emoji="🧺"
          title="Lista vazia por aqui"
          description="Você removeu todos os itens. Restaure a lista ou aguarde o próximo plano."
        />
      ) : (
        <div className="mt-6 space-y-5">
          {GROUPS.map((group) => {
            const groupItems = visible.filter((i) => group.categories.includes(i.category))
            if (groupItems.length === 0) return null
            return (
              <section key={group.label} className="animate-fade-up">
                <h2 className="mb-2 text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">
                  {group.label}
                </h2>
                <Card className="divide-y divide-sage-100">
                  {groupItems.map((item) => {
                    const bought = prefs.bought.includes(item.key)
                    return (
                      <div key={item.key} className="flex items-center gap-3 px-4 py-3">
                        <button
                          onClick={() => toggleBought(item.key)}
                          aria-pressed={bought}
                          aria-label={`${bought ? 'Desmarcar' : 'Marcar'} ${item.name} como comprado`}
                          className={cn(
                            'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                            bought
                              ? 'border-brand-600 bg-brand-600 text-white'
                              : 'border-sage-300 bg-white hover:border-brand-400',
                          )}
                        >
                          {bought && <Check className="size-3.5" aria-hidden />}
                        </button>
                        {item.emoji && (
                          <span className="text-lg" aria-hidden>
                            {item.emoji}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              'text-sm font-semibold transition-colors',
                              bought ? 'text-ink-300 line-through' : 'text-ink-900',
                            )}
                          >
                            {item.name}
                          </p>
                          {item.measure && (
                            <p className="text-xs text-ink-400">{item.measure}</p>
                          )}
                        </div>
                        <button
                          onClick={() => removeItem(item.key)}
                          aria-label={`Remover ${item.name} da lista`}
                          className="rounded-full p-1.5 text-ink-300 transition-colors hover:bg-warm-50 hover:text-warm-600"
                        >
                          <X className="size-4" aria-hidden />
                        </button>
                      </div>
                    )
                  })}
                </Card>
              </section>
            )
          })}
        </div>
      )}

      <p className="mt-6 text-center text-[11px] text-ink-400">
        A lista se refaz quando seu plano muda. Marcações ficam salvas só neste dispositivo.
      </p>
    </div>
  )
}
