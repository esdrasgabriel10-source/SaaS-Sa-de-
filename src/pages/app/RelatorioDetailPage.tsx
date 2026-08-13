import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, MessageCircle, Share2 } from 'lucide-react'
import { useAppStore, useDb } from '@/state/store'
import { formatShort } from '@/lib/dates'
import { brand } from '@/config/brand'
import { TrendChip } from '@/components/charts/TrendCharts'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { SectionTitle } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'

/**
 * Relatório da semana — an editorial reading of the week. Opens marked as
 * seen; can be shared with the care team as an attachment in the chat.
 */
export default function RelatorioDetailPage() {
  const { id } = useParams<{ id: string }>()
  const db = useDb()
  const navigate = useNavigate()
  const markReportSeen = useAppStore((s) => s.markReportSeen)
  const shareReportWithProfessional = useAppStore((s) => s.shareReportWithProfessional)

  const report = db.reports.find((r) => r.id === id)
  const nutritionist = db.users.find((u) => u.role === 'nutritionist')

  useEffect(() => {
    if (report) markReportSeen(report.id)
  }, [report, markReportSeen])

  if (!report) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
        <EmptyState
          emoji="🔎"
          title="Resumo não encontrado"
          description="Esse resumo não existe ou ainda não foi gerado neste protótipo."
          action={
            <Button variant="secondary" onClick={() => navigate('/app/relatorios')}>
              Ver todos os resumos
            </Button>
          }
        />
      </div>
    )
  }

  const trendSections = [report.appetite, report.eating, report.hydration, report.consistency]

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <Link
        to="/app/relatorios"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Todos os resumos
      </Link>

      <header className="mt-3 animate-fade-up">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">
          {formatShort(report.weekStart)} – {formatShort(report.weekEnd)}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink-900">
            {report.title}
          </h1>
          {report.sharedWithProfessional && (
            <Chip tone="brand">
              <Check className="size-3" aria-hidden />
              Compartilhado
            </Chip>
          )}
        </div>
      </header>

      {/* Resumo — big editorial quote */}
      <Card tone="brand" className="mt-5 animate-fade-up p-6">
        <span aria-hidden className="block text-4xl font-extrabold leading-none text-brand-300">
          “
        </span>
        <p className="mt-1 text-xl font-bold leading-snug tracking-tight text-ink-900 text-balance">
          {report.summary}
        </p>
      </Card>

      {/* Trends */}
      <div className="mt-7 space-y-3">
        <SectionTitle>Como foi a semana</SectionTitle>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {trendSections.map((section) => (
            <Card key={section.label} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink-900">{section.label}</p>
                <TrendChip trend={section.trend} />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{section.note}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Bem-estar */}
      {report.wellbeing.length > 0 && (
        <div className="mt-7 space-y-3">
          <SectionTitle>Bem-estar</SectionTitle>
          <Card className="p-4">
            <ul className="space-y-2">
              {report.wellbeing.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-700">
                  <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-400" />
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {/* Cabelo */}
      {report.hair && (
        <div className="mt-7 space-y-3">
          <SectionTitle>Cabelo</SectionTitle>
          <Card className="p-4">
            <div className="flex items-start gap-3">
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sage-50 text-base">
                💇‍♀️
              </span>
              <div className="min-w-0">
                <p className="text-sm leading-relaxed text-ink-700">{report.hair}</p>
                <Link
                  to="/app/cabelo"
                  className="mt-2 inline-block text-xs font-bold text-brand-700 hover:underline"
                >
                  Ver acompanhamento completo
                </Link>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Vitórias */}
      {report.wins.length > 0 && (
        <div className="mt-7 space-y-3">
          <SectionTitle>Vitórias da semana</SectionTitle>
          {report.wins.map((win, i) => (
            <Card
              key={win}
              tone="sage"
              className="flex animate-fade-up items-start gap-3 p-4"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span aria-hidden className="text-lg leading-6">
                ✅
              </span>
              <p className="text-sm font-semibold leading-relaxed text-ink-900">{win}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Atenção — max 2, warm tone */}
      {report.attention.length > 0 && (
        <div className="mt-7 space-y-3">
          <SectionTitle>Pontos de atenção</SectionTitle>
          {report.attention.slice(0, 2).map((item) => (
            <Card key={item} tone="warm" className="p-4">
              <p className="text-sm leading-relaxed text-ink-700">{item}</p>
            </Card>
          ))}
          <p className="px-1 text-xs text-ink-400">
            Nada aqui é diagnóstico — são padrões que vale revisar com a sua equipe.
          </p>
        </div>
      )}

      {/* Próximo foco */}
      <div className="mt-7 space-y-3">
        <SectionTitle>Próximo foco</SectionTitle>
        <Card tone="brand" className="p-5">
          <div className="flex items-start gap-3">
            <span aria-hidden className="text-xl leading-7">
              🎯
            </span>
            <p className="text-lg font-extrabold leading-snug tracking-tight text-ink-900">
              {report.nextFocus}
            </p>
          </div>
        </Card>
      </div>

      {/* Footer actions */}
      <div className="mt-8 space-y-2.5">
        <Button full size="lg" variant="secondary" onClick={() => navigate('/app/nura')}>
          <MessageCircle className="size-4" aria-hidden />
          Perguntar para a {brand.assistantShortName}
        </Button>
        {report.sharedWithProfessional ? (
          <Button full size="lg" variant="soft" disabled>
            <Check className="size-4" aria-hidden />
            Compartilhado ✓
          </Button>
        ) : (
          <Button full size="lg" onClick={() => shareReportWithProfessional(report.id)}>
            <Share2 className="size-4" aria-hidden />
            Compartilhar com profissional
          </Button>
        )}
        {report.sharedWithProfessional ? (
          <p className="text-center text-xs text-ink-500">
            Enviado para {nutritionist?.name ?? 'sua nutricionista'} como anexo na conversa.{' '}
            <Link to="/app/profissionais" className="font-bold text-brand-700 hover:underline">
              Ver conversa
            </Link>
          </p>
        ) : (
          <p className="text-center text-xs text-ink-400">
            Vai como anexo na sua conversa com {nutritionist?.name ?? 'sua nutricionista'} —
            você decide quando compartilhar.
          </p>
        )}
      </div>
    </div>
  )
}
