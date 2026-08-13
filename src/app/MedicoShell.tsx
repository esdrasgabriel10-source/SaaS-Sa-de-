import { NavLink, Outlet } from 'react-router-dom'
import { MessageSquare, Stethoscope, Users } from 'lucide-react'
import { cn } from '@/lib/cn'
import { brand } from '@/config/brand'
import { useDb } from '@/state/store'
import { Avatar, DemoBadge } from '@/components/ui/Display'
import { Logo } from '@/components/ui/Logo'

const NAV = [
  { to: '/medico/pacientes', label: 'Pacientes', icon: Users },
  { to: '/medico/mensagens', label: 'Mensagens', icon: MessageSquare },
] as const

/** Physician portal — deliberately lighter than the nutritionist portal. */
export default function MedicoShell() {
  const db = useDb()
  const rafael = db.users.find((u) => u.role === 'physician')!

  return (
    <div className="min-h-dvh bg-mist">
      <header className="sticky top-0 z-30 border-b border-sage-200/70 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 md:px-6">
          <NavLink to="/medico/pacientes" className="flex items-center gap-2.5">
            <Logo className="size-8 rounded-lg" />
            <div>
              <p className="text-base font-extrabold tracking-tight text-ink-900">{brand.name}</p>
              <p className="-mt-0.5 flex items-center gap-1 text-[11px] text-ink-400">
                <Stethoscope className="size-3" aria-hidden /> Visão clínica
              </p>
            </div>
          </NavLink>
          <nav className="flex items-center gap-1" aria-label="Principal">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                    isActive ? 'bg-brand-50 text-brand-800' : 'text-ink-500 hover:bg-sage-50',
                  )
                }
              >
                <Icon className="size-4" aria-hidden />
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            ))}
            <div className="ml-2 flex items-center gap-2">
              <Avatar name={rafael.name} hue={rafael.avatarHue} size="sm" />
              <span className="hidden text-sm font-semibold text-ink-700 lg:inline">{rafael.name}</span>
            </div>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8">
        <Outlet />
      </main>
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-30 -translate-x-1/2">
        <DemoBadge />
      </div>
    </div>
  )
}
