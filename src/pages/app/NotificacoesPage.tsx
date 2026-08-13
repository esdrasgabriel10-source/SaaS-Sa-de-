import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  CalendarCheck2,
  CheckCheck,
  ClipboardCheck,
  FileText,
  MessageCircle,
} from 'lucide-react'
import type { AppNotification, NotificationKind } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { formatDateTime } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Feedback'

/** Notificações do paciente — calmas, úteis e sempre com destino claro. */

const KIND_ICON: Record<NotificationKind, typeof Bell> = {
  plano_pronto: CalendarCheck2,
  plano_revisado: CalendarCheck2,
  relatorio_pronto: FileText,
  checkin_lembrete: ClipboardCheck,
  mensagem: MessageCircle,
  revisao_solicitada: Bell,
}

/** patient app has no /app/mensagens route — conversations live with the care team */
function resolveTarget(to?: string): string | undefined {
  if (!to) return undefined
  return to === '/app/mensagens' ? '/app/profissionais' : to
}

export default function NotificacoesPage() {
  const db = useDb()
  const navigate = useNavigate()
  const markNotificationRead = useAppStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead)

  const notifications = useMemo(
    () =>
      db.notifications
        .filter((n) => n.forRole === 'patient')
        .sort((a, b) => b.at.localeCompare(a.at)),
    [db.notifications],
  )
  const unreadCount = notifications.filter((n) => !n.read).length

  const open = (notification: AppNotification) => {
    markNotificationRead(notification.id)
    const target = resolveTarget(notification.to)
    if (target) navigate(target)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="flex items-start justify-between gap-3 animate-fade-up">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Notificações</h1>
          <p className="mt-1.5 text-sm text-ink-500">
            {unreadCount > 0
              ? `${unreadCount} ${unreadCount === 1 ? 'novidade esperando' : 'novidades esperando'} por você.`
              : 'Tudo em dia por aqui.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            size="sm"
            variant="ghost"
            className="shrink-0"
            onClick={() => markAllNotificationsRead('patient')}
          >
            <CheckCheck className="size-4" aria-hidden /> Marcar todas como lidas
          </Button>
        )}
      </header>

      {notifications.length === 0 ? (
        <EmptyState
          className="mt-6"
          emoji="🔔"
          title="Nada por aqui ainda"
          description="Quando houver novidades — plano revisado, resumo pronto, mensagem da equipe — elas aparecem aqui, sem pressa."
        />
      ) : (
        <ul className="mt-6 space-y-2">
          {notifications.map((notification, i) => {
            const Icon = KIND_ICON[notification.kind]
            return (
              <li
                key={notification.id}
                className="animate-fade-up"
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              >
                <button
                  onClick={() => open(notification)}
                  className={cn(
                    'flex w-full items-start gap-3.5 rounded-xl2 border p-4 text-left shadow-soft transition-all hover:shadow-lift',
                    notification.read
                      ? 'border-sage-200/70 bg-white'
                      : 'border-brand-200 bg-brand-50/60 hover:border-brand-300',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-full',
                      notification.read ? 'bg-sage-100 text-ink-400' : 'bg-brand-100 text-brand-700',
                    )}
                    aria-hidden
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      {!notification.read && (
                        <span
                          className="size-2 shrink-0 rounded-full bg-brand-600"
                          role="img"
                          aria-label="Não lida"
                        />
                      )}
                      <span
                        className={cn(
                          'text-sm text-ink-900',
                          notification.read ? 'font-semibold' : 'font-bold',
                        )}
                      >
                        {notification.title}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-500">
                      {notification.body}
                    </span>
                    <span className="mt-1 block text-[11px] text-ink-400">
                      {formatDateTime(notification.at)}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
