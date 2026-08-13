import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Send, Sparkles } from 'lucide-react'
import type { HairObservation } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { getHairObservations, getPatientState } from '@/state/selectors'
import { diffDays, formatShort } from '@/lib/dates'
import {
  buildCareContext,
  countHairMentions,
  countLowAppetiteDays,
  getAIProvider,
} from '@/services/ai'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { PageHeader, SectionTitle } from '@/components/ui/Display'
import { AITyping, EmptyState } from '@/components/ui/Feedback'
import { Field, Textarea } from '@/components/ui/Form'

/**
 * Cabelo & Bem-estar — observational timeline of hair notes from check-ins,
 * shown next to appetite context from the same period. Never diagnostic:
 * the page exists to organize observations for a professional conversation.
 */

const OBS_LABEL: Record<HairObservation, string> = {
  nenhuma: 'Sem mudança percebida',
  talvez: 'Talvez um pouco',
  aumento: 'Percebeu aumento',
  nao_responder: 'Preferiu não responder',
}

const OBS_DOT: Record<HairObservation, string> = {
  nenhuma: 'bg-sage-300',
  talvez: 'bg-warm-500',
  aumento: 'bg-warm-600',
  nao_responder: 'bg-sage-200',
}

type SummaryPhase = 'idle' | 'loading' | 'ready' | 'sent'

export default function CabeloPage() {
  const db = useDb()
  const sendMessage = useAppStore((s) => s.sendMessage)

  const observations = useMemo(() => getHairObservations(db), [db])
  const state = useMemo(() => getPatientState(db), [db])
  const lowAppetiteDays = useMemo(() => countLowAppetiteDays(db), [db])
  const nutritionist = db.users.find((u) => u.role === 'nutritionist')

  // "Semana N" anchored at the first weekly report (falls back to treatment start)
  const weekAnchor = useMemo(() => {
    const sorted = [...db.reports].sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    return sorted[0]?.weekStart ?? db.profile.treatment.startedAt
  }, [db])
  const weekOf = (date: string) => Math.max(1, Math.floor(diffDays(weekAnchor, date) / 7) + 1)

  const [phase, setPhase] = useState<SummaryPhase>('idle')
  const [summaryText, setSummaryText] = useState('')

  const prepareSummary = async () => {
    setPhase('loading')
    const provider = getAIProvider()
    const result = await provider.generateProfessionalSummary(buildCareContext(db), {
      lowAppetiteDays: countLowAppetiteDays(db),
      hairMentions: countHairMentions(db),
    })
    setSummaryText(result.paragraph)
    setPhase('ready')
  }

  const sendSummary = () => {
    const text = summaryText.trim()
    if (!text) return
    sendMessage('th-nutri', text, { kind: 'resumo', label: 'Resumo — Cabelo & Bem-estar' })
    setPhase('sent')
  }

  const appetiteContext =
    lowAppetiteDays > 0
      ? `No mesmo período, seu apetite esteve mais baixo em ${lowAppetiteDays} ${
          lowAppetiteDays === 1 ? 'dia' : 'dias'
        } dos últimos 7.`
      : 'No mesmo período, seu apetite se manteve estável na maior parte dos dias.'

  const proteinContext =
    state.proteinConsistency === 'boa'
      ? 'A proteína apareceu com consistência nos seus registros.'
      : state.proteinConsistency === 'moderada'
        ? 'A proteína apareceu na maior parte dos dias registrados.'
        : 'A proteína apareceu menos que o combinado nos registros recentes.'

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <PageHeader
        title="Cabelo & Bem-estar"
        subtitle="Um lugar para registrar o que você percebe — e organizar essas observações junto com o resto da sua rotina."
      />

      <Card tone="sage" className="mt-5 p-4">
        <p className="text-sm leading-relaxed text-ink-700">
          Algumas pessoas percebem mudanças no cabelo em fases de mudança de alimentação e de
          rotina. Aqui, o que você observa nos check-ins fica lado a lado com apetite e
          alimentação do mesmo período — para uma conversa mais rica com quem cuida de você.
        </p>
      </Card>

      {observations.length === 0 ? (
        <EmptyState
          className="mt-6"
          emoji="💇‍♀️"
          title="Nenhuma observação por enquanto"
          description="Quando você responder sobre cabelo no check-in do dia, suas observações aparecem aqui — sem pressão, só quando fizer sentido."
          action={
            <Link to="/app/checkin">
              <Button variant="secondary">Fazer check-in de hoje</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Observations timeline */}
          <div className="mt-7 space-y-3">
            <SectionTitle>Suas observações</SectionTitle>
            <Card className="p-5">
              <ol className="relative ml-1.5 space-y-5 border-l-2 border-sage-200 pl-5">
                {observations.map((obs) => (
                  <li key={obs.date} className="relative">
                    <span
                      aria-hidden
                      className={cn(
                        'absolute top-1 -left-[27px] size-3 rounded-full border-2 border-white shadow-soft',
                        OBS_DOT[obs.observation],
                      )}
                    />
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                      Semana {weekOf(obs.date)} · {formatShort(obs.date)}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-ink-900">
                      {OBS_LABEL[obs.observation]}
                    </p>
                    {obs.note && (
                      <p className="mt-1 text-sm italic leading-relaxed text-ink-500">
                        “{obs.note}”
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          {/* Context strip: same-period appetite */}
          <div className="mt-4">
            <Card className="flex items-start gap-3 p-4">
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base"
              >
                🍽️
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  Contexto do mesmo período
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-700">
                  {appetiteContext} {proteinContext}
                </p>
              </div>
            </Card>
          </div>

          {/* Mandatory disclaimer */}
          <Card tone="warm" className="mt-4 p-4">
            <div className="flex items-start gap-3">
              <span aria-hidden className="text-lg leading-6">
                💡
              </span>
              <p className="text-sm leading-relaxed text-ink-700">
                Esses dados não determinam a causa da queda de cabelo. Eles ajudam você e seus
                profissionais a enxergar o que aconteceu no mesmo período.
              </p>
            </div>
          </Card>

          {/* Professional summary flow */}
          <div className="mt-7 space-y-3">
            <SectionTitle>Levar para quem cuida de você</SectionTitle>

            {phase === 'idle' && (
              <Card className="p-4">
                <p className="text-sm leading-relaxed text-ink-700">
                  Quer conversar sobre isso com sua equipe? A gente monta um resumo do período —
                  observações de cabelo, apetite e alimentação — para você revisar e enviar.
                </p>
                <Button className="mt-3" onClick={prepareSummary}>
                  <Sparkles className="size-4" aria-hidden />
                  Preparar resumo para meu profissional
                </Button>
              </Card>
            )}

            {phase === 'loading' && (
              <Card className="p-4" aria-busy>
                <p className="text-sm font-semibold text-ink-700">
                  Preparando um resumo com base nos seus registros…
                </p>
                <AITyping />
              </Card>
            )}

            {phase === 'ready' && (
              <Card className="animate-fade-up p-4">
                <Field
                  label={`Resumo para ${nutritionist?.name ?? 'sua nutricionista'}`}
                  hint="Gerado automaticamente no modo demonstração — edite à vontade antes de enviar."
                  htmlFor="hair-summary"
                >
                  <Textarea
                    id="hair-summary"
                    value={summaryText}
                    onChange={(e) => setSummaryText(e.target.value)}
                    rows={7}
                    className="min-h-40"
                  />
                </Field>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button onClick={sendSummary} disabled={summaryText.trim().length === 0}>
                    <Send className="size-4" aria-hidden />
                    Enviar para {nutritionist?.name ?? 'sua nutricionista'}
                  </Button>
                  <Button variant="ghost" onClick={() => setPhase('idle')}>
                    Descartar
                  </Button>
                </div>
              </Card>
            )}

            {phase === 'sent' && (
              <Card tone="brand" className="animate-pop p-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <Check className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink-900">
                      Resumo enviado para {nutritionist?.name ?? 'sua nutricionista'}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-700">
                      Ele chega como anexo na sua conversa, junto com o histórico do período.
                    </p>
                    <Link
                      to="/app/profissionais"
                      className="mt-2 inline-block text-xs font-bold text-brand-700 hover:underline"
                    >
                      Ver conversa com a equipe
                    </Link>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  )
}
