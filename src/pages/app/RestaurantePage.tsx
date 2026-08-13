import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, Sparkles } from 'lucide-react'
import type { MenuAnalysis, MenuOption } from '@/services/ai'
import { buildCareContext, getAIProvider } from '@/services/ai'
import { useAppStore, useDb } from '@/state/store'
import { slotLabel } from '@/domain/engine/patientState'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Form'
import { AITyping, Skeleton } from '@/components/ui/Feedback'
import { PhotoUpload } from '@/components/log/PhotoUpload'
import { guessTags, slotForNow } from '@/components/log/helpers'

/**
 * Restaurante — "Estou comendo fora". Photo of the menu, a screenshot or a
 * typed description; the AI ranks options by fit, never by prohibition.
 */

type EntryKind = 'cardapio' | 'print' | 'texto'

const ENTRY_OPTIONS: { kind: EntryKind; emoji: string; title: string; description: string }[] = [
  {
    kind: 'cardapio',
    emoji: '📸',
    title: 'Fotografar o cardápio',
    description: 'Aponte a câmera para o menu do restaurante',
  },
  {
    kind: 'print',
    emoji: '🖼️',
    title: 'Enviar um print',
    description: 'Do app de delivery ou do site do lugar',
  },
  {
    kind: 'texto',
    emoji: '⌨️',
    title: 'Digitar as opções',
    description: 'Nome do restaurante ou os pratos disponíveis',
  },
]

const KIND_META: Record<
  MenuOption['kind'],
  { heading: string; tone: 'brand' | 'paper' | 'sage' }
> = {
  melhor_encaixe: { heading: 'Melhor encaixe com seu plano hoje', tone: 'brand' },
  boa_opcao: { heading: 'Outra boa opção', tone: 'paper' },
  se_quiser_muito: { heading: 'Se você quiser muito essa opção', tone: 'sage' },
}

export default function RestaurantePage() {
  const db = useDb()
  const navigate = useNavigate()
  const logMeal = useAppStore((s) => s.logMeal)

  const [entry, setEntry] = useState<EntryKind | null>(null)
  const [menuText, setMenuText] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<MenuAnalysis | null>(null)
  const [registeredName, setRegisteredName] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const slot = slotForNow()

  const runAnalysis = (kind: 'foto' | 'texto', text?: string) => {
    setLoading(true)
    setAnalysis(null)
    setRegisteredName(null)
    getAIProvider()
      .analyzeMenu({ kind, text }, buildCareContext(db))
      .then((result) => {
        setAnalysis(result)
        setLoading(false)
      })
  }

  const handleMenuPhoto = (file: File) => {
    setPreviewUrl(URL.createObjectURL(file))
    runAnalysis('foto')
  }

  const reset = () => {
    setEntry(null)
    setMenuText('')
    setPreviewUrl(null)
    setAnalysis(null)
    setLoading(false)
    setRegisteredName(null)
  }

  const registerChoice = (option: MenuOption) => {
    logMeal({
      slot,
      items: [option.name],
      tags: guessTags(`${option.name} ${option.description}`),
      method: 'manual',
      status: 'comido_outro',
      note: 'Refeição em restaurante',
      visual: { emojis: ['🍽️'], tone: 2 },
    })
    setRegisteredName(option.name)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="animate-fade-up">
        <h1 className="text-[26px] font-extrabold tracking-tight text-ink-900">
          Estou comendo fora
        </h1>
        <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-ink-500">
          Me mostre o que o lugar oferece e eu aponto o que encaixa melhor com o seu dia. Nada é
          proibido — é só uma questão de prioridade.
        </p>
      </header>

      {/* Entry selection */}
      {!entry && !analysis && !loading && (
        <div className="mt-5 space-y-3 animate-fade-up">
          {ENTRY_OPTIONS.map((opt) => (
            <button
              key={opt.kind}
              onClick={() => setEntry(opt.kind)}
              className="flex w-full items-center gap-3.5 rounded-xl2 border border-sage-200 bg-white p-4 text-left shadow-soft transition-all hover:border-brand-300 hover:shadow-lift"
            >
              <span className="text-2xl" aria-hidden>
                {opt.emoji}
              </span>
              <div>
                <p className="text-[15px] font-bold text-ink-900">{opt.title}</p>
                <p className="text-xs text-ink-500">{opt.description}</p>
              </div>
            </button>
          ))}
          <p className="pt-1 text-xs text-ink-400">
            Modo demonstração: a análise do cardápio é simulada com um menu típico.
          </p>
        </div>
      )}

      {/* Entry input */}
      {entry && !analysis && !loading && (
        <div className="mt-4 space-y-4 animate-fade-up">
          <button
            onClick={reset}
            className="flex items-center gap-1 text-sm font-semibold text-ink-400 transition-colors hover:text-ink-700"
          >
            <ChevronLeft className="size-4" aria-hidden /> Outras formas de enviar
          </button>

          {entry === 'texto' ? (
            <Card className="space-y-3.5 p-4">
              <label htmlFor="menu-text" className="block text-[15px] font-bold text-ink-900">
                Onde você está, ou o que tem no cardápio?
              </label>
              <Input
                id="menu-text"
                value={menuText}
                onChange={(e) => setMenuText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && menuText.trim().length > 1) {
                    runAnalysis('texto', menuText)
                  }
                }}
                placeholder="Ex.: restaurante por quilo · grelhado, massa, omelete…"
              />
              <Button full onClick={() => runAnalysis('texto', menuText)} disabled={menuText.trim().length < 2}>
                Analisar opções
              </Button>
            </Card>
          ) : (
            <PhotoUpload
              id="menu-photo"
              label={entry === 'cardapio' ? 'Fotografar o cardápio' : 'Enviar o print'}
              hint={
                entry === 'cardapio'
                  ? 'Uma foto da página principal já é suficiente.'
                  : 'Print do app de delivery ou do site do restaurante.'
              }
              onSelect={handleMenuPhoto}
              icon={entry === 'cardapio' ? 'camera' : 'image'}
            />
          )}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="mt-5 space-y-3 animate-fade-up">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Cardápio enviado"
              className="max-h-44 w-full rounded-xl2 border border-sage-200 object-cover"
            />
          )}
          <Card className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <AITyping />
              <p className="text-sm font-semibold text-ink-700" role="status">
                Comparando as opções com o seu dia…
              </p>
            </div>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-2/3" />
          </Card>
        </div>
      )}

      {/* Results */}
      {analysis && !loading && (
        <div className="mt-5 space-y-4 animate-fade-up">
          <p className="text-sm leading-relaxed text-ink-500">{analysis.restaurantNote}</p>

          {analysis.options.map((option) => {
            const meta = KIND_META[option.kind]
            const isRegistered = registeredName === option.name
            return (
              <div key={option.name}>
                <h2 className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">
                  {meta.heading}
                </h2>
                <Card tone={meta.tone} className={cn('p-4', isRegistered && 'ring-1 ring-brand-500')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-ink-900">{option.name}</p>
                      <p className="mt-0.5 text-sm text-ink-500">{option.description}</p>
                    </div>
                    {isRegistered && (
                      <Chip tone="brand" className="shrink-0">
                        <Check className="size-3" aria-hidden /> Registrada
                      </Chip>
                    )}
                  </div>
                  <p className="mt-2 flex items-start gap-1.5 text-xs font-medium leading-relaxed text-brand-700">
                    <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    {option.why}
                  </p>
                  {!isRegistered && (
                    <Button
                      size="sm"
                      variant={option.kind === 'melhor_encaixe' ? 'primary' : 'secondary'}
                      className="mt-3"
                      onClick={() => registerChoice(option)}
                      disabled={registeredName !== null}
                    >
                      Registrei essa escolha
                    </Button>
                  )}
                </Card>
              </div>
            )
          })}

          {registeredName ? (
            <Card tone="sage" className="space-y-3 p-4 animate-pop">
              <p className="text-sm leading-relaxed text-ink-700">
                Anotado como seu {slotLabel(slot)} de hoje — aproveite a refeição. Comer fora também
                faz parte do plano. 🤍
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button size="sm" onClick={() => navigate('/app/hoje')}>
                  Voltar para Hoje
                </Button>
                <Button size="sm" variant="ghost" onClick={reset}>
                  Analisar outro cardápio
                </Button>
              </div>
            </Card>
          ) : (
            <button
              onClick={reset}
              className="w-full py-2 text-center text-sm font-semibold text-ink-400 transition-colors hover:text-ink-700"
            >
              Enviar outro cardápio
            </button>
          )}
        </div>
      )}
    </div>
  )
}
