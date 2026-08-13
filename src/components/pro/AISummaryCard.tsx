import { useState } from 'react'
import { RefreshCw, Sparkles } from 'lucide-react'
import { useDb } from '@/state/store'
import {
  buildCareContext,
  countHairMentions,
  countLowAppetiteDays,
  getAIProvider,
  type ProfessionalSummary,
} from '@/services/ai'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { AITyping, Skeleton } from '@/components/ui/Feedback'

/**
 * "Resumo da IA" — generates a 7-day professional summary on demand.
 * Output is framed as observations + suggested review questions, never as
 * diagnosis. Always shows a loading state (simulated latency in demo mode).
 */
export function AISummaryCard() {
  const db = useDb()
  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState<ProfessionalSummary | null>(null)
  const [checked, setChecked] = useState<string[]>([])

  const generate = async () => {
    setLoading(true)
    try {
      const result = await getAIProvider().generateProfessionalSummary(buildCareContext(db), {
        lowAppetiteDays: countLowAppetiteDays(db),
        hairMentions: countHairMentions(db),
      })
      setSummary(result)
      setChecked([])
    } finally {
      setLoading(false)
    }
  }

  const toggle = (question: string) =>
    setChecked((prev) =>
      prev.includes(question) ? prev.filter((q) => q !== question) : [...prev, question],
    )

  return (
    <Card tone="brand" className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
            <Sparkles className="size-3.5" aria-hidden />
            Resumo da IA
          </p>
          <p className="mt-1 text-sm text-ink-700">
            Um apanhado dos últimos 7 dias para agilizar sua revisão — você decide o que fazer com
            ele.
          </p>
        </div>
        {summary && !loading && (
          <Button variant="ghost" size="sm" onClick={generate}>
            <RefreshCw className="size-3.5" aria-hidden /> Gerar novamente
          </Button>
        )}
      </div>

      {!summary && !loading && (
        <Button className="mt-4" onClick={generate}>
          <Sparkles className="size-4" aria-hidden />
          Gerar resumo dos últimos 7 dias
        </Button>
      )}

      {loading && (
        <div className="mt-4 rounded-xl2 bg-white/70 p-4">
          <AITyping />
          <Skeleton className="mt-1 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-4/5" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      )}

      {summary && !loading && (
        <div className="mt-4 space-y-4 animate-fade-in">
          <div className="rounded-xl2 bg-white p-4 shadow-soft">
            <p className="text-sm leading-relaxed text-ink-700">{summary.paragraph}</p>
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-400">
              Perguntas sugeridas para a revisão
            </p>
            <p className="mt-1 text-xs text-ink-500">
              Sugestões de conversa, não diagnósticos. Marque as que quiser levar para a revisão.
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {summary.reviewQuestions.map((question) => (
                <li key={question}>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-white/80 px-3.5 py-2.5 text-sm text-ink-700 transition-colors hover:bg-white">
                    <input
                      type="checkbox"
                      checked={checked.includes(question)}
                      onChange={() => toggle(question)}
                      className="mt-0.5 size-4 shrink-0 accent-[var(--color-brand-600)]"
                    />
                    <span className={checked.includes(question) ? 'text-ink-400 line-through' : ''}>
                      {question}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[11px] text-ink-400">
            Gerado no modo demonstração — conteúdo simulado a partir dos registros da paciente.
          </p>
        </div>
      )}
    </Card>
  )
}
