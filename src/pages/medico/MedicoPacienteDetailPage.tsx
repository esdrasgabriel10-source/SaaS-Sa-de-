import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRightLeft, MessageSquare } from 'lucide-react'
import { useDb } from '@/state/store'
import { getAppetiteSeries, getPatientState } from '@/state/selectors'
import { countHairMentions } from '@/services/ai'
import { slotLabel } from '@/domain/engine/patientState'
import { formatDateTime, formatShort, relativeLabel } from '@/lib/dates'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Feedback'
import { Avatar, SectionTitle } from '@/components/ui/Display'
import { LevelDots } from '@/components/charts/TrendCharts'
import { NutriNoteCard } from '@/components/medico/NutriNoteCard'
import {
  APPETITE_MODE_LABEL,
  APPETITE_TREND_LABEL,
  hasHandoffNote,
  symptomFrequency7d,
} from '@/components/medico/labels'

const APPETITE_LEVELS = ['Muito baixo', 'Baixo', 'Normal', 'Alto']

const TIMELINE_EMOJI: Record<string, string> = {
  tratamento: '🩺',
  plano: '🗒️',
  checkin: '✅',
  sintoma: '🌡️',
  revisao: '🔎',
  cabelo: '💇‍♀️',
  meta: '🎯',
  relatorio: '📈',
  apetite: '🍽️',
  mensagem: '💬',
}

/**
 * Clinical Snapshot — the physician's concise view of one patient.
 * Everything is descriptive and sourced from live data; no dosing anywhere.
 */
export default function MedicoPacienteDetailPage() {
  const { id } = useParams()
  const db = useDb()
  const navigate = useNavigate()

  const isAna = id === 'p-ana'

  const state = useMemo(() => getPatientState(db), [db])
  const appetiteSeries = useMemo(() => getAppetiteSeries(db), [db])
  const symptoms = useMemo(() => symptomFrequency7d(db.checkIns), [db.checkIns])
  const hairMentions = useMemo(() => countHairMentions(db), [db])
  const handoffExists = useMemo(() => hasHandoffNote(db), [db])

  const latestRevision = useMemo(
    () =>
      [...db.notes]
        .filter((n) => n.kind === 'revisao')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0],
    [db.notes],
  )

  const recentNotes = useMemo(
    () => [...db.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3),
    [db.notes],
  )

  const patientQuestions = useMemo(
    () =>
      db.messages
        .filter((m) => m.threadId === 'th-medico' && m.senderRole === 'patient')
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt))
        .slice(-3),
    [db.messages],
  )

  const recentTimeline = useMemo(
    () =>
      [...db.timeline]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6),
    [db.timeline],
  )

  const summaryBullets = useMemo(() => {
    const bullets: string[] = []
    bullets.push(
      `Apetite ${APPETITE_MODE_LABEL[state.appetiteMode]} nos últimos dias, ${APPETITE_TREND_LABEL[state.appetiteTrend]}.`,
    )
    if (symptoms.length > 0) {
      bullets.push(
        `Desconfortos na última semana: ${symptoms.map((s) => `${s.label} ×${s.count}`).join(', ')}.`,
      )
    } else {
      bullets.push('Sem desconfortos relatados na última semana.')
    }
    const proteinTxt =
      state.proteinConsistency === 'boa'
        ? 'Proteína presente de forma consistente nas refeições'
        : state.proteinConsistency === 'moderada'
          ? 'Proteína presente na maior parte das refeições'
          : 'Proteína aparecendo pouco nas refeições registradas'
    const hydrationTxt =
      state.hydration === 'boa'
        ? 'hidratação dentro da meta combinada'
        : state.hydration === 'razoavel'
          ? 'hidratação um pouco abaixo da meta'
          : 'hidratação bem abaixo da meta'
    bullets.push(`${proteinTxt}; ${hydrationTxt}.`)
    if (state.hardestSlot) {
      bullets.push(
        `Refeição mais difícil no período: ${slotLabel(state.hardestSlot)}${
          state.bestSlot && state.bestSlot !== state.hardestSlot
            ? `; melhor momento do dia: ${slotLabel(state.bestSlot)}`
            : ''
        }.`,
      )
    }
    if (hairMentions > 0) {
      bullets.push(
        `Queda de cabelo: aumento percebido em ${hairMentions} check-in${hairMentions > 1 ? 's' : ''} nas últimas 2 semanas.`,
      )
    }
    if (latestRevision) {
      bullets.push(
        `Última revisão nutricional (${formatShort(latestRevision.createdAt.slice(0, 10))}): "${latestRevision.body}"`,
      )
    }
    return bullets.slice(0, 6)
  }, [state, symptoms, hairMentions, latestRevision])

  if (!isAna) {
    return (
      <div className="mx-auto max-w-xl animate-fade-up py-8">
        <EmptyState
          emoji="🩺"
          title="Paciente demonstrativo"
          description="Neste protótipo, apenas o prontuário de Ana Martins é interativo. Os demais pacientes são ilustrativos."
          action={
            <Button variant="secondary" size="sm" onClick={() => navigate('/medico/pacientes')}>
              <ArrowLeft className="size-4" aria-hidden /> Voltar para pacientes
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        to="/medico/pacientes"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition-colors hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden /> Pacientes
      </Link>

      {/* Header */}
      <header className="animate-fade-up">
        <div className="flex items-start gap-4">
          <Avatar
            name={db.profile.name}
            hue={db.users.find((u) => u.role === 'patient')?.avatarHue ?? 174}
            size="lg"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">
                {db.profile.name}
              </h1>
              <span className="text-sm text-ink-400">{db.profile.age} anos</span>
            </div>
            <p className="mt-1 text-sm text-ink-500">
              {db.profile.treatment.treatmentLabel} · desde{' '}
              {formatShort(db.profile.treatment.startedAt)}
            </p>
            {db.profile.treatment.supervised && (
              <Chip tone="brand" className="mt-2">
                Em acompanhamento com você
              </Chip>
            )}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => navigate('/medico/mensagens')}>
            <MessageSquare className="size-4" aria-hidden /> Responder à paciente
          </Button>
          {handoffExists && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                document
                  .getElementById('notas-nutricionista')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            >
              <ArrowRightLeft className="size-4" aria-hidden /> Ver handoff completo
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] *:min-w-0">
        {/* Main column */}
        <div className="space-y-6">
          {/* Structured summary */}
          <section className="animate-fade-up">
            <Card tone="brand" className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
                  Resumo desde a última revisão
                </p>
                {latestRevision && (
                  <span className="text-[11px] font-semibold text-ink-400">
                    Revisão em {formatShort(latestRevision.createdAt.slice(0, 10))}
                  </span>
                )}
              </div>
              <ul className="mt-3 space-y-2.5">
                {summaryBullets.map((b, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-ink-700">
                    <span
                      className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand-500"
                      aria-hidden
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3.5 text-xs text-ink-400">
                Composto automaticamente a partir dos registros da paciente. Estimativas, não
                diagnósticos.
              </p>
            </Card>
          </section>

          {/* Appetite chart */}
          <section className="space-y-3 animate-fade-up">
            <SectionTitle>Apetite (14 dias)</SectionTitle>
            <Card className="p-5">
              <LevelDots
                data={appetiteSeries}
                levels={APPETITE_LEVELS}
                ariaLabel="Níveis de apetite relatados nos últimos 14 dias"
              />
              <p className="mt-3 text-xs text-ink-400">
                Cada ponto é um check-in diário da paciente. Dias sem ponto não tiveram registro.
              </p>
            </Card>
          </section>

          {/* Symptoms */}
          <section className="space-y-3 animate-fade-up">
            <SectionTitle>Sintomas relatados</SectionTitle>
            <Card className="p-5">
              {symptoms.length > 0 ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {symptoms.map((s) => (
                      <Chip key={s.symptom} tone="warm">
                        {s.label} ×{s.count}
                      </Chip>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-ink-400">
                    Frequência nos check-ins dos últimos 7 dias.
                  </p>
                </>
              ) : (
                <p className="text-sm text-ink-500">
                  Sem desconfortos relatados na última semana.
                </p>
              )}
            </Card>
          </section>

          {/* Patient questions */}
          <section className="space-y-3 animate-fade-up">
            <SectionTitle
              action={
                <Link
                  to="/medico/mensagens"
                  className="text-xs font-bold text-brand-700 hover:underline"
                >
                  Abrir conversa
                </Link>
              }
            >
              Perguntas da paciente
            </SectionTitle>
            {patientQuestions.length > 0 ? (
              <div className="space-y-2">
                {patientQuestions.map((m) => (
                  <Card key={m.id} className="p-4">
                    <p className="text-sm leading-relaxed text-ink-700">“{m.body}”</p>
                    <p className="mt-1.5 text-[11px] text-ink-400">{formatDateTime(m.sentAt)}</p>
                  </Card>
                ))}
              </div>
            ) : (
              <Card tone="sage" className="p-4">
                <p className="text-sm text-ink-500">
                  Ana não enviou perguntas diretas recentemente. Quando enviar, elas aparecem aqui.
                </p>
              </Card>
            )}
          </section>
        </div>

        {/* Side column */}
        <aside className="space-y-6">
          {/* Nutritionist notes */}
          <section id="notas-nutricionista" className="scroll-mt-24 space-y-3 animate-fade-up">
            <SectionTitle>Notas da nutricionista</SectionTitle>
            {recentNotes.length > 0 ? (
              <div className="space-y-2">
                {recentNotes.map((note) => (
                  <NutriNoteCard key={note.id} note={note} />
                ))}
              </div>
            ) : (
              <Card tone="sage" className="p-4">
                <p className="text-sm text-ink-500">Nenhuma nota registrada até agora.</p>
              </Card>
            )}
          </section>

          {/* Recent timeline */}
          <section className="space-y-3 animate-fade-up">
            <SectionTitle>Linha do tempo recente</SectionTitle>
            <Card className="divide-y divide-sage-100 p-1.5">
              {recentTimeline.map((ev) => (
                <div key={ev.id} className="flex items-start gap-3 px-2.5 py-2.5">
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sage-50 text-sm"
                    aria-hidden
                  >
                    {TIMELINE_EMOJI[ev.kind] ?? '•'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold leading-snug text-ink-900">
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-ink-400">{relativeLabel(ev.date)}</p>
                  </div>
                </div>
              ))}
            </Card>
          </section>
        </aside>
      </div>
    </div>
  )
}
