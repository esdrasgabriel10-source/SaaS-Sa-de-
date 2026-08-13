import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Sparkles } from 'lucide-react'
import type { PantrySuggestion } from '@/services/ai'
import { buildCareContext, getAIProvider } from '@/services/ai'
import { useAppStore, useDb } from '@/state/store'
import { FOODS } from '@/data/foods'
import { slotLabel } from '@/domain/engine/patientState'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip, ChoiceChip } from '@/components/ui/Chip'
import { SectionTitle } from '@/components/ui/Display'
import { AITyping, Skeleton } from '@/components/ui/Feedback'
import { PhotoUpload } from '@/components/log/PhotoUpload'
import { emojisFor, slotForNow } from '@/components/log/helpers'

/**
 * Despensa — "o que dá para fazer com o que eu tenho?". Pick what's at home
 * (or snap the fridge) and get realistic meal ideas that fit today.
 */

type FridgeState = 'idle' | 'scanning' | 'done'

/** in demo mode, the fridge photo "detects" a realistic Brazilian staple set */
const SIMULATED_FRIDGE_SET = ['Ovos', 'Iogurte natural', 'Banana', 'Arroz', 'Feijão', 'Frango grelhado']

export default function DespensaPage() {
  const db = useDb()
  const navigate = useNavigate()
  const logMeal = useAppStore((s) => s.logMeal)

  const [selected, setSelected] = useState<string[]>([])
  const [fridgeState, setFridgeState] = useState<FridgeState>('idle')
  const [fridgeUrl, setFridgeUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<PantrySuggestion[] | null>(null)
  const [madeTitle, setMadeTitle] = useState<string | null>(null)
  const scanTimer = useRef<number | null>(null)
  const resultsRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    return () => {
      if (fridgeUrl) URL.revokeObjectURL(fridgeUrl)
    }
  }, [fridgeUrl])

  useEffect(() => {
    return () => {
      if (scanTimer.current !== null) window.clearTimeout(scanTimer.current)
    }
  }, [])

  const slot = slotForNow()

  const toggleFood = (name: string) => {
    setSelected((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]))
  }

  const handleFridgePhoto = (file: File) => {
    setFridgeUrl(URL.createObjectURL(file))
    setFridgeState('scanning')
    scanTimer.current = window.setTimeout(() => {
      setSelected((prev) => [...new Set([...prev, ...SIMULATED_FRIDGE_SET])])
      setFridgeState('done')
    }, 1100)
  }

  const fetchSuggestions = () => {
    setLoading(true)
    setSuggestions(null)
    setMadeTitle(null)
    getAIProvider()
      .pantrySuggestions(selected, buildCareContext(db))
      .then((result) => {
        setSuggestions(result)
        setLoading(false)
        window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
      })
  }

  const makeSuggestion = (s: PantrySuggestion) => {
    logMeal({
      slot,
      items: [s.title],
      tags: s.tags,
      method: 'manual',
      status: 'comido',
      visual: { emojis: emojisFor(s.usesFoods), tone: 3 },
    })
    setMadeTitle(s.title)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="animate-fade-up">
        <h1 className="text-[26px] font-extrabold tracking-tight text-ink-900">
          O que dá para fazer?
        </h1>
        <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-ink-500">
          Marque o que você tem em casa e eu monto ideias realistas — sem lista de compras, sem
          receita complicada.
        </p>
      </header>

      {/* Optional fridge photo */}
      <div className="mt-5 animate-fade-up">
        {fridgeState === 'idle' && !fridgeUrl && (
          <PhotoUpload
            id="fridge-photo"
            label="Foto da geladeira ou despensa (opcional)"
            hint="Eu marco os itens que reconhecer — você ajusta depois."
            onSelect={handleFridgePhoto}
            icon="image"
            compact
          />
        )}
        {fridgeState === 'scanning' && (
          <Card className="flex items-center gap-3 p-4">
            <AITyping />
            <p className="text-sm font-semibold text-ink-700" role="status">
              Olhando sua foto…
            </p>
          </Card>
        )}
        {fridgeState === 'done' && (
          <Card tone="sage" className="flex items-start gap-2.5 p-3.5">
            <Check className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden />
            <p className="text-sm leading-relaxed text-ink-700">
              Marquei {SIMULATED_FRIDGE_SET.length} itens que reconheci na foto.{' '}
              <span className="text-xs text-ink-500">
                (Detecção simulada no modo demonstração — confira e ajuste abaixo.)
              </span>
            </p>
          </Card>
        )}
      </div>

      {/* Food selection */}
      <div className="mt-6 space-y-3 animate-fade-up">
        <SectionTitle
          action={
            selected.length > 0 ? (
              <button
                onClick={() => setSelected([])}
                className="text-xs font-bold text-ink-400 transition-colors hover:text-ink-700"
              >
                Limpar
              </button>
            ) : undefined
          }
        >
          O que você tem em casa
        </SectionTitle>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Alimentos disponíveis em casa">
          {FOODS.map((food) => (
            <ChoiceChip
              key={food.id}
              selected={selected.includes(food.name)}
              onClick={() => toggleFood(food.name)}
            >
              {food.emoji} {food.name}
            </ChoiceChip>
          ))}
        </div>
        <Button
          full
          onClick={fetchSuggestions}
          disabled={selected.length === 0 || loading}
          className="mt-2"
        >
          {selected.length === 0
            ? 'Marque pelo menos um item'
            : `Ver ideias com ${selected.length} ${selected.length === 1 ? 'item' : 'itens'}`}
        </Button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="mt-6 space-y-3 animate-fade-up" aria-live="polite">
          <div className="flex items-center gap-2">
            <AITyping />
            <p className="text-sm font-semibold text-ink-700" role="status">
              Combinando com o seu dia…
            </p>
          </div>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-2/3" />
        </div>
      )}

      {/* Suggestions */}
      {suggestions && !loading && (
        <div ref={resultsRef} className="mt-6 space-y-3 animate-fade-up">
          <p className="text-sm leading-relaxed text-ink-700">
            Com o que você tem, estas são as opções que combinam melhor com seu dia.
          </p>
          {suggestions.map((s) => {
            const made = madeTitle === s.title
            return (
              <Card key={s.title} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-ink-900">{s.title}</p>
                    <p className="mt-0.5 text-sm text-ink-500">{s.description}</p>
                  </div>
                  {made && (
                    <Chip tone="brand" className="shrink-0">
                      <Check className="size-3" aria-hidden /> Registrada
                    </Chip>
                  )}
                </div>
                <p className="mt-2 flex items-start gap-1.5 text-xs font-medium leading-relaxed text-brand-700">
                  <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {s.why}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {s.usesFoods.map((name) => (
                    <Chip key={name} tone="sage">
                      {name}
                    </Chip>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2 border-t border-sage-100 pt-3">
                  {made ? (
                    <Button size="sm" variant="soft" onClick={() => navigate('/app/hoje')}>
                      Voltar para Hoje
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => makeSuggestion(s)} disabled={madeTitle !== null}>
                      Fazer essa
                    </Button>
                  )}
                  <Link
                    to="/app/nura"
                    className="ml-auto text-xs font-bold text-brand-700 hover:underline"
                  >
                    Perguntar à Nura
                  </Link>
                </div>
              </Card>
            )
          })}
          {madeTitle && (
            <Card tone="sage" className="p-4 animate-pop">
              <p className="text-sm leading-relaxed text-ink-700">
                “{madeTitle}” registrado como seu {slotLabel(slot)} de hoje. Cozinhar com o que se
                tem já é cuidar de você. 🤍
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
