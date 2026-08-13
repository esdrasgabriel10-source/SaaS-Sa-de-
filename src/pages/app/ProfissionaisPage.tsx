import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ClipboardList, FileText } from 'lucide-react'
import { useAppStore, useDb } from '@/state/store'
import { getLatestReport } from '@/state/selectors'
import { Button } from '@/components/ui/Button'
import { ProfessionalCard } from '@/components/care/ProfessionalCard'

/**
 * Time de cuidado — the humans behind the product. Each professional gets a
 * card with the recent conversation and one-tap ways to reach them.
 */

export default function ProfissionaisPage() {
  const db = useDb()
  const navigate = useNavigate()
  const shareReportWithProfessional = useAppStore((s) => s.shareReportWithProfessional)
  const [justShared, setJustShared] = useState(false)

  const nutritionist = db.users.find((u) => u.role === 'nutritionist')
  const physician = db.users.find((u) => u.role === 'physician')
  const latestReport = getLatestReport(db)
  const reportShared = latestReport?.sharedWithProfessional ?? false

  const shareReport = () => {
    if (!latestReport || reportShared) return
    shareReportWithProfessional(latestReport.id)
    setJustShared(true)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="animate-fade-up">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Meu time de cuidado</h1>
        <p className="mt-1.5 text-sm text-ink-500">
          As pessoas que acompanham você de perto. Toda mudança importante no seu plano passa por
          elas.
        </p>
      </header>

      <div className="mt-6 space-y-4">
        {nutritionist && (
          <div className="animate-fade-up">
            <ProfessionalCard
              user={nutritionist}
              threadId="th-nutri"
              description="Cuida do seu plano alimentar: revisa cada versão, adapta ao seu apetite real e responde suas dúvidas de alimentação."
              extraActions={
                latestReport && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={shareReport}
                    disabled={reportShared}
                  >
                    {reportShared ? (
                      <>
                        <Check className="size-3.5" aria-hidden />
                        {justShared ? 'Relatório compartilhado' : 'Último relatório já compartilhado'}
                      </>
                    ) : (
                      <>
                        <FileText className="size-3.5" aria-hidden /> Compartilhar último relatório
                      </>
                    )}
                  </Button>
                )
              }
            />
          </div>
        )}

        {physician && (
          <div className="animate-fade-up" style={{ animationDelay: '60ms' }}>
            <ProfessionalCard
              user={physician}
              threadId="th-medico"
              description="Acompanha seu tratamento como um todo. Decisões sobre medicação são sempre dele — e você pode chegar preparada para cada consulta."
              extraActions={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate('/app/preparar-consulta')}
                >
                  <ClipboardList className="size-3.5" aria-hidden /> Preparar resumo de consulta
                </Button>
              }
            />
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-[11px] text-ink-400">
        Mensagens são respondidas nos horários de atendimento de cada profissional (dados fictícios
        neste protótipo).
      </p>
    </div>
  )
}
