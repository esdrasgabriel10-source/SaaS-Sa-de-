import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, CalendarDays, CheckCheck } from 'lucide-react'
import { useAppStore, useDb } from '@/state/store'
import { getPatientState, getUnreadNotifications } from '@/state/selectors'
import { EXTRA_PATIENTS } from '@/data/proPatients'
import { formatDateTime, formatShort, relativeLabel } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Button } from '@/components/ui/Button'
import { Avatar, PageHeader, SectionTitle } from '@/components/ui/Display'
import { appetiteChipLabel, hasActiveHandoff } from '@/components/medico/labels'

/**
 * Physician patient list — deliberately concise. One interactive patient
 * (Ana), a couple of display-only rows, and a compact notification feed.
 */
export default function MedicoPacientesPage() {
  const db = useDb()
  const navigate = useNavigate()
  const markNotificationRead = useAppStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead)

  const state = useMemo(() => getPatientState(db), [db])
  const referred = useMemo(() => hasActiveHandoff(db), [db])
  const unreadCount = getUnreadNotifications(db, 'physician').length
  const anaUser = db.users.find((u) => u.role === 'patient')

  const lastCheckIn = useMemo(
    () => [...db.checkIns].sort((a, b) => b.date.localeCompare(a.date))[0],
    [db.checkIns],
  )

  const notifications = useMemo(
    () =>
      db.notifications
        .filter((n) => n.forRole === 'physician')
        .sort((a, b) => b.at.localeCompare(a.at)),
    [db.notifications],
  )

  const demoPatients = EXTRA_PATIENTS.slice(0, 2)
  const appetiteReduced = state.appetiteMode !== 'normal'

  return (
    <div className="space-y-7">
      <PageHeader
        title="Pacientes"
        subtitle="Sua visão clínica dos pacientes conectados a você."
        className="animate-fade-up"
      />

      {/* Interactive patient: Ana */}
      <section className="space-y-3 animate-fade-up">
        <SectionTitle>Em acompanhamento</SectionTitle>
        <Link
          to="/medico/pacientes/p-ana"
          className="block rounded-xl2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
        >
          <Card interactive className="p-4 sm:p-5">
            <div className="flex items-start gap-4">
              <Avatar name={db.profile.name} hue={anaUser?.avatarHue ?? 174} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-lg font-extrabold tracking-tight text-ink-900">
                    {db.profile.name}
                  </h2>
                  <span className="text-sm text-ink-400">{db.profile.age} anos</span>
                </div>
                <p className="mt-0.5 text-sm text-ink-500">
                  {db.profile.treatment.treatmentLabel} · desde{' '}
                  {formatShort(db.profile.treatment.startedAt)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <Chip tone={appetiteReduced ? 'warm' : 'brand'}>
                    {appetiteChipLabel(state.appetiteMode)}
                  </Chip>
                  <Chip tone="plain">
                    <CalendarDays className="size-3" aria-hidden />
                    Último check-in: {lastCheckIn ? relativeLabel(lastCheckIn.date) : 'sem registros'}
                  </Chip>
                  {referred && <Chip tone="warm">Encaminhada pela nutricionista</Chip>}
                </div>
              </div>
              <span className="mt-1 hidden shrink-0 items-center gap-1 text-xs font-bold text-brand-700 sm:flex">
                Ver snapshot <ArrowRight className="size-3.5" aria-hidden />
              </span>
            </div>
          </Card>
        </Link>
      </section>

      {/* Display-only patients */}
      <section className="space-y-3 animate-fade-up">
        <SectionTitle>Outros pacientes</SectionTitle>
        <div className="space-y-2">
          {demoPatients.map((p) => (
            <Card key={p.id} className="border-dashed p-4 opacity-80">
              <div className="flex items-center gap-3.5">
                <Avatar name={p.name} hue={p.avatarHue} size="md" className="opacity-80" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <p className="text-[15px] font-bold text-ink-700">{p.name}</p>
                    <span className="text-xs text-ink-400">{p.age} anos</span>
                    <Chip tone="plain" className="text-ink-400">
                      Demonstrativo
                    </Chip>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-400">
                    {p.treatmentLabel} · último check-in: {p.lastCheckIn}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <p className="text-xs text-ink-400">
          Pacientes ilustrativos do protótipo — apenas o prontuário de Ana Martins é interativo.
        </p>
      </section>

      {/* Notifications */}
      <section className="space-y-3 animate-fade-up">
        <SectionTitle
          action={
            unreadCount > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => markAllNotificationsRead('physician')}
              >
                <CheckCheck className="size-3.5" aria-hidden /> Marcar todas como lidas
              </Button>
            ) : undefined
          }
        >
          Notificações
        </SectionTitle>
        {notifications.length === 0 ? (
          <Card tone="sage" className="p-4">
            <p className="text-sm text-ink-500">Nenhuma notificação por aqui. Tudo em dia.</p>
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
                  'flex w-full items-start gap-3 rounded-xl2 border p-3.5 text-left transition-all',
                  n.read
                    ? 'border-sage-200/60 bg-white/60 hover:bg-white'
                    : 'border-brand-200 bg-white shadow-soft hover:shadow-lift',
                )}
              >
                <span
                  className={cn(
                    'mt-1 flex size-7 shrink-0 items-center justify-center rounded-full',
                    n.read ? 'bg-sage-100 text-ink-400' : 'bg-brand-50 text-brand-700',
                  )}
                >
                  <Bell className="size-3.5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      'block text-sm',
                      n.read ? 'font-semibold text-ink-500' : 'font-bold text-ink-900',
                    )}
                  >
                    {n.title}
                    {!n.read && <span className="sr-only"> (não lida)</span>}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-ink-500">{n.body}</span>
                  <span className="mt-0.5 block text-[11px] text-ink-400">
                    {formatDateTime(n.at)}
                  </span>
                </span>
                {!n.read && (
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" aria-hidden />
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
