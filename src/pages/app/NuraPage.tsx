import { Fragment, useEffect, useRef, useState } from 'react'
import { BookOpen, Send, Sparkles } from 'lucide-react'
import { useAppStore, useDb } from '@/state/store'
import { getAIProvider, buildCareContext } from '@/services/ai'
import { formatDateTime } from '@/lib/dates'
import { brand } from '@/config/brand'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { AITyping } from '@/components/ui/Feedback'
import { ChatBubble } from '@/components/care/ChatBubble'
import { MemoryManager } from '@/components/care/MemoryManager'

/**
 * Nura — the AI care assistant. Execution help for the day-to-day; clinical
 * decisions always stay with the care team (see safetyRouter).
 */

const SUGGESTED_PROMPTS = [
  'Não estou com fome hoje',
  'O que ainda faltou na minha alimentação hoje?',
  'Me ajuda com a lista do mercado?',
  'Por que meu plano mudou?',
]

export default function NuraPage() {
  const db = useDb()
  const appendChat = useAppStore((s) => s.appendChat)
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [memoryOpen, setMemoryOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [db.chat.length, pending])

  const send = async (raw: string) => {
    const text = raw.trim()
    if (text.length === 0 || pending) return
    setInput('')
    appendChat({ role: 'user', body: text })
    setPending(true)
    try {
      const answer = await getAIProvider().answerCareQuestion(
        text,
        buildCareContext(useAppStore.getState().db),
      )
      appendChat({
        role: 'assistant',
        body: answer.body,
        category: answer.category,
        action: answer.action,
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 animate-fade-up">
        <div className="flex items-center gap-3">
          <span
            className="flex size-11 items-center justify-center rounded-xl2 bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft"
            aria-hidden
          >
            <Sparkles className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-ink-900">
              {brand.assistantShortName}
            </h1>
            <p className="text-xs text-ink-500">
              Ajuda com a execução do seu dia. Decisões clínicas ficam com a sua equipe.
            </p>
          </div>
        </div>
        <Button size="sm" variant="soft" onClick={() => setMemoryOpen(true)} className="shrink-0">
          <BookOpen className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">O que a {brand.assistantShortName} sabe</span>
          <span className="sm:hidden">Memória</span>
        </Button>
      </header>

      {/* Conversation */}
      <div className="mt-6 space-y-3.5" aria-live="polite">
        {db.chat.map((message, i) => {
          const prev = db.chat[i - 1]
          const newDay = !prev || prev.at.slice(0, 10) !== message.at.slice(0, 10)
          return (
            <Fragment key={message.id}>
              {newDay && (
                <div className="flex items-center gap-3 py-1.5" aria-hidden>
                  <span className="h-px flex-1 bg-sage-200" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-300">
                    {formatDateTime(message.at)}
                  </span>
                  <span className="h-px flex-1 bg-sage-200" />
                </div>
              )}
              <div className="animate-fade-up">
                <ChatBubble message={message} />
              </div>
            </Fragment>
          )
        })}

        {pending && (
          <div className="flex items-start gap-2.5">
            <span
              className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
              aria-hidden
            >
              <Sparkles className="size-4" />
            </span>
            <div className="rounded-2xl rounded-tl-md border border-sage-200/70 bg-white px-3 py-1 shadow-soft">
              <AITyping />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer + suggested prompts */}
      <div className="sticky bottom-24 mt-6 lg:bottom-6">
        {!pending && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => send(prompt)}
                className="rounded-full border border-sage-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-ink-700 shadow-soft transition-colors hover:border-brand-300 hover:bg-brand-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void send(input)
          }}
          className="flex items-center gap-2 rounded-xl2 border border-sage-200 bg-white p-2 shadow-lift"
        >
          <label htmlFor="nura-input" className="sr-only">
            Pergunte à {brand.assistantShortName}
          </label>
          <input
            id="nura-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Pergunte à ${brand.assistantShortName}…`}
            className="w-full min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-ink-900 placeholder:text-ink-300 focus:outline-none"
            autoComplete="off"
          />
          <Button
            type="submit"
            disabled={pending || input.trim().length === 0}
            aria-label="Enviar mensagem"
            className="shrink-0"
          >
            <Send className="size-4" aria-hidden />
          </Button>
        </form>
        <p className="mt-2 text-center text-[11px] text-ink-400">
          Respostas simuladas neste protótipo. A {brand.assistantShortName} nunca orienta sobre
          medicação — isso é papel do seu médico.
        </p>
      </div>

      {/* Memory transparency sub-view */}
      <Sheet
        open={memoryOpen}
        onClose={() => setMemoryOpen(false)}
        title={`O que a ${brand.assistantShortName} sabe sobre mim`}
        size="lg"
      >
        <MemoryManager />
      </Sheet>
    </div>
  )
}
