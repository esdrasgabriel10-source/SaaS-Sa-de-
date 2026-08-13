import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { useDb } from '@/state/store'
import { formatShort } from '@/lib/dates'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { PageHeader } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'

/**
 * Relatórios — weekly summaries, newest first. Each card previews the week's
 * story and shows whether it was already shared with the care team.
 */
export default function RelatoriosPage() {
  const db = useDb()

  const reports = useMemo(
    () => [...db.reports].sort((a, b) => b.weekStart.localeCompare(a.weekStart)),
    [db.reports],
  )

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <PageHeader
        title="Resumos da semana"
        subtitle="Toda semana, uma leitura calma do que seus registros contaram — em linguagem de gente."
      />

      {reports.length === 0 ? (
        <EmptyState
          className="mt-6"
          emoji="📖"
          title="Seu primeiro resumo está a caminho"
          description="Depois de uma semana de registros, montamos aqui a história dos seus dias — sem números frios."
        />
      ) : (
        <ul className="mt-6 space-y-3">
          {reports.map((report, i) => {
            const unseen = !db.reportSeenIds.includes(report.id)
            return (
              <li
                key={report.id}
                className="animate-fade-up"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <Link to={`/app/relatorios/${report.id}`} className="block">
                  <Card interactive className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                          {formatShort(report.weekStart)} – {formatShort(report.weekEnd)}
                        </p>
                        <h2 className="mt-0.5 text-[15px] font-bold text-ink-900">
                          {report.title}
                        </h2>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {unseen && <Chip tone="warm">Novo</Chip>}
                        {report.sharedWithProfessional && (
                          <Chip tone="brand">
                            <Check className="size-3" aria-hidden />
                            Compartilhado
                          </Chip>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-500">
                      {report.summary}
                    </p>
                    <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-brand-700">
                      Ler resumo completo
                      <ArrowRight className="size-3.5" aria-hidden />
                    </p>
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-6 px-1 text-xs text-ink-400">
        Compartilhar um resumo envia uma cópia para a sua equipe na conversa — você decide
        quando e o quê.
      </p>
    </div>
  )
}
