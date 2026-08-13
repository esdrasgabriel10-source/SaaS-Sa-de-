import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ChefHat,
  Clock,
  Gauge,
  MessageCircle,
  RefreshCw,
  ShoppingBasket,
} from 'lucide-react'
import type { MealSlot } from '@/domain/types'
import { RECIPES } from '@/data/foods'
import { useAppStore, useDb } from '@/state/store'
import { getLoggedSlotsToday } from '@/state/selectors'
import { slotLabel } from '@/domain/engine/patientState'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { EmptyState } from '@/components/ui/Feedback'
import { MealVisualPlate, SectionTitle } from '@/components/ui/Display'
import { EFFORT_LABEL, TAG_LABEL } from '@/components/plan/labels'

/** Recipe detail — everything needed to cook it, plus actions that work. */

const DIFFICULTY_LABEL: Record<'facil' | 'media', string> = {
  facil: 'Fácil',
  media: 'Média',
}

export default function ReceitaPage() {
  const { id } = useParams()
  const db = useDb()
  const navigate = useNavigate()
  const logMeal = useAppStore((s) => s.logMeal)

  const [loggedSlot, setLoggedSlot] = useState<MealSlot | null>(null)
  const [addingToList, setAddingToList] = useState(false)
  const navigateTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (navigateTimer.current !== null) window.clearTimeout(navigateTimer.current)
    },
    [],
  )

  const recipe = RECIPES.find((r) => r.id === id)

  if (!recipe) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
        <EmptyState
          emoji="🍽️"
          title="Receita não encontrada"
          description="Essa receita não está mais por aqui — mas seu plano continua cheio de opções."
          action={
            <Button variant="secondary" onClick={() => navigate('/app/plano')}>
              Voltar ao plano
            </Button>
          }
        />
      </div>
    )
  }

  const loggedSlots = getLoggedSlotsToday(db)
  const targetSlot = recipe.slots.find((s) => !loggedSlots.includes(s)) ?? recipe.slots[0]

  const registerEaten = () => {
    if (loggedSlot) return
    logMeal({
      slot: targetSlot,
      items: [recipe.name],
      tags: recipe.tags,
      method: 'manual',
      status: 'comido',
      completion: 'quase_tudo',
    })
    setLoggedSlot(targetSlot)
  }

  const addIngredientsToList = () => {
    if (addingToList) return
    setAddingToList(true)
    navigateTimer.current = window.setTimeout(() => navigate('/app/mercado'), 1400)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <Link
        to="/app/plano"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-400 transition-colors hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao plano
      </Link>

      {/* Hero */}
      <header className="mt-4 animate-fade-up">
        <MealVisualPlate emojis={[recipe.emoji]} tone={1} size="lg" />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-ink-900 text-balance">
          {recipe.name}
        </h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-500">{recipe.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip tone="plain">
            <Clock className="size-3" aria-hidden />
            {recipe.timeMinutes} min
          </Chip>
          <Chip tone="plain">
            <ChefHat className="size-3" aria-hidden />
            {DIFFICULTY_LABEL[recipe.difficulty]}
          </Chip>
          <Chip tone="plain">
            <Gauge className="size-3" aria-hidden />
            {EFFORT_LABEL[recipe.effort]}
          </Chip>
          {recipe.tags.map((tag) => (
            <Chip key={tag} tone="sage">
              {TAG_LABEL[tag]}
            </Chip>
          ))}
        </div>
      </header>

      {/* Why it is in the plan */}
      <Card tone="brand" className="mt-5 p-4 animate-fade-up">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
          Por que está no seu plano
        </p>
        <p className="mt-1 text-sm leading-relaxed text-ink-700">{recipe.whyInPlan}</p>
      </Card>

      {/* Ingredients */}
      <section className="mt-7 space-y-3 animate-fade-up">
        <SectionTitle>Ingredientes</SectionTitle>
        <Card className="p-4">
          <ul className="space-y-2">
            {recipe.ingredients.map((ingredient) => (
              <li key={ingredient} className="flex items-start gap-2.5 text-sm text-ink-700">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand-400" aria-hidden />
                {ingredient}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Steps */}
      <section className="mt-7 space-y-3 animate-fade-up">
        <SectionTitle>Modo de preparo</SectionTitle>
        <Card className="p-4">
          <ol className="space-y-3">
            {recipe.steps.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-extrabold text-brand-700"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <p className="text-sm leading-relaxed text-ink-700">{step}</p>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      {/* Substitutions */}
      <section className="mt-7 space-y-3 animate-fade-up">
        <SectionTitle>Substituições possíveis</SectionTitle>
        <Card className="p-4">
          <ul className="space-y-2">
            {recipe.substitutions.map((sub) => (
              <li key={sub} className="flex items-start gap-2.5 text-sm text-ink-700">
                <RefreshCw className="mt-0.5 size-3.5 shrink-0 text-brand-600" aria-hidden />
                {sub}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Actions */}
      <section className="mt-8 space-y-2.5">
        {loggedSlot ? (
          <Card tone="brand" className="animate-pop p-4" role="status">
            <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
              <Check className="size-4 text-brand-700" aria-hidden />
              Registrado como {slotLabel(loggedSlot)} de hoje
            </p>
            <p className="mt-1 text-[13px] text-ink-700">
              Boa! Isso já conta na sua cobertura do dia.
            </p>
            <Link
              to="/app/hoje"
              className="mt-2 inline-block text-sm font-bold text-brand-700 hover:underline"
            >
              Ver no Hoje
            </Link>
          </Card>
        ) : (
          <div>
            <Button full size="lg" onClick={registerEaten}>
              <Check className="size-4" aria-hidden />
              Registrar que comi
            </Button>
            <p className="mt-1.5 text-center text-xs text-ink-400">
              Entra como {slotLabel(targetSlot)} de hoje.
            </p>
          </div>
        )}

        {addingToList ? (
          <Card tone="sage" className="animate-fade-in p-4" role="status">
            <p className="text-sm text-ink-700">
              Anotado! Sua lista de mercado já considera o seu plano — abrindo a lista…
            </p>
          </Card>
        ) : (
          <Button full variant="secondary" onClick={addIngredientsToList}>
            <ShoppingBasket className="size-4" aria-hidden />
            Adicionar ingredientes à lista
          </Button>
        )}

        <Button full variant="ghost" onClick={() => navigate('/app/nura')}>
          <MessageCircle className="size-4" aria-hidden />
          Perguntar à Nura sobre esta receita
        </Button>
      </section>
    </div>
  )
}
