import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, CheckCheck } from 'lucide-react'
import { useAppStore, useDb } from '@/state/store'
import { getTodayCheckIn, getUnreadNotifications } from '@/state/selectors'
import { EXTRA_PATIENTS } from '@/data/proPatients'
import { slotLabel } from '@/domain/engine/patientState'
import { daysAgoISO, formatDateTime, formatLong, relativeLabel, todayISO } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { PageHeader, SectionTitle } from '@/components/ui/Display'
import { StatTile } from '@/components/charts/TrendCharts'
import { buildQueueRows } from '@/components/pro/queue'
import { PatientRow } from '@/components/pro/PatientRow'
import { APPETITE_LABEL, ENERGY_LABEL, COMPLETION_LABEL } from '@/components/pro/labels'

/**
 * Nutritionist "Hoje" dashboard: the state of the panel in one glance —
 * numbers, who needs attention first (and why), what Ana registered lately,
 * and what arrived for Marina.
 */
export default function ProVisaoGeralPage() {
  const db = useDb()
  const navigate = useNavigate()
  const markNotificationRead = useAppStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead)

  const rows = useMemo(() => buildQueueRows(db), [db])
  const pendingReviews = rows.filter(
    (r) => r.priority === 'revisar_agora' || r.priority === 'revisar_hoje',
  ).length
  const checkInsToday =
    (getTodayCheckIn(db) ? 1 : 0) + EXTRA_PATIENTS.filter((p) => p.lastCheckIn === 'hoje').length
  const unreadMessages = db.messages.filter(
    (m) =>
      !m.read &&
      m.senderRole !== 'nutritionist' &&
      (m.senderRole === 'patient' || m.threadId === 'th-handoff'),
  ).length

  const recentCheckIns = useMemo(
    () => [...db.checkIns].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
    [db.checkIns],
  )

  const difficultMeals = useMemo(() => {
    const last7 = Array.from({ length: 7 }, (_, i) => daysAgoISO(i))
    return db.mealLogs
      .filter(
        (l) =>
          last7.includes(l.date) &&
          (l.status === 'pulado' || l.completion === 'pouco' || l.completion === 'metade'),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
  }, [db.mealLogs])

  const notifications = useMemo(
    () =>
      db.notifications
        .filter((n) => n.forRole === 'nutritionist')
        .sort((a, b) => b.at.localeCompare(a.at)),
    [db.notifications],
  )
  const unreadNotifications = getUnreadNotifications(db, 'nutritionist').length

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Hoje"
        subtitle={<span className="capitalize">{formatLong(todayISO())}</span>}
        className="animate-fade-up"
      />

      {/* Top numbers */}
      <div className="mt-5 grid grid-cols-2 gap-3 animate-fade-up lg:grid-cols-4">
        <StatTile label="Pacientes ativos" value={String(1 + EXTRA_PATIENTS.length)} hint="No seu painel" />
        <StatTile
          label="Revisões pendentes"
          value={String(pendingReviews)}
          hint="Revisar agora + revisar hoje"
        />
        <StatTile
          label="Check-ins hoje"
          value={`${checkInsToday}/${1 + EXTRA_PATIENTS.length}`}
          hint="Pacientes que já registraram"
        />
        <StatTile
          label="Mensagens não lidas"
          value={String(unreadMessages)}
          hint="Pacientes e handoffs"
        />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3 *:min-w-0">
        {/* Priority queue preview */}
        <section className="space-y-3 lg:col-span-2">
          <SectionTitle
            action={
              <Link to="/pro/fila" className="text-xs font-bold text-brand-700 hover:underline">
                Ver fila completa
              </Link>
            }
          >
            Fila de prioridade
          </SectionTitle>
          <div className="space-y-2.5">
            {rows.map((row, i) => (
              <div key={row.id} className="animate-fade-up" style={{ animationDelay: `${i * 50}ms` }}>
                {/* preview shows only the top signal — the full queue lists every reason */}
                <PatientRow row={{ ...row, whys: row.whys.slice(0, 1) }} showWhy />
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-400">
            Priorização por regras explicáveis — sem diagnóstico automático.
          </p>

          {/* Recent check-ins */}
          <SectionTitle className="pt-5">Check-ins recentes · Ana Martins</SectionTitle>
          <Card className="divide-y divide-sage-100">
            {recentCheckIns.length === 0 && (
              <p className="p-4 text-sm text-ink-500">Nenhum check-in registrado ainda.</p>
            )}
            {recentCheckIns.map((ci) => (
              <div key={ci.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 p-4">
                <p className="w-20 shrink-0 text-sm font-bold text-ink-900">
                  {relativeLabel(ci.date)}
                </p>
                <Chip tone={ci.appetite === 'baixo' || ci.appetite === 'muito_baixo' ? 'warm' : 'sage'}>
                  {APPETITE_LABEL[ci.appetite]}
                </Chip>
                <Chip tone={ci.energy === 'baixa' || ci.energy === 'muito_baixa' ? 'warm' : 'sage'}>
                  {ENERGY_LABEL[ci.energy]}
                </Chip>
                {ci.symptoms.length > 0 && (
                  <span className="text-xs text-ink-500">
                    {ci.symptoms.length} sintoma{ci.symptoms.length > 1 ? 's' : ''} relatado
                    {ci.symptoms.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
            ))}
          </Card>

          {/* Meals with difficulty */}
          <SectionTitle className="pt-5">Refeições com dificuldade · últimos 7 dias</SectionTitle>
          {difficultMeals.length === 0 ? (
            <Card tone="sage" className="p-4">
              <p className="text-sm text-ink-700">
                Nenhuma refeição pulada ou muito parcial nos últimos 7 dias. Bom sinal. 🌱
              </p>
            </Card>
          ) : (
            <Card className="divide-y divide-sage-100">
              {difficultMeals.map((log) => (
                <div key={log.id} className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink-900">
                      {slotLabel(log.slot)}
                      <span className="ml-2 text-xs font-medium text-ink-400">
                        {relativeLabel(log.date)}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-500">
                      {log.status === 'pulado' ? 'Refeição não realizada' : log.items.join(', ')}
                    </p>
                  </div>
                  <Chip tone="warm" className="shrink-0">
                    {log.status === 'pulado'
                      ? 'Pulada'
                      : log.completion
                        ? COMPLETION_LABEL[log.completion]
                        : 'Parcial'}
                  </Chip>
                </div>
              ))}
            </Card>
          )}
        </section>

        {/* Notifications */}
        <section className="space-y-3">
          <SectionTitle
            action={
              unreadNotifications > 0 ? (
                <button
                  onClick={() => markAllNotificationsRead('nutritionist')}
                  className="flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                >
                  <CheckCheck className="size-3.5" aria-hidden /> Marcar todas como lidas
                </button>
              ) : undefined
            }
          >
            Notificações
          </SectionTitle>
          {notifications.length === 0 ? (
            <Card tone="sage" className="p-4">
              <p className="text-sm text-ink-700">Tudo em dia por aqui.</p>
            </Card>
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    markNotificationRead(n.id)
                    if (n.to) navigate(n.to)
                  }}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-xl2 border p-4 text-left shadow-soft transition-all hover:border-brand-300 hover:shadow-lift',
                    n.read ? 'border-sage-200/70 bg-white' : 'border-brand-200 bg-brand-50/50',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                      n.read ? 'bg-sage-100 text-ink-400' : 'bg-brand-100 text-brand-700',
                    )}
                  >
                    <Bell className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ink-900">{n.title}</span>
                      {!n.read && (
                        <span className="size-2 shrink-0 rounded-full bg-warm-500" aria-hidden />
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-500">
                      {n.body}
                    </span>
                    <span className="mt-1 block text-[11px] text-ink-400">
                      {formatDateTime(n.at)}
                    </span>
                  </span>
                  {n.to && <ArrowRight className="mt-1 size-4 shrink-0 text-ink-300" aria-hidden />}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
