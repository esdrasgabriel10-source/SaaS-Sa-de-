import { useMemo, useState, type ReactNode } from 'react'
import { Check, MessageCircle, Send } from 'lucide-react'
import type { User } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { formatDateTime, relativeLabel } from '@/lib/dates'
import { Avatar } from '@/components/ui/Display'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Textarea } from '@/components/ui/Form'

/**
 * Care-team member card: who they are, the last interactions, and a
 * mini-composer to reach them without leaving the page.
 */

export function ProfessionalCard({
  user,
  threadId,
  description,
  extraActions,
}: {
  user: User
  threadId: string
  /** short human line about what this professional does for the patient */
  description: string
  /** page-specific quick actions rendered beside "Enviar mensagem" */
  extraActions?: ReactNode
}) {
  const db = useDb()
  const sendMessage = useAppStore((s) => s.sendMessage)
  const [composerOpen, setComposerOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [justSent, setJustSent] = useState(false)

  const threadMessages = useMemo(
    () =>
      db.messages
        .filter((m) => m.threadId === threadId)
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt)),
    [db.messages, threadId],
  )
  const last = threadMessages[threadMessages.length - 1]
  const recent = threadMessages.slice(-3)

  const send = () => {
    const body = draft.trim()
    if (body.length === 0) return
    sendMessage(threadId, body)
    setDraft('')
    setComposerOpen(false)
    setJustSent(true)
  }

  return (
    <Card className="overflow-hidden">
      <div className="p-4">
        <div className="flex items-start gap-3.5">
          <Avatar name={user.name} hue={user.avatarHue} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-extrabold text-ink-900">{user.name}</h2>
            {user.credential && <p className="text-xs text-ink-500">{user.credential}</p>}
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">{description}</p>
            {last && (
              <p className="mt-1.5 text-xs font-semibold text-brand-700">
                Última interação: {relativeLabel(last.sentAt.slice(0, 10))}
              </p>
            )}
          </div>
        </div>

        {/* Recent thread messages */}
        {recent.length > 0 && (
          <ul className="mt-4 space-y-2 border-t border-sage-100 pt-3.5">
            {recent.map((m) => (
              <li key={m.id} className="rounded-xl bg-sage-50 px-3 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-xs font-bold text-ink-700">
                    {m.senderRole === 'patient' ? 'Você' : m.senderName}
                  </p>
                  <p className="shrink-0 text-[11px] text-ink-400">{formatDateTime(m.sentAt)}</p>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-ink-500">
                  {m.body}
                </p>
                {m.attachment && (
                  <Chip tone="brand" className="mt-1.5">
                    📎 {m.attachment.label}
                  </Chip>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions */}
      <div className="border-t border-sage-100 bg-sage-50/50 px-4 py-3">
        {justSent && (
          <p
            role="status"
            className="mb-2.5 flex animate-pop items-center gap-1.5 text-sm font-semibold text-brand-700"
          >
            <Check className="size-4" aria-hidden /> Mensagem enviada. A resposta chega por aqui.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant={composerOpen ? 'soft' : 'primary'}
            onClick={() => {
              setComposerOpen((v) => !v)
              setJustSent(false)
            }}
            aria-expanded={composerOpen}
          >
            <MessageCircle className="size-3.5" aria-hidden /> Enviar mensagem
          </Button>
          {extraActions}
        </div>
        {composerOpen && (
          <div className="mt-2.5 space-y-2">
            <label htmlFor={`composer-${threadId}`} className="sr-only">
              Mensagem para {user.name}
            </label>
            <Textarea
              id={`composer-${threadId}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Escreva para ${user.firstName}…`}
              className="bg-white"
              autoFocus
            />
            <div className="flex justify-end gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setComposerOpen(false)}>
                Cancelar
              </Button>
              <Button size="sm" onClick={send} disabled={draft.trim().length === 0}>
                <Send className="size-3.5" aria-hidden /> Enviar
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
