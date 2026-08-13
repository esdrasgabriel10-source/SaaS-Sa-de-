import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, Camera, Home, Plus, Sparkles, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { brand } from '@/config/brand'
import { useAppStore, useDb } from '@/state/store'
import { getUnreadNotifications } from '@/state/selectors'
import { Avatar, DemoBadge } from '@/components/ui/Display'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'

const NAV = [
  { to: '/app/hoje', label: 'Hoje', icon: Home },
  { to: '/app/plano', label: 'Plano', icon: CalendarDays },
  { to: '/app/registrar', label: 'Registrar', icon: Camera, isAction: true },
  { to: '/app/progresso', label: 'Progresso', icon: TrendingUp },
  { to: '/app/nura', label: 'Nura', icon: Sparkles },
] as const

const SIDE_SECONDARY = [
  { to: '/app/mercado', label: 'Lista da semana' },
  { to: '/app/cabelo', label: 'Cabelo & Bem-estar' },
  { to: '/app/linha-do-tempo', label: 'Linha do tempo' },
  { to: '/app/profissionais', label: 'Meu time de cuidado' },
  { to: '/app/relatorios', label: 'Relatórios' },
] as const

/** Quick Action Hub — the floating "+" that removes navigation friction */
function QuickActionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const go = (to: string) => {
    onClose()
    navigate(to)
  }
  const actions = [
    { label: 'Fotografar refeição', emoji: '📷', to: '/app/registrar?m=foto' },
    { label: 'Registrar por voz ou texto', emoji: '🎙️', to: '/app/registrar?m=texto' },
    { label: 'Check-in do dia', emoji: '✅', to: '/app/checkin' },
    { label: 'Estou sem fome', emoji: '🤍', to: '/app/hoje?rescue=1' },
    { label: 'Estou comendo fora', emoji: '🍽️', to: '/app/restaurante' },
    { label: 'Perguntar à Nura', emoji: '✨', to: '/app/nura' },
  ]
  return (
    <Sheet open={open} onClose={onClose} title="O que você quer fazer?">
      <div className="grid grid-cols-2 gap-2.5">
        {actions.map((a) => (
          <button
            key={a.label}
            onClick={() => go(a.to)}
            className="flex flex-col items-start gap-2 rounded-xl2 border border-sage-200 bg-white p-4 text-left transition-colors hover:border-brand-300 hover:bg-brand-50"
          >
            <span className="text-2xl" aria-hidden>
              {a.emoji}
            </span>
            <span className="text-sm font-semibold text-ink-900">{a.label}</span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

export default function AppShell() {
  const db = useDb()
  const [quickOpen, setQuickOpen] = useState(false)
  const unread = getUnreadNotifications(db, 'patient').length
  const setRole = useAppStore((s) => s.setRole)

  return (
    <div className="min-h-dvh bg-mist lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-sage-200 lg:bg-white">
        <div className="sticky top-0 flex h-dvh flex-col p-5">
          <NavLink to="/app/hoje" className="flex items-center gap-2.5" onClick={() => setRole('patient')}>
            <img src="/favicon.svg" alt="" className="size-9 rounded-xl" />
            <div>
              <p className="text-lg font-extrabold tracking-tight text-ink-900">{brand.name}</p>
              <p className="text-[11px] text-ink-400 -mt-0.5">Espaço do paciente</p>
            </div>
          </NavLink>
          <nav className="mt-8 space-y-1" aria-label="Principal">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-brand-50 text-brand-800'
                      : 'text-ink-500 hover:bg-sage-50 hover:text-ink-900',
                  )
                }
              >
                <Icon className="size-4.5" aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-6 border-t border-sage-100 pt-4">
            <p className="px-3.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-ink-300">
              Mais
            </p>
            <nav className="space-y-0.5" aria-label="Secundária">
              {SIDE_SECONDARY.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-lg px-3.5 py-2 text-sm transition-colors',
                      isActive ? 'bg-brand-50 font-semibold text-brand-800' : 'text-ink-500 hover:text-ink-900',
                    )
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="mt-auto space-y-3">
            <Button full onClick={() => setQuickOpen(true)}>
              <Plus className="size-4" aria-hidden /> Ação rápida
            </Button>
            <DemoBadge className="w-full justify-center" />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 border-b border-sage-200/70 bg-mist/90 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <NavLink to="/app/hoje" className="flex items-center gap-2">
              <img src="/favicon.svg" alt="" className="size-8 rounded-lg" />
              <span className="text-base font-extrabold tracking-tight text-ink-900">{brand.name}</span>
            </NavLink>
            <div className="flex items-center gap-1">
              <NavLink
                to="/app/notificacoes"
                aria-label={`Notificações${unread > 0 ? `, ${unread} não lidas` : ''}`}
                className="relative rounded-full p-2 text-ink-500 hover:bg-sage-100"
              >
                <Bell className="size-5" aria-hidden />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-warm-500 text-[9px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </NavLink>
              <NavLink to="/app/perfil" aria-label="Perfil">
                <Avatar name={db.profile.name} hue={174} size="sm" />
              </NavLink>
            </div>
          </div>
        </header>

        {/* Desktop top bar */}
        <header className="sticky top-0 z-30 hidden border-b border-sage-200/70 bg-mist/90 backdrop-blur lg:block">
          <div className="flex items-center justify-end gap-2 px-8 py-3">
            <NavLink
              to="/app/notificacoes"
              aria-label={`Notificações${unread > 0 ? `, ${unread} não lidas` : ''}`}
              className="relative rounded-full p-2 text-ink-500 hover:bg-sage-100"
            >
              <Bell className="size-5" aria-hidden />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-warm-500 text-[9px] font-bold text-white">
                  {unread}
                </span>
              )}
            </NavLink>
            <NavLink to="/app/perfil" className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-sage-100">
              <Avatar name={db.profile.name} hue={174} size="sm" />
              <span className="text-sm font-semibold text-ink-700">{db.profile.firstName}</span>
            </NavLink>
          </div>
        </header>

        <main className="pb-28 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-sage-200 bg-white/95 backdrop-blur pb-safe lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-end justify-between px-4 pb-1.5 pt-1.5">
          {NAV.map(({ to, label, icon: Icon, ...rest }) => {
            const isAction = 'isAction' in rest && rest.isAction
            if (isAction) {
              return (
                <button
                  key={to}
                  onClick={() => setQuickOpen(true)}
                  aria-label="Ação rápida"
                  className="relative -top-4 flex size-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lift transition-transform active:scale-95"
                >
                  <Plus className="size-6" aria-hidden />
                </button>
              )
            }
            return (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex w-14 flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold transition-colors',
                    isActive ? 'text-brand-700' : 'text-ink-400 hover:text-ink-700',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('size-5', isActive && 'fill-brand-100')} aria-hidden />
                    {label}
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      <QuickActionSheet open={quickOpen} onClose={() => setQuickOpen(false)} />
    </div>
  )
}
