import { useMemo } from 'react'
import type { ReviewPriority } from '@/domain/types'
import { useDb } from '@/state/store'
import { PageHeader } from '@/components/ui/Display'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { buildQueueRows } from '@/components/pro/queue'
import { PatientRow } from '@/components/pro/PatientRow'

const GROUPS: { priority: ReviewPriority; title: string; description: string; dot: string }[] = [
  {
    priority: 'revisar_agora',
    title: 'Revisar agora',
    description: 'Sinais combinados que merecem atenção hoje mesmo.',
    dot: 'bg-serious-600',
  },
  {
    priority: 'revisar_hoje',
    title: 'Revisar hoje',
    description: 'Padrões ativos que valem uma olhada ao longo do dia.',
    dot: 'bg-warm-500',
  },
  {
    priority: 'acompanhar',
    title: 'Acompanhar',
    description: 'Um sinal isolado ou pausa nos check-ins — sem urgência.',
    dot: 'bg-sage-200',
  },
  {
    priority: 'estavel',
    title: 'Estável',
    description: 'Rotina consistente, nenhum sinal ativo.',
    dot: 'bg-brand-500',
  },
]

/** Full review queue, grouped by explainable priority — every row says why. */
export default function ProFilaPage() {
  const db = useDb()
  const rows = useMemo(() => buildQueueRows(db), [db])

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Fila de revisão"
        subtitle="Quem precisa de você primeiro — e exatamente por quê."
        className="animate-fade-up"
      />

      <div className="mt-6 space-y-8">
        {GROUPS.map((group) => {
          const patients = rows.filter((r) => r.priority === group.priority)
          return (
            <section key={group.priority} className="animate-fade-up">
              <div className="flex items-baseline gap-2.5">
                <span className={cn('size-2.5 translate-y-[-1px] rounded-full', group.dot)} aria-hidden />
                <h2 className="text-sm font-extrabold uppercase tracking-[0.1em] text-ink-700">
                  {group.title}
                </h2>
                <span className="text-xs font-bold text-ink-400">{patients.length}</span>
              </div>
              <p className="mt-1 pl-5 text-xs text-ink-400">{group.description}</p>
              <div className="mt-3 space-y-2.5">
                {patients.length === 0 ? (
                  <Card tone="sage" className="p-4">
                    <p className="text-sm text-ink-500">Nenhum paciente nesta categoria agora.</p>
                  </Card>
                ) : (
                  patients.map((row) => <PatientRow key={row.id} row={row} showWhy />)
                )}
              </div>
            </section>
          )
        })}
      </div>

      <p className="mt-8 border-t border-sage-200/70 pt-4 text-xs text-ink-400">
        Priorização por regras explicáveis — sem diagnóstico automático. Os critérios são
        configuráveis e passam por validação profissional.
      </p>
    </div>
  )
}
