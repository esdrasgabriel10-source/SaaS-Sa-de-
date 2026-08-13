import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  MessageSquare,
  NotebookPen,
  Stethoscope,
} from 'lucide-react'
import type { TimelineKind } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import {
  getAppetiteSeries,
  getCompletionSeries,
  getHairObservations,
  getHydrationSeries,
  getPatientState,
  getReviewPriority,
  getSignals,
} from '@/state/selectors'
import { EXTRA_PATIENTS } from '@/data/proPatients'
import { slotLabel } from '@/domain/engine/patientState'
import { formatDateTime, formatShort, relativeLabel } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Avatar, PriorityBadge, SectionTitle } from '@/components/ui/Display'
import { Textarea } from '@/components/ui/Form'
import { EmptyState } from '@/components/ui/Feedback'
import { LevelDots, RatioBars, StatTile } from '@/components/charts/TrendCharts'
import { AISummaryCard } from '@/components/pro/AISummaryCard'
import { MealReviewCard } from '@/components/pro/MealReviewCard'
import { HAIR_LABEL } from '@/components/pro/labels'

const NOTE_KIND_LABEL = { nota: 'Nota', revisao: 'Revisão', handoff: 'Handoff' } as const

const TIMELINE_EMOJI: Record<TimelineKind, string> = {
  tratamento: '🩺',
  plano: '📋',
  checkin: '✅',
  sintoma: '🌡️',
  revisao: '👩‍⚕️',
  cabelo: '💇‍♀️',
  meta: '🎯',
  relatorio: '📈',
  apetite: '🍽️',
  mensagem: '💬',
}

/** Professional patient page — full view for Ana, read-only summary for demo patients. */
export default function ProPacienteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const db = useDb()

  if (id !== db.profile.id) {
    return <DemoPatientSummary id={id} />
  }
  return <AnaDetail />
}

// ---------------------------------------------------------------------------
// Display-only patients
// ---------------------------------------------------------------------------

function DemoPatientSummary({ id }: { id?: string }) {
  const patient = EXTRA_PATIENTS.find((p) => p.id === id)

  if (!patient) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          emoji="🤔"
          title="Paciente não encontrado"
          description="O link pode estar desatualizado. Volte para a lista de pacientes."
          action={
            <Link
              to="/pro/pacientes"
              className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:border-brand-400 hover:bg-brand-50"
            >
              Voltar para pacientes
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to="/pro/pacientes"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden /> Pacientes
      </Link>

      <Card className="mt-4 p-6 animate-fade-up">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={patient.name} hue={patient.avatarHue} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold tracking-tight text-ink-900">{patient.name}</h1>
            <p className="text-sm text-ink-500">
              {patient.age} anos · {patient.treatmentLabel}
            </p>
          </div>
          <PriorityBadge priority={patient.priority} />
        </div>
      </Card>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 animate-fade-up">
        <StatTile label="Adesão nos últimos 7 dias" value={`${patient.adherence7d}%`} />
        <StatTile
          label="Último check-in"
          value={patient.lastCheckIn.charAt(0).toUpperCase() + patient.lastCheckIn.slice(1)}
        />
      </div>

      <div className="mt-4 space-y-3 animate-fade-up">
        <Card className="p-5">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">
            Por que está na fila
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{patient.priorityWhy}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">
            Apetite e rotina
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{patient.appetiteNote}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">
            Destaque recente
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{patient.highlight}</p>
        </Card>
      </div>

      <Card tone="sage" className="mt-4 flex flex-wrap items-center justify-between gap-3 p-5 animate-fade-up">
        <p className="text-sm text-ink-700">
          Paciente demonstrativo — abra Ana Martins para a experiência completa.
        </p>
        <Link
          to="/pro/pacientes/p-ana"
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-white px-3.5 py-2 text-sm font-semibold text-brand-700 transition-colors hover:border-brand-400 hover:bg-brand-50"
        >
          Abrir Ana Martins <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Ana — the full professional view
// ---------------------------------------------------------------------------

function AnaDetail() {
  const db = useDb()
  const navigate = useNavigate()
  const addProfessionalNote = useAppStore((s) => s.addProfessionalNote)

  const state = useMemo(() => getPatientState(db), [db])
  const priority = useMemo(() => getReviewPriority(db), [db])
  const signals = useMemo(() => getSignals(db), [db])
  const appetiteSeries = useMemo(() => getAppetiteSeries(db), [db])
  const completionSeries = useMemo(() => getCompletionSeries(db), [db])
  const hydrationSeries = useMemo(() => getHydrationSeries(db), [db])
  const hairObservations = useMemo(() => getHairObservations(db), [db])

  const recentLogs = useMemo(
    () => [...db.mealLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10),
    [db.mealLogs],
  )
  const notes = useMemo(
    () => [...db.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.notes],
  )
  const timeline = useMemo(
    () => [...db.timeline].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8),
    [db.timeline],
  )

  const [expandedSignal, setExpandedSignal] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState('')

  const submitNote = () => {
    const body = noteDraft.trim()
    if (!body) return
    addProfessionalNote(body, 'nota')
    setNoteDraft('')
  }

  const { profile } = db
  const patientHue = db.users.find((u) => u.role === 'patient')?.avatarHue ?? 174

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        to="/pro/pacientes"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden /> Pacientes
      </Link>

      {/* Header */}
      <Card className="mt-4 p-6 animate-fade-up">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={profile.name} hue={patientHue} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-extrabold tracking-tight text-ink-900">{profile.name}</h1>
              <span className="text-sm text-ink-400">{profile.age} anos</span>
              <PriorityBadge priority={priority} />
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink-500">
              <Stethoscope className="size-4 text-ink-300" aria-hidden />
              {profile.treatment.treatmentLabel} · desde {formatShort(profile.treatment.startedAt)}
              {profile.treatment.physicianName && ` · ${profile.treatment.physicianName}`}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.goals.map((goal) => (
                <Chip key={goal} tone="sage" className="capitalize">
                  {goal}
                </Chip>
              ))}
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate('/pro/planos')}>
              <NotebookPen className="size-4" aria-hidden /> Revisar plano
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/pro/mensagens')}>
              <MessageSquare className="size-4" aria-hidden /> Mensagens
            </Button>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-8 lg:grid-cols-3 *:min-w-0">
        <div className="space-y-8 lg:col-span-2">
          {/* AI summary */}
          <section className="animate-fade-up">
            <AISummaryCard />
          </section>

          {/* Attention signals */}
          <section className="space-y-3">
            <SectionTitle>Sinais de atenção</SectionTitle>
            {signals.length === 0 ? (
              <Card tone="sage" className="p-4">
                <p className="text-sm text-ink-700">
                  Nenhum sinal ativo no momento — a rotina recente está consistente.
                </p>
              </Card>
            ) : (
              signals.map((signal) => {
                const open = expandedSignal === signal.id
                return (
                  <Card key={signal.id} tone="warm" className="overflow-hidden">
                    <button
                      onClick={() => setExpandedSignal(open ? null : signal.id)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left"
                    >
                      <p className="text-sm font-bold text-ink-900">{signal.title}</p>
                      <span className="flex items-center gap-1 text-xs font-semibold text-warm-700">
                        Por quê?
                        <ChevronDown
                          className={cn('size-4 transition-transform', open && 'rotate-180')}
                          aria-hidden
                        />
                      </span>
                    </button>
                    {open && (
                      <div className="border-t border-warm-100 px-4 py-3 animate-fade-in">
                        <p className="text-sm leading-relaxed text-ink-700">{signal.why}</p>
                        <p className="mt-2 text-[11px] text-ink-400">
                          Sinal baseado em regras explicáveis — não é um diagnóstico.
                        </p>
                      </div>
                    )}
                  </Card>
                )
              })
            )}
          </section>

          {/* Meal review gallery */}
          <section className="space-y-3">
            <SectionTitle>Revisão de refeições · últimos registros</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              {recentLogs.map((log) => (
                <MealReviewCard key={log.id} log={log} />
              ))}
            </div>
          </section>

          {/* Professional notes */}
          <section className="space-y-3">
            <SectionTitle>Notas profissionais</SectionTitle>
            <Card className="p-4">
              <label htmlFor="pro-note" className="text-sm font-semibold text-ink-700">
                Nova nota
              </label>
              <Textarea
                id="pro-note"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Registre observações do acompanhamento — visível só para a equipe."
                className="mt-2 min-h-20"
              />
              <div className="mt-2 flex justify-end">
                <Button size="sm" onClick={submitNote} disabled={!noteDraft.trim()}>
                  Adicionar nota
                </Button>
              </div>
            </Card>
            {notes.map((note) => (
              <Card key={note.id} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-ink-900">{note.authorName}</p>
                  <Chip tone={note.kind === 'handoff' ? 'warm' : note.kind === 'revisao' ? 'brand' : 'sage'}>
                    {NOTE_KIND_LABEL[note.kind]}
                  </Chip>
                  <span className="ml-auto text-[11px] text-ink-400">
                    {formatDateTime(note.createdAt)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-700">
                  {note.body}
                </p>
              </Card>
            ))}
          </section>
        </div>

        {/* Right rail: trends, hair, timeline */}
        <div className="space-y-8">
          <section className="space-y-3">
            <SectionTitle>Tendências · 14 dias</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <StatTile label="Adesão 7d" value={`${state.adherence7d}%`} hint="Refeições registradas" />
              <StatTile label="Check-ins 7d" value={`${state.checkInsLast7d}/7`} hint="Dias com check-in" />
            </div>
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Apetite</p>
              <div className="mt-3">
                <LevelDots
                  data={appetiteSeries}
                  levels={['Muito baixo', 'Baixo', 'Normal', 'Alto']}
                  ariaLabel="Apetite relatado nos últimos 14 dias"
                />
              </div>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-400">
                Refeições completadas
              </p>
              <div className="mt-3">
                <RatioBars
                  data={completionSeries}
                  ariaLabel="Conclusão média das refeições nos últimos 14 dias"
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                />
              </div>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Hidratação</p>
              <div className="mt-3">
                <RatioBars
                  data={hydrationSeries}
                  ariaLabel="Hidratação em relação à meta nos últimos 14 dias"
                  formatValue={(v) => `${Math.round(v * 100)}% da meta`}
                />
              </div>
            </Card>
            {state.hardestSlot && (
              <p className="text-xs text-ink-400">
                Refeição mais desafiadora no período: {slotLabel(state.hardestSlot).toLowerCase()}.
              </p>
            )}
          </section>

          {/* Hair & wellbeing */}
          {profile.hairConcern && (
            <section className="space-y-3">
              <SectionTitle>Cabelo &amp; bem-estar</SectionTitle>
              {hairObservations.length === 0 ? (
                <Card tone="sage" className="p-4">
                  <p className="text-sm text-ink-700">Nenhuma observação registrada até agora.</p>
                </Card>
              ) : (
                <Card className="divide-y divide-sage-100">
                  {[...hairObservations].reverse().map((obs) => (
                    <div key={obs.date} className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-ink-900">
                          {HAIR_LABEL[obs.observation]}
                        </p>
                        <span className="text-[11px] text-ink-400">{relativeLabel(obs.date)}</span>
                      </div>
                      {obs.note && <p className="mt-1 text-xs italic text-ink-500">“{obs.note}”</p>}
                    </div>
                  ))}
                </Card>
              )}
              <p className="text-xs text-ink-400">
                Observações relatadas pela paciente — acompanhe e sinalize ao médico se necessário.
              </p>
            </section>
          )}

          {/* Timeline */}
          <section className="space-y-3">
            <SectionTitle>Linha do tempo</SectionTitle>
            <Card className="divide-y divide-sage-100">
              {timeline.map((event) => (
                <div key={event.id} className="flex items-start gap-3 p-3.5">
                  <span className="mt-0.5 text-base" aria-hidden>
                    {TIMELINE_EMOJI[event.kind]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-ink-900">{event.title}</p>
                    {event.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-500">{event.description}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-ink-400">
                    {relativeLabel(event.date)}
                  </span>
                </div>
              ))}
            </Card>
          </section>
        </div>
      </div>
    </div>
  )
}
