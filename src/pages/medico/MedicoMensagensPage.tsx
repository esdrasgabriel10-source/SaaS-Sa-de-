import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Send } from 'lucide-react'
import type { Message, User } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Form'
import { EmptyState } from '@/components/ui/Feedback'
import { Avatar, PageHeader } from '@/components/ui/Display'
import { MessageBubble } from '@/components/medico/MessageBubble'

type ThreadId = 'th-medico' | 'th-handoff'

interface ThreadMeta {
  id: ThreadId
  user: User
  subtitle: string
  placeholder: string
  empty: { emoji: string; title: string; description: string }
}

/**
 * Physician inbox — two conversations only: the patient (Ana) and the
 * nutritionist (handoff channel). Two panes on desktop, stacked on mobile.
 */
export default function MedicoMensagensPage() {
  const db = useDb()
  const sendMessage = useAppStore((s) => s.sendMessage)
  const markThreadRead = useAppStore((s) => s.markThreadRead)

  const [selectedId, setSelectedId] = useState<ThreadId | null>(null)
  const [draft, setDraft] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const ana = db.users.find((u) => u.role === 'patient')!
  const marina = db.users.find((u) => u.role === 'nutritionist')!

  const threads: ThreadMeta[] = useMemo(
    () => [
      {
        id: 'th-medico',
        user: ana,
        subtitle: 'Paciente',
        placeholder: 'Escreva uma resposta para Ana…',
        empty: {
          emoji: '💬',
          title: 'Sem mensagens com Ana ainda',
          description:
            'Quando Ana enviar uma pergunta ou você quiser mandar uma orientação de acompanhamento, a conversa fica registrada aqui.',
        },
      },
      {
        id: 'th-handoff',
        user: marina,
        subtitle: 'Nutricionista · canal da equipe',
        placeholder: 'Mensagem para a Dra. Marina…',
        empty: {
          emoji: '🤝',
          title: 'Nenhum encaminhamento por aqui',
          description:
            'Quando a Dra. Marina encaminhar um caso ou compartilhar observações, a conversa aparece aqui. Você também pode iniciar.',
        },
      },
    ],
    [ana, marina],
  )

  const activeId: ThreadId = selectedId ?? 'th-medico'
  const activeThread = threads.find((t) => t.id === activeId)!

  const messagesByThread = useMemo(() => {
    const map: Record<ThreadId, Message[]> = { 'th-medico': [], 'th-handoff': [] }
    for (const m of db.messages) {
      if (m.threadId === 'th-medico' || m.threadId === 'th-handoff') {
        map[m.threadId as ThreadId].push(m)
      }
    }
    map['th-medico'].sort((a, b) => a.sentAt.localeCompare(b.sentAt))
    map['th-handoff'].sort((a, b) => a.sentAt.localeCompare(b.sentAt))
    return map
  }, [db.messages])

  const unreadCount = (id: ThreadId) =>
    messagesByThread[id].filter((m) => !m.read && m.senderRole !== 'physician').length

  const activeMessages = messagesByThread[activeId]

  // mark thread read when it becomes the open conversation
  useEffect(() => {
    markThreadRead(activeId)
  }, [activeId, markThreadRead])

  // keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' })
  }, [activeId, activeMessages.length])

  const submit = () => {
    const body = draft.trim()
    if (!body) return
    sendMessage(activeId, body)
    setDraft('')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mensagens"
        subtitle="Converse com a paciente e com a equipe de nutrição."
        className="animate-fade-up"
      />

      <div className="grid gap-4 lg:grid-cols-[300px_1fr] *:min-w-0">
        {/* Thread list — hidden on mobile once a conversation is open */}
        <nav
          aria-label="Conversas"
          className={cn('space-y-2 animate-fade-up', selectedId && 'hidden lg:block')}
        >
          {threads.map((t) => {
            const msgs = messagesByThread[t.id]
            const last = msgs[msgs.length - 1]
            const unread = unreadCount(t.id)
            const active = activeId === t.id
            return (
              <button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl2 border p-3.5 text-left transition-all',
                  active
                    ? 'border-brand-300 bg-brand-50/60 shadow-soft'
                    : 'border-sage-200/70 bg-white hover:border-brand-200 hover:shadow-soft',
                )}
              >
                <Avatar name={t.user.name} hue={t.user.avatarHue} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-ink-900">{t.user.name}</span>
                    {unread > 0 && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                        {unread}
                        <span className="sr-only"> mensagens não lidas</span>
                      </span>
                    )}
                  </span>
                  <span className="block text-[11px] font-semibold text-ink-400">{t.subtitle}</span>
                  <span className="mt-0.5 block truncate text-xs text-ink-500">
                    {last ? last.body : 'Sem mensagens ainda'}
                  </span>
                </span>
              </button>
            )
          })}
        </nav>

        {/* Conversation — hidden on mobile until a thread is picked */}
        <section
          aria-label={`Conversa com ${activeThread.user.name}`}
          className={cn('animate-fade-up', !selectedId && 'hidden lg:block')}
        >
          <Card className="flex flex-col overflow-hidden">
            {/* Conversation header */}
            <div className="flex items-center gap-3 border-b border-sage-100 bg-white px-4 py-3">
              <button
                onClick={() => setSelectedId(null)}
                className="rounded-full p-1.5 text-ink-500 transition-colors hover:bg-sage-50 lg:hidden"
                aria-label="Voltar para a lista de conversas"
              >
                <ArrowLeft className="size-4" aria-hidden />
              </button>
              <Avatar name={activeThread.user.name} hue={activeThread.user.avatarHue} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-900">{activeThread.user.name}</p>
                <p className="text-[11px] text-ink-400">
                  {activeThread.user.credential ?? activeThread.subtitle}
                </p>
              </div>
              {activeId === 'th-handoff' && (
                <Chip tone="sage" className="ml-auto hidden sm:inline-flex">
                  Canal entre profissionais
                </Chip>
              )}
            </div>

            {/* Messages */}
            <div className="max-h-[55vh] min-h-[320px] space-y-4 overflow-y-auto bg-mist/60 p-4">
              {activeMessages.length === 0 ? (
                <EmptyState
                  emoji={activeThread.empty.emoji}
                  title={activeThread.empty.title}
                  description={activeThread.empty.description}
                />
              ) : (
                activeMessages.map((m) => (
                  <MessageBubble key={m.id} message={m} own={m.senderRole === 'physician'} />
                ))
              )}
              <div ref={bottomRef} aria-hidden />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
              className="flex items-center gap-2 border-t border-sage-100 bg-white p-3"
            >
              <label htmlFor="medico-composer" className="sr-only">
                Escrever mensagem para {activeThread.user.name}
              </label>
              <Input
                id="medico-composer"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={activeThread.placeholder}
                autoComplete="off"
              />
              <Button type="submit" size="md" disabled={!draft.trim()} aria-label="Enviar mensagem">
                <Send className="size-4" aria-hidden />
                <span className="hidden sm:inline">Enviar</span>
              </Button>
            </form>
          </Card>
        </section>
      </div>
    </div>
  )
}
