import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { MealPlanVersion } from '@/domain/types'
import { formatDateTime, relativeLabel } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { PlanStatusBadge } from '@/components/ui/Display'

/**
 * "O que mudou?" — plan version history, newest first. Every change carries
 * its reason: nothing changes without explanation.
 */

function authorLabel(v: MealPlanVersion): string {
  if (v.author === 'ai') return 'Gerado pela IA'
  return v.reviewedByName ?? 'Equipe de cuidado'
}

export function PlanVersionHistory({ versions }: { versions: MealPlanVersion[] }) {
  const sorted = [...versions].sort((a, b) => b.version - a.version)
  const [openReasonId, setOpenReasonId] = useState<string | null>(null)

  return (
    <div className="space-y-3">
      {sorted.map((v, idx) => {
        const isLatest = idx === 0
        const reasonOpen = openReasonId === v.id
        return (
          <Card
            key={v.id}
            className={cn('p-4', isLatest && 'border-brand-200 ring-1 ring-brand-200')}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg bg-ink-900 px-2 py-0.5 text-[11px] font-extrabold text-white">
                v{v.version}
              </span>
              <PlanStatusBadge status={v.status} />
              {isLatest && (
                <Chip tone="brand">
                  Plano atualizado · {relativeLabel(v.createdAt.slice(0, 10))}
                </Chip>
              )}
            </div>
            <p className="mt-2 text-xs text-ink-400">
              {formatDateTime(v.createdAt)} · {authorLabel(v)}
            </p>

            <ul className="mt-2.5 space-y-1.5">
              {v.changeSummary.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-700">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand-400" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>

            {v.changeReason && (
              <div className="mt-3">
                <button
                  onClick={() => setOpenReasonId(reasonOpen ? null : v.id)}
                  aria-expanded={reasonOpen}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                >
                  Por que mudou?
                  <ChevronDown
                    className={cn('size-3.5 transition-transform', reasonOpen && 'rotate-180')}
                    aria-hidden
                  />
                </button>
                {reasonOpen && (
                  <p className="mt-2 animate-fade-in rounded-xl bg-sage-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-700">
                    {v.changeReason}
                  </p>
                )}
              </div>
            )}
          </Card>
        )
      })}
    </div>
  )
}
