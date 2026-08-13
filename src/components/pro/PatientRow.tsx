import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Avatar, PriorityBadge } from '@/components/ui/Display'
import { Chip } from '@/components/ui/Chip'
import type { QueueRow } from './queue'

/**
 * Patient list row shared by the overview queue preview, the patient list and
 * the full review queue. Always links to the patient detail page.
 */
export function PatientRow({
  row,
  showWhy = false,
  className,
}: {
  row: QueueRow
  showWhy?: boolean
  className?: string
}) {
  return (
    <Link
      to={`/pro/pacientes/${row.id}`}
      className={cn(
        'block rounded-xl2 border border-sage-200/70 bg-white p-4 shadow-soft transition-all hover:border-brand-300 hover:shadow-lift',
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <Avatar name={row.name} hue={row.avatarHue} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="truncate text-sm font-bold text-ink-900">{row.name}</p>
            <span className="text-xs text-ink-400">{row.age} anos</span>
            {!row.interactive && (
              <Chip tone="plain" className="hidden sm:inline-flex">
                Demonstrativo
              </Chip>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-500">{row.treatmentLabel}</p>
        </div>
        <div className="hidden shrink-0 text-right md:block">
          <p className="text-sm font-bold text-ink-900">{row.adherence7d}%</p>
          <p className="text-[11px] text-ink-400">adesão 7d</p>
        </div>
        <div className="hidden w-24 shrink-0 text-right lg:block">
          <p className="truncate text-sm font-semibold text-ink-700">{row.lastCheckIn}</p>
          <p className="text-[11px] text-ink-400">último check-in</p>
        </div>
        <PriorityBadge priority={row.priority} />
        <ChevronRight className="size-4 shrink-0 text-ink-300" aria-hidden />
      </div>
      {showWhy && (
        <ul className="mt-2.5 space-y-1 border-t border-sage-100 pt-2.5">
          {row.whys.map((why) => (
            <li key={why} className="flex gap-1.5 text-xs leading-relaxed text-ink-500">
              <span aria-hidden className="mt-1.5 size-1 shrink-0 rounded-full bg-ink-300" />
              {why}
            </li>
          ))}
        </ul>
      )}
    </Link>
  )
}
