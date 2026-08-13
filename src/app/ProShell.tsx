import { NavLink, Outlet } from 'react-router-dom'
import { Bell, ClipboardList, LayoutDashboard, MessageSquare, Users, NotebookPen } from 'lucide-react'
import { cn } from '@/lib/cn'
import { brand } from '@/config/brand'
import { useDb } from '@/state/store'
import { getUnreadNotifications } from '@/state/selectors'
import { Avatar, DemoBadge } from '@/components/ui/Display'

const NAV = [
  { to: '/pro/visao-geral', label: 'Visão geral', icon: LayoutDashboard },
  { to: '/pro/pacientes', label: 'Pacientes', icon: Users },
  { to: '/pro/fila', label: 'Fila de revisão', icon: ClipboardList },
  { to: '/pro/mensagens', label: 'Mensagens', icon: MessageSquare },
  { to: '/pro/planos', label: 'Planos', icon: NotebookPen },
] as const

/** Nutritionist portal shell — desktop-first sidebar, responsive top bar on mobile. */
export default function ProShell() {
  const db = useDb()
  const marina = db.users.find((u) => u.role === 'nutritionist')!
  const unread = getUnreadNotifications(db, 'nutritionist').length

  return (
    <div className="min-h-dvh bg-mist md:flex">
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:border-r md:border-sage-200 md:bg-white">
        <div className="sticky top-0 flex h-dvh flex-col p-5">
          <NavLink to="/pro/visao-geral" className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="size-9 rounded-xl" />
            <div>
              <p className="text-lg font-extrabold tracking-tight text-ink-900">{brand.name}</p>
              <p className="-mt-0.5 text-[11px] text-ink-400">Portal do nutricionista</p>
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
          <div className="mt-auto space-y-3">
            <div className="flex items-center gap-2.5 rounded-xl2 bg-sage-50 p-3">
              <Avatar name={marina.name} hue={marina.avatarHue} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-900">{marina.name}</p>
                <p className="truncate text-[11px] text-ink-400">{marina.credential}</p>
              </div>
            </div>
            <DemoBadge className="w-full justify-center" />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-sage-200/70 bg-mist/90 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3 md:px-8">
            <div className="flex items-center gap-2 md:hidden">
              <img src="/favicon.svg" alt="" className="size-8 rounded-lg" />
              <span className="text-sm font-extrabold text-ink-900">Portal do nutricionista</span>
            </div>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Atalhos">
              <span className="text-sm text-ink-400">
                Bom trabalho hoje, <span className="font-semibold text-ink-700">{marina.firstName}</span>
              </span>
            </nav>
            <div className="flex items-center gap-1">
              <span
                className="relative rounded-full p-2 text-ink-500"
                aria-label={`${unread} notificações não lidas`}
              >
                <Bell className="size-5" aria-hidden />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-warm-500 text-[9px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </span>
              <Avatar name={marina.name} hue={marina.avatarHue} size="sm" className="md:hidden" />
            </div>
          </div>
          {/* Mobile horizontal nav */}
          <nav className="flex gap-1 overflow-x-auto px-4 pb-2 scrollbar-none md:hidden" aria-label="Seções">
            {NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    isActive ? 'bg-brand-600 text-white' : 'bg-white text-ink-500 border border-sage-200',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
