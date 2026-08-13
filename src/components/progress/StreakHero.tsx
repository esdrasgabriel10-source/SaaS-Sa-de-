import { Flame } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { weekdayName } from '@/lib/dates'

/**
 * Streak reinforcement hero — rewards consistency of care (check-ins and
 * meal logs), never outcomes. No weight, no numbers to "beat".
 */

export interface StreakDay {
  date: string
  active: boolean
}

export function StreakHero({
  streak,
  days,
  todayActive,
}: {
  streak: number
  days: StreakDay[]
  todayActive: boolean
}) {
  const activeCount = days.filter((d) => d.active).length

  return (
    <Card tone="brand" className="animate-fade-up p-5">
      {streak > 0 ? (
        <>
          <div className="flex items-center gap-1.5 text-brand-700">
            <Flame className="size-4" aria-hidden />
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em]">Sua sequência</p>
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink-900">
            {streak} {streak === 1 ? 'dia' : 'dias'} cuidando da sua rotina
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-700">
            {todayActive
              ? 'E hoje já entrou na conta também. Consistência vale mais que perfeição.'
              : 'Um registro simples hoje mantém a sequência viva — no seu ritmo.'}
          </p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-1.5 text-brand-700">
            <Flame className="size-4" aria-hidden />
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em]">Um dia de cada vez</p>
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink-900">
            Que tal começar hoje?
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-700">
            Registrar uma refeição ou fazer um check-in já conta como cuidado. Sem metas
            impossíveis — um dia de cada vez.
          </p>
        </>
      )}

      <div
        className="mt-4"
        role="img"
        aria-label={`${activeCount} de 7 dias com registros na última semana`}
      >
        <div className="flex items-center gap-1.5">
          {days.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <span
                aria-hidden
                className={cn(
                  'h-2.5 w-full rounded-full transition-colors',
                  d.active ? 'bg-brand-500' : 'border border-brand-200 bg-white/70',
                )}
              />
              <span aria-hidden className="text-[10px] font-semibold text-ink-400">
                {weekdayName(d.date).slice(0, 3)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}
