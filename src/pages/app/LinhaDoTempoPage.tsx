import { useMemo } from 'react'
import type { TimelineEvent, TimelineKind } from '@/domain/types'
import { useDb } from '@/state/store'
import { diffDays, formatShort, relativeLabel, todayISO } from '@/lib/dates'
import { PageHeader, SectionTitle } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'

/**
 * Linha do tempo — the unified longitudinal story of the care journey:
 * treatment context, plans, reviews, signals and wins in one clean thread,
 * grouped by month, newest first.
 */

const KIND_META: Record<TimelineKind, { emoji: string; label: string }> = {
  tratamento: { emoji: '🩺', label: 'Tratamento' },
  plano: { emoji: '📋', label: 'Plano' },
  checkin: { emoji: '✅', label: 'Check-in' },
  sintoma: { emoji: '🌡️', label: 'Sintoma' },
  revisao: { emoji: '✔️', label: 'Revisão' },
  cabelo: { emoji: '💇‍♀️', label: 'Cabelo' },
  meta: { emoji: '🎯', label: 'Meta' },
  relatorio: { emoji: '📊', label: 'Resumo' },
  apetite: { emoji: '🍽️', label: 'Apetite' },
  mensagem: { emoji: '💬', label: 'Mensagem' },
}

function monthLabel(monthKey: string): string {
  const d = new Date(`${monthKey}-15T12:00:00`)
  const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function dateLabel(iso: string): string {
  // recent events read as relative; older ones as short dates
  return diffDays(iso, todayISO()) < 14 ? relativeLabel(iso) : formatShort(iso)
}

export default function LinhaDoTempoPage() {
  const db = useDb()

  const months = useMemo(() => {
    const sorted = [...db.timeline].sort((a, b) => b.date.localeCompare(a.date))
    const groups = new Map<string, TimelineEvent[]>()
    for (const event of sorted) {
      const key = event.date.slice(0, 7)
      const list = groups.get(key)
      if (list) list.push(event)
      else groups.set(key, [event])
    }
    return Array.from(groups.entries())
  }, [db.timeline])

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <PageHeader
        title="Sua linha do tempo"
        subtitle="A história do seu cuidado, do início até hoje — planos, sinais e conquistas em um só lugar."
      />

      {months.length === 0 ? (
        <EmptyState
          className="mt-6"
          emoji="🕰️"
          title="Sua história começa agora"
          description="Conforme você registra refeições e check-ins, os momentos importantes vão aparecendo aqui."
        />
      ) : (
        <div className="mt-7 space-y-8">
          {months.map(([monthKey, events]) => (
            <section key={monthKey} aria-label={monthLabel(monthKey)}>
              <SectionTitle>{monthLabel(monthKey)}</SectionTitle>
              <ol className="relative ml-4 mt-4 space-y-6 border-l-2 border-sage-200 pl-7">
                {events.map((event, i) => {
                  const meta = KIND_META[event.kind]
                  return (
                    <li
                      key={event.id}
                      className="relative animate-fade-up"
                      style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                    >
                      <span
                        aria-label={meta.label}
                        role="img"
                        className="absolute top-0 -left-[45px] flex size-8 items-center justify-center rounded-full border border-sage-200 bg-white text-sm shadow-soft"
                      >
                        {meta.emoji}
                      </span>
                      <p className="pt-0.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                        {dateLabel(event.date)} · {meta.label}
                      </p>
                      <h3 className="mt-0.5 text-[15px] font-bold leading-snug text-ink-900">
                        {event.title}
                      </h3>
                      {event.description && (
                        <p className="mt-1 text-sm leading-relaxed text-ink-500">
                          {event.description}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </div>
      )}

      <p className="mt-8 px-1 text-xs text-ink-400">
        Cada momento aqui vem dos seus registros e das ações da sua equipe — nada é inventado,
        e nada muda sem explicação.
      </p>
    </div>
  )
}
