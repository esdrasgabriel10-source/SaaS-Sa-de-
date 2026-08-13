import { useNavigate } from 'react-router-dom'
import { FlaskConical, RotateCcw } from 'lucide-react'
import type { DemoScenario, Role } from '@/domain/types'
import { useAppStore } from '@/state/store'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

/**
 * Demo Controls — explicitly demo-only functionality: instant role switching
 * and predefined scenarios. Clearly labeled; not production behavior.
 */

const ROLES: { role: Role; label: string; description: string; to: string }[] = [
  { role: 'patient', label: 'Paciente', description: 'Ana Martins — experiência mobile-first', to: '/app/hoje' },
  { role: 'nutritionist', label: 'Nutricionista', description: 'Dra. Marina Costa — portal profissional', to: '/pro/visao-geral' },
  { role: 'physician', label: 'Médico', description: 'Dr. Rafael Almeida — visão clínica', to: '/medico/pacientes' },
]

const SCENARIOS: { key: DemoScenario; label: string; description: string }[] = [
  { key: 'semana_normal', label: 'Semana normal', description: 'Rotina equilibrada, sem sinais ativos' },
  { key: 'apetite_baixo', label: 'Apetite baixo', description: 'Últimos dias com pouca fome — modo apetite baixo ativo' },
  { key: 'dificuldade_jantar', label: 'Dificuldade no jantar', description: 'Jantares incompletos na última semana' },
  { key: 'fora_de_casa', label: 'Alimentação fora de casa', description: 'Dia com refeições fora — modo restaurante em destaque' },
  { key: 'cabelo', label: 'Nova preocupação com cabelo', description: 'Aumento percebido na queda em check-ins seguidos' },
  { key: 'plano_revisado', label: 'Plano revisado pela nutricionista', description: 'Marina acabou de ajustar o plano' },
  { key: 'medico_revisar', label: 'Médico precisa revisar', description: 'Sinais fortes + handoff da nutricionista' },
]

export function DemoControls() {
  const navigate = useNavigate()
  const { role, db, demoPanelOpen, setDemoPanelOpen, setRole, applyScenario, resetDemo } =
    useAppStore()

  return (
    <>
      <button
        onClick={() => setDemoPanelOpen(true)}
        aria-label="Abrir controles do demo"
        className="fixed bottom-24 right-3 z-40 flex items-center gap-1.5 rounded-full bg-ink-900/85 px-3 py-2 text-[11px] font-bold text-white shadow-lift backdrop-blur transition-transform hover:scale-105 lg:bottom-6 lg:right-6"
      >
        <FlaskConical className="size-3.5" aria-hidden />
        Demo
      </button>

      <Sheet open={demoPanelOpen} onClose={() => setDemoPanelOpen(false)} title="Demo Controls" size="lg">
        <p className="mb-4 rounded-xl bg-warm-50 px-3.5 py-2.5 text-xs font-medium text-warm-700">
          Painel exclusivo do protótipo. Todos os dados são fictícios — troque de papel ou de
          cenário para explorar o produto.
        </p>

        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-400">
          Ver como
        </h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {ROLES.map((r) => (
            <button
              key={r.role}
              onClick={() => {
                setRole(r.role)
                setDemoPanelOpen(false)
                navigate(r.to)
              }}
              className={cn(
                'rounded-xl2 border p-3.5 text-left transition-all',
                role === r.role
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                  : 'border-sage-200 bg-white hover:border-brand-300',
              )}
            >
              <p className="text-sm font-bold text-ink-900">{r.label}</p>
              <p className="mt-0.5 text-xs text-ink-500">{r.description}</p>
            </button>
          ))}
        </div>

        <h3 className="mb-2 mt-6 text-xs font-extrabold uppercase tracking-wider text-ink-400">
          Cenário
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {SCENARIOS.map((s) => (
            <button
              key={s.key}
              onClick={() => {
                applyScenario(s.key)
                setDemoPanelOpen(false)
              }}
              className={cn(
                'rounded-xl2 border p-3.5 text-left transition-all',
                db.scenario === s.key
                  ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600'
                  : 'border-sage-200 bg-white hover:border-brand-300',
              )}
            >
              <p className="text-sm font-bold text-ink-900">{s.label}</p>
              <p className="mt-0.5 text-xs text-ink-500">{s.description}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-sage-100 pt-4">
          <p className="text-xs text-ink-400">
            Trocar de cenário recria os dados fictícios das últimas 4 semanas.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              resetDemo()
              setDemoPanelOpen(false)
            }}
          >
            <RotateCcw className="size-4" aria-hidden /> Reiniciar demo
          </Button>
        </div>
      </Sheet>
    </>
  )
}
