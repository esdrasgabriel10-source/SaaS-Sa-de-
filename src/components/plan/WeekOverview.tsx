import type { PlannedMeal } from '@/domain/types'
import { daysAgoISO, formatShort, weekdayName } from '@/lib/dates'
import { Card } from '@/components/ui/Card'
import { EFFORT_RANK } from './labels'

/**
 * Light 7-day overview: a rhythm guide (one focus per day derived from the
 * plan's meal efforts and the patient's routine), never 7 rigid full plans.
 */

interface DayFocus {
  iso: string
  weekday: string
  emoji: string
  label: string
  hint: string
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function buildWeek(meals: PlannedMeal[], eatsOutPattern: string[]): DayFocus[] {
  const byEffort = [...meals].sort((a, b) => EFFORT_RANK[a.effort] - EFFORT_RANK[b.effort])
  const lightest = byEffort[0]
  const heaviest = byEffort[byEffort.length - 1]

  return Array.from({ length: 7 }, (_, i) => {
    const iso = daysAgoISO(-i)
    const weekday = weekdayName(iso)
    const eatsOut = eatsOutPattern.some((p) => p.toLowerCase().includes(weekday))
    const weekend = weekday === 'sábado' || weekday === 'domingo'

    if (i === 0) {
      return {
        iso,
        weekday,
        emoji: '📍',
        label: 'Hoje',
        hint: 'Seu plano completo do dia está na aba Hoje.',
      }
    }
    if (eatsOut) {
      return {
        iso,
        weekday,
        emoji: '🍽️',
        label: 'Almoço fora',
        hint: 'Dia de escolhas tranquilas no restaurante — o modo restaurante ajuda.',
      }
    }
    if (weekend) {
      return {
        iso,
        weekday,
        emoji: '🍲',
        label: 'Cozinha com calma',
        hint: heaviest
          ? `Bom momento para preparos como ${heaviest.title.toLowerCase()}.`
          : 'Bom momento para os preparos mais completos do plano.',
      }
    }
    return {
      iso,
      weekday,
      emoji: '⚡',
      label: 'Dia prático',
      hint: lightest
        ? `Prioridade em formatos rápidos, como ${lightest.title.toLowerCase()}.`
        : 'Prioridade em formatos rápidos e fáceis de montar.',
    }
  })
}

export function WeekOverview({
  meals,
  eatsOutPattern,
}: {
  meals: PlannedMeal[]
  eatsOutPattern: string[]
}) {
  const week = buildWeek(meals, eatsOutPattern)

  return (
    <div className="space-y-3">
      <div className="grid gap-2">
        {week.map((day, i) => (
          <Card
            key={day.iso}
            className="flex items-center gap-3.5 p-3.5 animate-fade-up"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-xl2 bg-gradient-to-br from-brand-50 to-sage-100 text-lg"
              aria-hidden
            >
              {day.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                {capitalize(day.weekday)} · {formatShort(day.iso)}
              </p>
              <p className="text-sm font-bold text-ink-900">{day.label}</p>
              <p className="text-xs leading-relaxed text-ink-500">{day.hint}</p>
            </div>
          </Card>
        ))}
      </div>
      <Card tone="sage" className="p-4">
        <p className="text-[13px] leading-relaxed text-ink-700">
          O plano da semana não é fixo: cada dia se ajusta ao seu check-in e ao seu apetite real.
          Os focos acima são um guia de ritmo, não uma obrigação.
        </p>
      </Card>
    </div>
  )
}
