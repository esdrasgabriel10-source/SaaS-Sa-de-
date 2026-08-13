import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRightLeft, Paperclip, Send } from 'lucide-react'
import type { Message } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { formatDateTime } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Avatar, PageHeader } from '@/components/ui/Display'
import { Input } from '@/components/ui/Form'
import { EmptyState } from '@/components/ui/Feedback'
import { HandoffSheet } from '@/components/pro/HandoffSheet'

const THREADS = [
  {
    id: 'th-nutri',
    title: 'Ana Martins',
    subtitle: 'Paciente',
    hue: 174,
  },
  {
    id: 'th-handoff',
    title: 'Dr. Rafael Almeida',
    subtitle: 'Handoff médico',
    hue: 205,
  },
] as const

type ThreadId = (typeof THREADS)[number]['id']

/**
 * Two-pane messaging for the nutritionist: patient thread + structured
 * handoff channel with the physician. Collapses to a stacked layout on mobile.
 */
export default function ProMensagensPage() {
  const db = useDb()
  const sendMessage = useAppStore((s) => s.sendMessage)
  const markThreadRead = useAppStore((s) => s.markThreadRead)

  const [selectedId, setSelectedId] = useState<ThreadId>('th-nutri')
  const [draft, setDraft] = useState('')
  const [handoffOpen, setHandoffOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const byThread = useMemo(() => {
    const map: Record<ThreadId, Message[]> = { 'th-nutri': [], 'th-handoff': [] }
    for (const m of db.messages) {
      if (m.threadId === 'th-nutri' || m.threadId === 'th-handoff') {
        map[m.threadId as ThreadId].push(m)
      }
    }
    for (const key of Object.keys(map) as ThreadId[]) {
      map[key].sort((a, b) => a.sentAt.localeCompare(b.sentAt))
    }
    return map
  }, [db.messages])

  const unreadCount = (threadId: ThreadId) =>
    byThread[threadId].filter((m) => !m.read && m.senderRole !== 'nutritionist').length

  const selectedThread = THREADS.find((t) => t.id === selectedId)!
  const messages = byThread[selectedId]

  // Mark thread read when opened (or when unread messages appear while open).
  const hasUnreadInSelected = unreadCount(selectedId) > 0
  useEffect(() => {
    if (hasUnreadInSelected) markThreadRead(selectedId)
  }, [hasUnreadInSelected, selectedId, markThreadRead])

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [selectedId, messages.length])

  const submit = () => {
    const body = draft.trim()
    if (!body) return
    sendMessage(selectedId, body)
    setDraft('')
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Mensagens"
        subtitle="Converse com pacientes e estruture handoffs para a equipe médica."
        className="animate-fade-up"
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-[300px_1fr] *:min-w-0">
        {/* Thread list */}
        <nav aria-label="Conversas" className="space-y-2">
          {THREADS.map((thread) => {
            const last = byThread[thread.id][byThread[thread.id].length - 1]
            const unread = unreadCount(thread.id)
            const active = thread.id === selectedId
            return (
              <button
                key={thread.id}
                onClick={() => setSelectedId(thread.id)}
                aria-pressed={active}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl2 border p-3.5 text-left shadow-soft transition-all',
                  active
                    ? 'border-brand-300 bg-brand-50/60'
                    : 'border-sage-200/70 bg-white hover:border-brand-200',
                )}
              >
                <Avatar name={thread.title} hue={thread.hue} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-ink-900">{thread.title}</span>
                    {unread > 0 && (
                      <span
                        className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-warm-500 text-[10px] font-bold text-white"
                        aria-label={`${unread} não lida${unread > 1 ? 's' : ''}`}
                      >
                        {unread}
                      </span>
                    )}
                  </span>
                  <span className="block text-[11px] font-semibold text-ink-400">
                    {thread.subtitle}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-ink-500">
                    {last ? last.body : 'Nenhuma mensagem ainda'}
                  </span>
                </span>
              </button>
            )
          })}
        </nav>

        {/* Conversation pane */}
        <Card className="flex min-h-[60dvh] flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-sage-100 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Avatar name={selectedThread.title} hue={selectedThread.hue} size="sm" />
              <div>
                <p className="text-sm font-bold text-ink-900">{selectedThread.title}</p>
                <p className="text-[11px] text-ink-400">{selectedThread.subtitle}</p>
              </div>
            </div>
            {selectedId === 'th-handoff' && (
              <Button size="sm" variant="secondary" onClick={() => setHandoffOpen(true)}>
                <ArrowRightLeft className="size-4" aria-hidden /> Novo handoff estruturado
              </Button>
            )}
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-mist/40 p-4">
            {messages.length === 0 && (
              <EmptyState
                emoji={selectedId === 'th-handoff' ? '🤝' : '💬'}
                title="Nenhuma mensagem ainda"
                description={
                  selectedId === 'th-handoff'
                    ? 'Use o handoff estruturado para encaminhar um caso ao Dr. Rafael com todo o contexto.'
                    : 'Quando a paciente escrever, a conversa aparece aqui.'
                }
                className="bg-transparent"
              />
            )}
            {messages.map((message) => {
              const own = message.senderRole === 'nutritionist'
              return (
                <div key={message.id} className={cn('flex', own ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[85%] rounded-xl2 px-4 py-3 shadow-soft sm:max-w-[75%]',
                      own
                        ? 'rounded-br-md bg-brand-600 text-white'
                        : 'rounded-bl-md border border-sage-200/70 bg-white text-ink-700',
                    )}
                  >
                    {!own && (
                      <p className="mb-0.5 text-[11px] font-bold text-ink-400">
                        {message.senderName}
                      </p>
                    )}
                    <p className="whitespace-pre-line text-sm leading-relaxed">{message.body}</p>
                    {message.attachment && (
                      <span
                        className={cn(
                          'mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                          own ? 'bg-white/15 text-white' : 'bg-brand-50 text-brand-800',
                        )}
                      >
                        <Paperclip className="size-3" aria-hidden />
                        {message.attachment.label}
                      </span>
                    )}
                    <p className={cn('mt-1.5 text-[10px]', own ? 'text-white/70' : 'text-ink-400')}>
                      {formatDateTime(message.sentAt)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
            className="flex items-center gap-2 border-t border-sage-100 bg-white p-3"
          >
            <label htmlFor="msg-composer" className="sr-only">
              Escrever mensagem para {selectedThread.title}
            </label>
            <Input
              id="msg-composer"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Mensagem para ${selectedThread.title}…`}
              autoComplete="off"
            />
            <Button type="submit" disabled={!draft.trim()} aria-label="Enviar mensagem">
              <Send className="size-4" aria-hidden />
              <span className="hidden sm:inline">Enviar</span>
            </Button>
          </form>
        </Card>
      </div>

      <HandoffSheet open={handoffOpen} onClose={() => setHandoffOpen(false)} />
    </div>
  )
}
