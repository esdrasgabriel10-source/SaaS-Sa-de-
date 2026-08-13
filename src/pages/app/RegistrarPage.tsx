import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, ChevronLeft, Sparkles } from 'lucide-react'
import type { MealCompletionLevel, MealSlot, PlannedMeal, QuickMeal } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { getActivePlan, getLoggedSlotsToday } from '@/state/selectors'
import { getAIProvider, type DetectedFood, type MealPhotoAnalysis } from '@/services/ai'
import { slotLabel } from '@/domain/engine/patientState'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { SectionTitle } from '@/components/ui/Display'
import { AITyping, Skeleton } from '@/components/ui/Feedback'
import { PhotoUpload } from '@/components/log/PhotoUpload'
import { FoodItemsEditor } from '@/components/log/FoodItemsEditor'
import { CompletionChips, SlotChips } from '@/components/log/Pickers'
import { VoiceTextInput } from '@/components/log/VoiceTextInput'
import { emojisFor, isMealSlot, slotForNow, unionTags } from '@/components/log/helpers'

/**
 * Registrar — the zero-friction logging hub. Photo, text/voice, one-tap
 * quick meals and "ate what was planned" all end in the same logMeal call.
 */

type Method = 'foto' | 'texto'
type PhotoStep = 'upload' | 'analyzing' | 'review' | 'confirmed'
type TextStep = 'input' | 'parsing' | 'review' | 'saved'
type AfterState = 'idle' | 'analyzing' | 'done'

export default function RegistrarPage() {
  const db = useDb()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const logMeal = useAppStore((s) => s.logMeal)
  const updateMealLog = useAppStore((s) => s.updateMealLog)
  const addMemory = useAppStore((s) => s.addMemory)

  const initialMethod = searchParams.get('m')
  const initialSlot = searchParams.get('slot')
  const [method, setMethod] = useState<Method | null>(
    initialMethod === 'foto' || initialMethod === 'texto' ? initialMethod : null,
  )
  const [slot, setSlot] = useState<MealSlot>(isMealSlot(initialSlot) ? initialSlot : slotForNow())

  // ---- photo flow ---------------------------------------------------------
  const [photoStep, setPhotoStep] = useState<PhotoStep>('upload')
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<MealPhotoAnalysis | null>(null)
  const [items, setItems] = useState<DetectedFood[]>([])
  const [completion, setCompletion] = useState<MealCompletionLevel>('quase_tudo')
  const [savedLogId, setSavedLogId] = useState<string | null>(null)
  const [afterState, setAfterState] = useState<AfterState>('idle')
  const [afterUrl, setAfterUrl] = useState<string | null>(null)
  const [afterMessage, setAfterMessage] = useState<string | null>(null)

  // ---- text/voice flow ----------------------------------------------------
  const [textStep, setTextStep] = useState<TextStep>('input')
  const [text, setText] = useState('')
  const [voiceUsed, setVoiceUsed] = useState(false)
  const [textItems, setTextItems] = useState<DetectedFood[]>([])
  const [parseFailed, setParseFailed] = useState(false)

  // ---- one-tap sections ---------------------------------------------------
  const [quickLoggedIds, setQuickLoggedIds] = useState<string[]>([])
  const [plannedDone, setPlannedDone] = useState<string | null>(null)

  const plan = getActivePlan(db)
  const loggedSlots = getLoggedSlotsToday(db)
  const pendingPlanned = plan.meals.filter((m) => !loggedSlots.includes(m.slot))

  // revoke object URLs when they are replaced or on unmount
  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl)
    }
  }, [photoUrl])
  useEffect(() => {
    return () => {
      if (afterUrl) URL.revokeObjectURL(afterUrl)
    }
  }, [afterUrl])

  const resetPhotoFlow = () => {
    setPhotoStep('upload')
    setPhotoUrl(null)
    setAnalysis(null)
    setItems([])
    setCompletion('quase_tudo')
    setSavedLogId(null)
    setAfterState('idle')
    setAfterUrl(null)
    setAfterMessage(null)
  }

  const resetTextFlow = () => {
    setTextStep('input')
    setText('')
    setVoiceUsed(false)
    setTextItems([])
    setParseFailed(false)
  }

  const chooseMethod = (m: Method) => {
    if (method === m) {
      setMethod(null)
    } else {
      resetPhotoFlow()
      resetTextFlow()
      setMethod(m)
    }
  }

  const backToHub = () => {
    resetPhotoFlow()
    resetTextFlow()
    setMethod(null)
  }

  // ---- photo handlers -----------------------------------------------------
  const handlePhotoSelected = (file: File) => {
    setPhotoUrl(URL.createObjectURL(file))
    setPhotoStep('analyzing')
    getAIProvider()
      .analyzeMealPhoto(slot, file.name)
      .then((result) => {
        setAnalysis(result)
        setItems(result.detected)
        setPhotoStep('review')
      })
  }

  const confirmPhotoLog = () => {
    if (!analysis || items.length === 0) return
    logMeal({
      slot,
      items: items.map((i) => i.name),
      tags: unionTags(items),
      method: 'foto',
      status: 'comido',
      completion,
      visual: { emojis: emojisFor(items.map((i) => i.name)), tone: 1 },
      aiDetected: analysis.detected.map((d) => d.name),
      aiConfirmed: true,
    })
    const logs = useAppStore.getState().db.mealLogs
    setSavedLogId(logs[logs.length - 1]?.id ?? null)

    const detectedNames = analysis.detected.map((d) => d.name)
    const removed = detectedNames.filter((n) => !items.some((i) => i.name === n))
    const added = items.map((i) => i.name).filter((n) => !detectedNames.includes(n))
    if (removed.length > 0 || added.length > 0) {
      const memoryText =
        removed.length > 0 && added.length > 0
          ? `Você corrigiu um registro: ${added.join(', ')} em vez de ${removed.join(', ')}.`
          : removed.length > 0
            ? `Você corrigiu um registro: não havia ${removed.join(', ')} na refeição.`
            : `Você corrigiu um registro: a análise não tinha visto ${added.join(', ')}.`
      addMemory(memoryText, 'correcao')
    }
    setPhotoStep('confirmed')
  }

  const pickCompletion = (value: MealCompletionLevel) => {
    setCompletion(value)
    if (savedLogId) updateMealLog(savedLogId, { completion: value })
  }

  const handleAfterPhoto = (file: File) => {
    setAfterUrl(URL.createObjectURL(file))
    setAfterState('analyzing')
    getAIProvider()
      .analyzeAfterPhoto(slot)
      .then((result) => {
        setAfterMessage(result.message)
        setCompletion(result.completion)
        if (savedLogId) updateMealLog(savedLogId, { completion: result.completion })
        setAfterState('done')
      })
  }

  // ---- text handlers ------------------------------------------------------
  const parseText = () => {
    setTextStep('parsing')
    setParseFailed(false)
    getAIProvider()
      .parseTextMeal(text)
      .then(({ items: parsed, unrecognized }) => {
        setTextItems(parsed)
        setParseFailed(parsed.length === 0 && unrecognized.length > 0)
        setTextStep('review')
      })
  }

  const saveTextLog = () => {
    if (textItems.length === 0) return
    logMeal({
      slot,
      items: textItems.map((i) => i.name),
      tags: unionTags(textItems),
      method: voiceUsed ? 'voz' : 'texto',
      status: 'comido',
      completion: 'quase_tudo',
      visual: { emojis: emojisFor(textItems.map((i) => i.name)), tone: 0 },
    })
    setTextStep('saved')
  }

  // ---- one-tap handlers ---------------------------------------------------
  const logQuickMeal = (qm: QuickMeal) => {
    if (quickLoggedIds.includes(qm.id)) return
    logMeal({
      slot: qm.slot,
      items: qm.items,
      tags: qm.tags,
      method: 'rapida',
      status: 'comido',
      completion: 'quase_tudo',
      visual: { emojis: [qm.emoji], tone: 2 },
    })
    setQuickLoggedIds((prev) => [...prev, qm.id])
  }

  const logPlannedMeal = (meal: PlannedMeal) => {
    logMeal({
      slot: meal.slot,
      items: meal.foods,
      tags: meal.tags,
      method: 'plano',
      status: 'comido',
      completion: 'quase_tudo',
      visual: { emojis: [meal.emoji], tone: 0 },
    })
    setPlannedDone(meal.title)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="animate-fade-up">
        <h1 className="text-[26px] font-extrabold tracking-tight text-ink-900">Registrar refeição</h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-500">
          Do jeito que for mais fácil agora — uma foto, algumas palavras ou um toque. Sem formulário
          longo.
        </p>
      </header>

      {/* Method cards */}
      <div className="mt-5 grid grid-cols-2 gap-3 animate-fade-up">
        <MethodCard
          active={method === 'foto'}
          emoji="📸"
          title="Foto"
          description="Aponte para o prato e eu entendo"
          onClick={() => chooseMethod('foto')}
        />
        <MethodCard
          active={method === 'texto'}
          emoji="💬"
          title="Texto ou voz"
          description="Descreva com suas palavras"
          onClick={() => chooseMethod('texto')}
        />
      </div>

      {method !== null && (
        <button
          onClick={backToHub}
          className="mt-4 flex items-center gap-1 text-sm font-semibold text-ink-400 transition-colors hover:text-ink-700"
        >
          <ChevronLeft className="size-4" aria-hidden /> Voltar para as opções
        </button>
      )}

      {/* FOTO flow */}
      {method === 'foto' && (
        <section className="mt-3 space-y-4 animate-fade-up" aria-label="Registrar com foto">
          {photoStep === 'upload' && (
            <>
              <PhotoUpload
                id="meal-photo"
                label="Enviar foto da refeição"
                hint="Tire uma foto agora ou escolha da galeria. No computador, você pode arrastar a imagem para cá."
                onSelect={handlePhotoSelected}
                icon="camera"
              />
              <div>
                <p className="mb-2 text-sm font-semibold text-ink-700">Qual refeição é essa?</p>
                <SlotChips value={slot} onChange={setSlot} />
              </div>
            </>
          )}

          {photoStep === 'analyzing' && (
            <Card className="overflow-hidden">
              {photoUrl && (
                <img
                  src={photoUrl}
                  alt="Foto da refeição enviada"
                  className="max-h-56 w-full object-cover"
                />
              )}
              <div className="space-y-3 p-4">
                <div className="flex items-center gap-2">
                  <AITyping />
                  <p className="text-sm font-semibold text-ink-700" role="status">
                    Analisando sua foto…
                  </p>
                </div>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </Card>
          )}

          {photoStep === 'review' && analysis && (
            <>
              {photoUrl && (
                <img
                  src={photoUrl}
                  alt="Foto da refeição enviada"
                  className="max-h-44 w-full rounded-xl2 border border-sage-200 object-cover"
                />
              )}
              <Card className="space-y-4 p-4">
                <div>
                  <h2 className="text-base font-extrabold text-ink-900">Parece que há:</h2>
                  <p className="mt-1 text-xs text-ink-400">{analysis.confidenceNote}</p>
                </div>
                <FoodItemsEditor items={items} onChange={setItems} />
                <div>
                  <p className="mb-2 text-sm font-semibold text-ink-700">Qual refeição é essa?</p>
                  <SlotChips value={slot} onChange={setSlot} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-ink-700">Quanto você comeu?</p>
                  <CompletionChips value={completion} onChange={setCompletion} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sage-100 pt-3.5">
                  <p className="text-sm font-bold text-ink-900">Está certo?</p>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={resetPhotoFlow}>
                      Tentar outra foto
                    </Button>
                    <Button size="sm" onClick={confirmPhotoLog} disabled={items.length === 0}>
                      <Check className="size-4" aria-hidden /> Confirmar
                    </Button>
                  </div>
                </div>
                {items.length === 0 && (
                  <p className="text-xs text-warm-600">
                    Adicione pelo menos um alimento para confirmar o registro.
                  </p>
                )}
              </Card>
              <p className="text-xs text-ink-400">
                Modo demonstração: a análise da foto é simulada — nenhuma imagem sai do seu
                aparelho.
              </p>
            </>
          )}

          {photoStep === 'confirmed' && analysis && (
            <>
              <Card tone="brand" className="p-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-white">
                    <Check className="size-5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[15px] font-bold text-ink-900">
                      {slotLabel(slot).charAt(0).toUpperCase() + slotLabel(slot).slice(1)} registrado!
                    </p>
                    <p className="text-xs text-ink-700">
                      {items.map((i) => i.name).join(', ')}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-400">
                  Cobertura da refeição
                </h2>
                <dl className="mt-2.5 space-y-2">
                  {analysis.coverage.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-3">
                      <dt className="text-sm text-ink-700">{row.label}</dt>
                      <dd className="text-sm font-bold text-ink-900">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                {analysis.improvement && (
                  <div className="mt-3.5 rounded-xl bg-sage-50 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
                      <Sparkles className="size-3.5" aria-hidden /> Uma melhoria possível
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-700">
                      {analysis.improvement}
                    </p>
                  </div>
                )}
              </Card>

              <Card className="space-y-3.5 p-4">
                <div>
                  <h2 className="text-[15px] font-bold text-ink-900">
                    Quanto você conseguiu comer?
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Opcional — ajuda seu plano a se ajustar. Nada de números exatos.
                  </p>
                </div>
                <CompletionChips value={completion} onChange={pickCompletion} />
                {afterState === 'idle' && (
                  <PhotoUpload
                    id="after-photo"
                    label="Ou envie uma foto de como ficou o prato"
                    hint="Comparo com a primeira foto e estimo o quanto foi consumido."
                    onSelect={handleAfterPhoto}
                    icon="image"
                    compact
                  />
                )}
                {afterState === 'analyzing' && (
                  <div className="flex items-center gap-2 rounded-xl bg-sage-50 px-3.5 py-3">
                    <AITyping />
                    <p className="text-sm text-ink-700" role="status">
                      Comparando as fotos…
                    </p>
                  </div>
                )}
                {afterState === 'done' && afterMessage && (
                  <p className="rounded-xl bg-brand-50 px-3.5 py-3 text-sm leading-relaxed text-brand-800">
                    {afterMessage}
                  </p>
                )}
              </Card>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button full onClick={() => navigate('/app/hoje')}>
                  Voltar para Hoje
                </Button>
                <Button full variant="secondary" onClick={resetPhotoFlow}>
                  Registrar outra refeição
                </Button>
              </div>
            </>
          )}
        </section>
      )}

      {/* TEXTO/VOZ flow */}
      {method === 'texto' && (
        <section className="mt-3 space-y-4 animate-fade-up" aria-label="Registrar com texto ou voz">
          {textStep === 'input' && (
            <Card className="space-y-4 p-4">
              <div>
                <label htmlFor="meal-text" className="text-[15px] font-bold text-ink-900">
                  Conte o que você comeu
                </label>
                <p className="mt-0.5 text-xs text-ink-500">
                  Pode ser do seu jeito — eu organizo os itens para você confirmar.
                </p>
              </div>
              <VoiceTextInput
                id="meal-text"
                value={text}
                onChange={setText}
                onVoiceUsed={() => setVoiceUsed(true)}
                placeholder="Comi arroz, feijão, frango e um pouco de salada"
              />
              <Button full onClick={parseText} disabled={text.trim().length < 3}>
                Entender o que comi
              </Button>
            </Card>
          )}

          {textStep === 'parsing' && (
            <Card className="space-y-3 p-4">
              <div className="flex items-center gap-2">
                <AITyping />
                <p className="text-sm font-semibold text-ink-700" role="status">
                  Organizando os alimentos…
                </p>
              </div>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
            </Card>
          )}

          {textStep === 'review' && (
            <Card className="space-y-4 p-4">
              <div>
                <h2 className="text-base font-extrabold text-ink-900">
                  {parseFailed ? 'Não reconheci os alimentos' : 'Encontrei isto:'}
                </h2>
                <p className="mt-1 text-xs text-ink-400">
                  {parseFailed
                    ? 'Sem problema — adicione abaixo, item por item, que eu cuido do resto.'
                    : 'Remova o que não estava e adicione o que faltou.'}
                </p>
              </div>
              <FoodItemsEditor items={textItems} onChange={setTextItems} />
              <div>
                <p className="mb-2 text-sm font-semibold text-ink-700">Qual refeição foi essa?</p>
                <SlotChips value={slot} onChange={setSlot} />
              </div>
              <div className="flex gap-2 border-t border-sage-100 pt-3.5">
                <Button variant="ghost" size="sm" onClick={() => setTextStep('input')}>
                  Editar texto
                </Button>
                <Button size="sm" className="ml-auto" onClick={saveTextLog} disabled={textItems.length === 0}>
                  <Check className="size-4" aria-hidden /> Registrar
                </Button>
              </div>
            </Card>
          )}

          {textStep === 'saved' && (
            <Card tone="brand" className="space-y-4 p-5 text-center animate-pop">
              <span className="text-4xl" aria-hidden>
                ✨
              </span>
              <div>
                <p className="text-lg font-bold text-ink-900">Registrado!</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-ink-700">
                  {textItems.map((i) => i.name).join(', ')} no seu {slotLabel(slot)}. Seu dia
                  agradece.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button onClick={() => navigate('/app/hoje')}>Voltar para Hoje</Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    resetTextFlow()
                  }}
                >
                  Registrar outra
                </Button>
              </div>
            </Card>
          )}
        </section>
      )}

      {/* Hub sections — hidden while a flow is active to keep focus */}
      {method === null && (
        <>
          <div className="mt-7 space-y-3 animate-fade-up">
            <SectionTitle>Suas rápidas</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              {db.quickMeals.map((qm) => {
                const done = quickLoggedIds.includes(qm.id)
                return (
                  <button
                    key={qm.id}
                    onClick={() => logQuickMeal(qm)}
                    disabled={done}
                    className={cn(
                      'rounded-xl2 border p-4 text-left shadow-soft transition-all',
                      done
                        ? 'border-brand-200 bg-brand-50'
                        : 'border-sage-200 bg-white hover:border-brand-300 hover:shadow-lift',
                    )}
                  >
                    <span className="text-2xl" aria-hidden>
                      {qm.emoji}
                    </span>
                    <p className="mt-1.5 text-sm font-bold text-ink-900">{qm.label}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-ink-500">
                      {qm.items.join(', ')}
                    </p>
                    {done ? (
                      <Chip tone="brand" className="mt-2">
                        <Check className="size-3" aria-hidden /> Registrado
                      </Chip>
                    ) : (
                      <p className="mt-2 text-xs font-bold text-brand-700">
                        Um toque registra · {slotLabel(qm.slot)}
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-7 space-y-3 animate-fade-up">
            <SectionTitle>Do plano de hoje</SectionTitle>
            {plannedDone && (
              <p className="rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800">
                “{plannedDone}” registrado como estava no plano. 🙌
              </p>
            )}
            {pendingPlanned.length > 0 ? (
              pendingPlanned.map((meal) => (
                <Card key={meal.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl2 bg-gradient-to-br from-brand-50 to-sage-100 text-xl"
                      aria-hidden
                    >
                      {meal.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                        {slotLabel(meal.slot)} · {meal.time}
                      </p>
                      <p className="truncate text-sm font-bold text-ink-900">{meal.title}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="soft" className="shrink-0" onClick={() => logPlannedMeal(meal)}>
                    Comi o do plano
                  </Button>
                </Card>
              ))
            ) : (
              <Card tone="sage" className="p-4">
                <p className="text-sm text-ink-700">
                  Todas as refeições do plano de hoje já têm registro. 🙌
                </p>
              </Card>
            )}
          </div>

          <div className="mt-7 space-y-3 animate-fade-up">
            <SectionTitle>Outras situações</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                to="/app/restaurante"
                className="flex items-center justify-between gap-3 rounded-xl2 border border-sage-200 bg-white p-4 shadow-soft transition-all hover:border-brand-300 hover:shadow-lift"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl" aria-hidden>
                    🍽️
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink-900">Estou comendo fora</p>
                    <p className="text-xs text-ink-500">Analiso o cardápio com você</p>
                  </div>
                </div>
                <ArrowRight className="size-4 shrink-0 text-ink-300" aria-hidden />
              </Link>
              <Link
                to="/app/despensa"
                className="flex items-center justify-between gap-3 rounded-xl2 border border-sage-200 bg-white p-4 shadow-soft transition-all hover:border-brand-300 hover:shadow-lift"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl" aria-hidden>
                    🧺
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink-900">Cozinhar com o que tenho</p>
                    <p className="text-xs text-ink-500">Ideias com o que há em casa</p>
                  </div>
                </div>
                <ArrowRight className="size-4 shrink-0 text-ink-300" aria-hidden />
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function MethodCard({
  active,
  emoji,
  title,
  description,
  onClick,
}: {
  active: boolean
  emoji: string
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-xl2 border p-4 text-left shadow-soft transition-all',
        active
          ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
          : 'border-sage-200 bg-white hover:border-brand-300 hover:shadow-lift',
      )}
    >
      <span className="text-2xl" aria-hidden>
        {emoji}
      </span>
      <p className={cn('mt-1.5 text-[15px] font-bold', active ? 'text-brand-800' : 'text-ink-900')}>
        {title}
      </p>
      <p className="mt-0.5 text-xs text-ink-500">{description}</p>
    </button>
  )
}
