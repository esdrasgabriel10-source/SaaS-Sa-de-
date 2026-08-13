import { useState } from 'react'
import { ArrowRightLeft, CheckCircle2 } from 'lucide-react'
import { useAppStore } from '@/state/store'
import { formatShort, todayISO } from '@/lib/dates'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Form'

/**
 * Structured handoff nutritionist → physician. Produces a clearly formatted
 * message in the handoff thread AND a professional note, so the referral is
 * auditable. Purely descriptive — no diagnosis, no medication instructions.
 */

interface HandoffForm {
  reason: string
  period: string
  patterns: string
  patientConcerns: string
  interventions: string
  questionForPhysician: string
}

const EMPTY: HandoffForm = {
  reason: '',
  period: '',
  patterns: '',
  patientConcerns: '',
  interventions: '',
  questionForPhysician: '',
}

function formatHandoff(form: HandoffForm): string {
  const section = (title: string, value: string) =>
    value.trim() ? `${title}\n${value.trim()}` : null
  return [
    `HANDOFF ESTRUTURADO · Ana Martins · ${formatShort(todayISO())}`,
    section('Motivo do encaminhamento', form.reason),
    section('Período relevante', form.period),
    section('Padrões observados', form.patterns),
    section('Preocupações relatadas pela paciente', form.patientConcerns),
    section('Intervenções nutricionais já feitas', form.interventions),
    section('Pergunta para o médico', form.questionForPhysician),
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function HandoffSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const sendMessage = useAppStore((s) => s.sendMessage)
  const addProfessionalNote = useAppStore((s) => s.addProfessionalNote)
  const [form, setForm] = useState<HandoffForm>(EMPTY)
  const [sent, setSent] = useState(false)

  const set = (key: keyof HandoffForm) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const canSubmit = form.reason.trim().length > 0 && form.questionForPhysician.trim().length > 0

  const submit = () => {
    if (!canSubmit) return
    const body = formatHandoff(form)
    sendMessage('th-handoff', body, { kind: 'handoff', label: 'Handoff estruturado' })
    addProfessionalNote(body, 'handoff')
    setSent(true)
  }

  const close = () => {
    onClose()
    if (sent) {
      setForm(EMPTY)
      setSent(false)
    }
  }

  return (
    <Sheet open={open} onClose={close} title="Novo handoff estruturado" size="lg">
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center animate-pop">
          <CheckCircle2 className="size-10 text-brand-600" aria-hidden />
          <p className="text-lg font-bold text-ink-900">Handoff enviado ao Dr. Rafael</p>
          <p className="max-w-sm text-sm text-ink-500">
            A mensagem estruturada está no fio de handoff e uma cópia ficou registrada nas notas
            profissionais da Ana.
          </p>
          <Button className="mt-2" onClick={close}>
            Fechar
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="space-y-4"
        >
          <p className="text-sm text-ink-500">
            Um encaminhamento claro poupa tempo do médico e evita perda de contexto. Só motivo e
            pergunta são obrigatórios.
          </p>
          <Field label="Motivo do encaminhamento" htmlFor="ho-reason">
            <Input
              id="ho-reason"
              value={form.reason}
              onChange={(e) => set('reason')(e.target.value)}
              placeholder="Ex.: apetite muito reduzido com sintomas recorrentes"
            />
          </Field>
          <Field label="Período relevante" htmlFor="ho-period">
            <Input
              id="ho-period"
              value={form.period}
              onChange={(e) => set('period')(e.target.value)}
              placeholder="Ex.: últimos 5 dias"
            />
          </Field>
          <Field label="Padrões observados" htmlFor="ho-patterns">
            <Textarea
              id="ho-patterns"
              value={form.patterns}
              onChange={(e) => set('patterns')(e.target.value)}
              placeholder="O que os registros mostram: refeições, hidratação, check-ins…"
            />
          </Field>
          <Field label="Preocupações relatadas pela paciente" htmlFor="ho-concerns">
            <Textarea
              id="ho-concerns"
              value={form.patientConcerns}
              onChange={(e) => set('patientConcerns')(e.target.value)}
              placeholder="Com as palavras dela, sempre que possível."
            />
          </Field>
          <Field label="Intervenções nutricionais já feitas" htmlFor="ho-interventions">
            <Textarea
              id="ho-interventions"
              value={form.interventions}
              onChange={(e) => set('interventions')(e.target.value)}
              placeholder="Ajustes de plano, formatos, porções já testados."
            />
          </Field>
          <Field label="Pergunta para o médico" htmlFor="ho-question">
            <Input
              id="ho-question"
              value={form.questionForPhysician}
              onChange={(e) => set('questionForPhysician')(e.target.value)}
              placeholder="Ex.: faz sentido antecipar a consulta?"
            />
          </Field>
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              <ArrowRightLeft className="size-4" aria-hidden />
              Enviar handoff
            </Button>
          </div>
          {!canSubmit && (
            <p className="text-right text-xs text-ink-400">
              Preencha pelo menos o motivo e a pergunta para o médico.
            </p>
          )}
        </form>
      )}
    </Sheet>
  )
}
