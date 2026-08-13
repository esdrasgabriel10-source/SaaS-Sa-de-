import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ClipboardList, Plus, RefreshCw, Send, Stethoscope } from 'lucide-react'
import { useAppStore, useDb } from '@/state/store'
import { getAIProvider, buildCareContext, countHairMentions } from '@/services/ai'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Form'
import { Skeleton } from '@/components/ui/Feedback'

/**
 * Preparar para meu médico — turns the patient's recent records into an
 * editable consultation summary. The patient owns the text; the physician
 * owns the decisions.
 */

export default function PrepararConsultaPage() {
  const db = useDb()
  const navigate = useNavigate()
  const sendMessage = useAppStore((s) => s.sendMessage)

  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [question, setQuestion] = useState('')
  const [sent, setSent] = useState(false)

  const physician = db.users.find((u) => u.role === 'physician')
  const requestedRef = useRef(false)

  const generate = async () => {
    setLoading(true)
    const currentDb = useAppStore.getState().db
    const prep = await getAIProvider().generateDoctorPrep(buildCareContext(currentDb), {
      sinceLabel: 'minha última consulta',
      hairMentions: countHairMentions(currentDb),
    })
    setText(prep)
    setLoading(false)
  }

  useEffect(() => {
    if (requestedRef.current) return
    requestedRef.current = true
    void generate()
  }, [])

  const addQuestion = () => {
    const q = question.trim()
    if (q.length === 0) return
    setText((prev) => `${prev.trimEnd()}\n• ${q.endsWith('?') ? q : `${q}?`}`)
    setQuestion('')
  }

  const send = () => {
    const body = text.trim()
    if (body.length === 0) return
    sendMessage('th-medico', body, { kind: 'resumo', label: 'Resumo para consulta' })
    setSent(true)
    window.scrollTo(0, 0)
  }

  if (sent) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
        <div className="animate-pop space-y-4 pt-8 text-center">
          <span
            className="mx-auto flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-700"
            aria-hidden
          >
            <Check className="size-8" />
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">
            Resumo enviado para {physician?.name ?? 'seu médico'}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-500">
            Ele chega na conversa de vocês, junto do seu histórico recente. Chegar preparada
            transforma a consulta.
          </p>
        </div>
        <div className="mt-8 flex flex-col items-center gap-2">
          <Button size="lg" onClick={() => navigate('/app/profissionais')}>
            Ver meu time de cuidado
          </Button>
          <Button variant="ghost" onClick={() => navigate('/app/hoje')}>
            Voltar para Hoje
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="animate-fade-up">
        <div className="flex items-center gap-3">
          <span
            className="flex size-11 items-center justify-center rounded-xl2 bg-brand-50 text-brand-700"
            aria-hidden
          >
            <Stethoscope className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">
              Preparar para meu médico
            </h1>
            <p className="text-sm text-ink-500">
              “Desde minha última consulta…” — seus registros viram um resumo claro.
            </p>
          </div>
        </div>
      </header>

      <Card className="mt-6 animate-fade-up p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
            <ClipboardList className="size-4 text-brand-700" aria-hidden />
            Seu resumo
          </p>
          {!loading && (
            <Button size="sm" variant="ghost" onClick={() => void generate()}>
              <RefreshCw className="size-3.5" aria-hidden /> Gerar novamente
            </Button>
          )}
        </div>

        {loading ? (
          <div className="mt-4 space-y-2.5" aria-busy="true" aria-label="Montando seu resumo">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
            <p className="pt-1 text-xs text-ink-400">
              Organizando o que você registrou desde a última consulta…
            </p>
          </div>
        ) : (
          <>
            <label htmlFor="prep-text" className="sr-only">
              Resumo para a consulta (editável)
            </label>
            <Textarea
              id="prep-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-3 min-h-56 font-medium leading-relaxed"
            />
            <p className="mt-2 text-xs text-ink-400">
              O texto é seu: edite à vontade antes de enviar. Montado a partir dos seus check-ins e
              registros (simulado neste protótipo).
            </p>
          </>
        )}
      </Card>

      {!loading && (
        <>
          <Card tone="sage" className="mt-3 animate-fade-up p-4">
            <label htmlFor="prep-question" className="text-sm font-bold text-ink-900">
              Quer perguntar algo na consulta?
            </label>
            <div className="mt-2 flex gap-2">
              <Input
                id="prep-question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addQuestion()
                }}
                placeholder="Ex.: posso voltar a treinar normalmente?"
                className="bg-white"
              />
              <Button
                variant="secondary"
                onClick={addQuestion}
                disabled={question.trim().length === 0}
                aria-label="Adicionar pergunta ao resumo"
              >
                <Plus className="size-4" aria-hidden />
              </Button>
            </div>
          </Card>

          <div className="mt-5 animate-fade-up">
            <Button size="lg" full onClick={send} disabled={text.trim().length === 0}>
              <Send className="size-4" aria-hidden />
              Enviar para {physician?.name ?? 'meu médico'}
            </Button>
            <p className="mt-3 text-center text-xs leading-relaxed text-ink-400">
              O resumo organiza informações que você registrou — decisões de tratamento são sempre
              do seu médico.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
