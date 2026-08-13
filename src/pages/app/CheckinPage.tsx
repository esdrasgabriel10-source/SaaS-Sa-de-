import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, HeartHandshake, RefreshCw } from 'lucide-react'
import type {
  AppetiteLevel,
  EatingEase,
  EnergyLevel,
  HairObservation,
  HydrationLevel,
  Symptom,
} from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { getTodayCheckIn } from '@/state/selectors'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip, ChoiceChip } from '@/components/ui/Chip'
import { OptionCards, Textarea } from '@/components/ui/Form'

/**
 * Daily check-in — under 60 seconds, one scrolling sequence of big option
 * cards. `?dificil=1` opens with an empathetic banner and quick prefills.
 */

type SymptomChoice = Symptom | 'nenhum'

const APPETITE_LABEL: Record<AppetiteLevel, string> = {
  muito_baixo: 'Quase nenhum',
  baixo: 'Baixo',
  normal: 'Normal',
  alto: 'Alto',
}
const ENERGY_LABEL: Record<EnergyLevel, string> = {
  muito_baixa: 'Muito baixa',
  baixa: 'Baixa',
  normal: 'Normal',
  boa: 'Boa',
}
const HYDRATION_LABEL: Record<HydrationLevel, string> = {
  pouca: 'Pouca',
  razoavel: 'Razoável',
  boa: 'Boa',
}
const EASE_LABEL: Record<EatingEase, string> = {
  dificil: 'Difícil',
  mais_ou_menos: 'Mais ou menos',
  tranquilo: 'Tranquilo',
}
const SYMPTOM_LABEL: Record<Symptom, string> = {
  nausea: 'Enjoo',
  constipacao: 'Prisão de ventre',
  diarreia: 'Diarreia',
  desconforto_estomacal: 'Desconforto no estômago',
  tontura: 'Tontura',
  fraqueza: 'Fraqueza',
  outro: 'Outro',
}
const HAIR_LABEL: Record<HairObservation, string> = {
  nenhuma: 'Nenhuma mudança',
  talvez: 'Talvez um pouco',
  aumento: 'Percebi aumento',
  nao_responder: 'Prefiro não responder',
}

interface HardChip {
  label: string
  apply: {
    appetite?: AppetiteLevel
    eatingEase?: EatingEase
    symptoms?: Symptom[]
  }
}

const HARD_CHIPS: HardChip[] = [
  { label: 'Sem fome', apply: { appetite: 'muito_baixo', eatingEase: 'dificil' } },
  { label: 'Sem tempo', apply: { eatingEase: 'mais_ou_menos' } },
  { label: 'Enjoado(a)', apply: { appetite: 'baixo', eatingEase: 'dificil', symptoms: ['nausea'] } },
  { label: 'Fora de casa', apply: { eatingEase: 'mais_ou_menos' } },
  { label: 'Não consegui seguir nada', apply: { appetite: 'baixo', eatingEase: 'dificil' } },
]

export default function CheckinPage() {
  const db = useDb()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const submitCheckIn = useAppStore((s) => s.submitCheckIn)
  const hardDay = searchParams.get('dificil') === '1'

  const existing = getTodayCheckIn(db)

  const [appetite, setAppetite] = useState<AppetiteLevel | null>(null)
  const [energy, setEnergy] = useState<EnergyLevel | null>(null)
  const [hydration, setHydration] = useState<HydrationLevel | null>(null)
  const [eatingEase, setEatingEase] = useState<EatingEase | null>(null)
  const [symptoms, setSymptoms] = useState<SymptomChoice[]>([])
  const [hair, setHair] = useState<HairObservation | null>(null)
  const [note, setNote] = useState('')
  const [hardChoices, setHardChoices] = useState<string[]>([])
  const [redoing, setRedoing] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const onSymptomsChange = (next: SymptomChoice[]) => {
    const added = next.find((v) => !symptoms.includes(v))
    if (added === 'nenhum') setSymptoms(['nenhum'])
    else setSymptoms(next.filter((v) => v !== 'nenhum'))
  }

  const toggleHardChip = (chip: HardChip) => {
    if (hardChoices.includes(chip.label)) {
      setHardChoices((prev) => prev.filter((l) => l !== chip.label))
      return
    }
    setHardChoices((prev) => [...prev, chip.label])
    if (chip.apply.appetite) setAppetite(chip.apply.appetite)
    if (chip.apply.eatingEase) setEatingEase(chip.apply.eatingEase)
    if (chip.apply.symptoms) {
      setSymptoms((prev) => {
        const base = prev.filter((v) => v !== 'nenhum')
        const merged = [...base]
        for (const s of chip.apply.symptoms!) if (!merged.includes(s)) merged.push(s)
        return merged
      })
    }
  }

  const answered = [appetite, energy, hydration, eatingEase].filter(Boolean).length
  const canSubmit = appetite && energy && hydration && eatingEase

  const finalNote = useMemo(() => {
    const parts: string[] = []
    if (hardChoices.length > 0) parts.push(`Dia difícil: ${hardChoices.join(', ')}.`)
    if (note.trim().length > 0) parts.push(note.trim())
    return parts.length > 0 ? parts.join(' ') : undefined
  }, [hardChoices, note])

  const submit = () => {
    if (!canSubmit) return
    submitCheckIn({
      appetite: appetite!,
      energy: energy!,
      hydration: hydration!,
      eatingEase: eatingEase!,
      symptoms: symptoms.filter((s): s is Symptom => s !== 'nenhum'),
      hair: db.profile.hairConcern ? (hair ?? undefined) : undefined,
      note: finalNote,
    })
    setSubmitted(true)
    window.scrollTo(0, 0)
  }

  const startRedo = () => {
    if (existing) {
      setAppetite(existing.appetite)
      setEnergy(existing.energy)
      setHydration(existing.hydration)
      setEatingEase(existing.eatingEase)
      setSymptoms(existing.symptoms.length > 0 ? existing.symptoms : ['nenhum'])
      setHair(existing.hair ?? null)
      setNote(existing.note ?? '')
    }
    setRedoing(true)
  }

  const lowAppetite = appetite === 'muito_baixo' || appetite === 'baixo'

  // -------------------------------------------------------------------------
  // Success screen
  // -------------------------------------------------------------------------
  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
        <div className="animate-pop space-y-4 pt-8 text-center">
          <span className="text-5xl" aria-hidden>
            🌿
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">
            Check-in registrado. Obrigado por cuidar de você.
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-500">
            Menos de um minuto que faz diferença: seu plano usa isso para adaptar amanhã — porções,
            formatos e o horário das sugestões.
          </p>
        </div>

        <Card tone="brand" className="mt-8 animate-fade-up p-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
            O que acontece agora
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-700">
            {lowAppetite
              ? 'Como a fome está mais baixa, amanhã seu plano prioriza porções menores e formatos fáceis de consumir. Nada muda sem explicação.'
              : 'Seu plano segue no ritmo de hoje. Se algum padrão novo aparecer, você e sua equipe verão o porquê de cada ajuste.'}
          </p>
        </Card>

        {lowAppetite && (
          <Card tone="warm" className="mt-3 animate-fade-up p-5">
            <p className="text-sm font-bold text-ink-900">Sem fome agora também?</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-700">
              O Resgate de Refeição monta uma opção leve — líquida, pequena, sem esforço — em um
              toque.
            </p>
            <Button
              variant="warm"
              size="sm"
              className="mt-3"
              onClick={() => navigate('/app/hoje?rescue=1')}
            >
              Abrir Resgate de Refeição
            </Button>
          </Card>
        )}

        <div className="mt-8 text-center">
          <Button size="lg" onClick={() => navigate('/app/hoje')}>
            Voltar para Hoje
          </Button>
        </div>
      </div>
    )
  }

  // -------------------------------------------------------------------------
  // Recap screen (already done today)
  // -------------------------------------------------------------------------
  if (existing && !redoing) {
    const recap: { label: string; value: string }[] = [
      { label: 'Apetite', value: APPETITE_LABEL[existing.appetite] },
      { label: 'Energia', value: ENERGY_LABEL[existing.energy] },
      { label: 'Hidratação', value: HYDRATION_LABEL[existing.hydration] },
      { label: 'Como foi comer', value: EASE_LABEL[existing.eatingEase] },
      {
        label: 'Desconfortos',
        value:
          existing.symptoms.length > 0
            ? existing.symptoms.map((s) => SYMPTOM_LABEL[s]).join(', ')
            : 'Nenhum',
      },
    ]
    if (existing.hair) recap.push({ label: 'Cabelo', value: HAIR_LABEL[existing.hair] })
    if (existing.note) recap.push({ label: 'Nota', value: existing.note })

    return (
      <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
        <header className="animate-fade-up">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">
            Check-in de hoje ✅
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Você já registrou como foi o dia — obrigado. Isso mantém seu plano esperto.
          </p>
        </header>

        <Card className="mt-5 animate-fade-up divide-y divide-sage-100">
          {recap.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4 px-4 py-3">
              <p className="text-sm font-semibold text-ink-500">{row.label}</p>
              <p className="text-right text-sm font-bold text-ink-900">{row.value}</p>
            </div>
          ))}
        </Card>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={startRedo}>
            <RefreshCw className="size-4" aria-hidden /> Refazer check-in
          </Button>
          <Button variant="ghost" onClick={() => navigate('/app/hoje')}>
            <ArrowLeft className="size-4" aria-hidden /> Voltar para Hoje
          </Button>
        </div>
      </div>
    )
  }

  // -------------------------------------------------------------------------
  // Form
  // -------------------------------------------------------------------------
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <header className="animate-fade-up">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Como foi seu dia?</h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Menos de 60 segundos — sem certo ou errado, só o que aconteceu de verdade.
        </p>
        <Chip tone="sage" className="mt-2.5">
          {answered} de 4 respostas essenciais
        </Chip>
      </header>

      {hardDay && (
        <Card tone="warm" className="mt-5 animate-fade-up p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-warm-100 text-warm-600">
              <HeartHandshake className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-bold text-ink-900">Hoje está difícil — tudo bem.</p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-700">
                Aparecer mesmo assim já é cuidado. Toque no que descreve seu dia e eu preencho o
                resto para você ajustar se quiser.
              </p>
            </div>
          </div>
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {HARD_CHIPS.map((chip) => (
              <ChoiceChip
                key={chip.label}
                selected={hardChoices.includes(chip.label)}
                onClick={() => toggleHardChip(chip)}
              >
                {chip.label}
              </ChoiceChip>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-6 space-y-6">
        <section className="animate-fade-up">
          <h2 className="mb-2.5 text-[15px] font-extrabold text-ink-900">
            Como esteve seu apetite?
          </h2>
          <OptionCards<AppetiteLevel>
            columns={2}
            options={[
              { value: 'muito_baixo', label: APPETITE_LABEL.muito_baixo, emoji: '🫖' },
              { value: 'baixo', label: APPETITE_LABEL.baixo, emoji: '🌥️' },
              { value: 'normal', label: APPETITE_LABEL.normal, emoji: '🙂' },
              { value: 'alto', label: APPETITE_LABEL.alto, emoji: '😋' },
            ]}
            value={appetite ? [appetite] : []}
            onChange={(v) => setAppetite(v[0])}
          />
        </section>

        <section className="animate-fade-up">
          <h2 className="mb-2.5 text-[15px] font-extrabold text-ink-900">E a sua energia?</h2>
          <OptionCards<EnergyLevel>
            columns={2}
            options={[
              { value: 'muito_baixa', label: ENERGY_LABEL.muito_baixa, emoji: '🪫' },
              { value: 'baixa', label: ENERGY_LABEL.baixa, emoji: '😴' },
              { value: 'normal', label: ENERGY_LABEL.normal, emoji: '🙂' },
              { value: 'boa', label: ENERGY_LABEL.boa, emoji: '⚡' },
            ]}
            value={energy ? [energy] : []}
            onChange={(v) => setEnergy(v[0])}
          />
        </section>

        <section className="animate-fade-up">
          <h2 className="mb-2.5 text-[15px] font-extrabold text-ink-900">
            Conseguiu beber água hoje?
          </h2>
          <OptionCards<HydrationLevel>
            options={[
              { value: 'pouca', label: 'Pouca', description: 'Alguns goles aqui e ali', emoji: '💧' },
              { value: 'razoavel', label: 'Razoável', description: 'Metade do combinado, mais ou menos', emoji: '🚰' },
              { value: 'boa', label: 'Boa', description: 'Perto ou acima da meta', emoji: '🌊' },
            ]}
            value={hydration ? [hydration] : []}
            onChange={(v) => setHydration(v[0])}
          />
        </section>

        <section className="animate-fade-up">
          <h2 className="mb-2.5 text-[15px] font-extrabold text-ink-900">Como foi comer hoje?</h2>
          <OptionCards<EatingEase>
            options={[
              { value: 'dificil', label: 'Difícil', description: 'Comer foi um esforço', emoji: '🌧️' },
              { value: 'mais_ou_menos', label: 'Mais ou menos', description: 'Algumas refeições fluíram, outras não', emoji: '⛅' },
              { value: 'tranquilo', label: 'Tranquilo', description: 'O dia fluiu bem', emoji: '☀️' },
            ]}
            value={eatingEase ? [eatingEase] : []}
            onChange={(v) => setEatingEase(v[0])}
          />
        </section>

        <section className="animate-fade-up">
          <h2 className="mb-1 text-[15px] font-extrabold text-ink-900">Algum desconforto?</h2>
          <p className="mb-2.5 text-xs text-ink-400">Pode marcar mais de um.</p>
          <OptionCards<SymptomChoice>
            multi
            columns={2}
            options={[
              { value: 'nenhum', label: 'Nenhum', emoji: '💚' },
              { value: 'nausea', label: SYMPTOM_LABEL.nausea, emoji: '🤢' },
              { value: 'constipacao', label: SYMPTOM_LABEL.constipacao, emoji: '🚻' },
              { value: 'diarreia', label: SYMPTOM_LABEL.diarreia, emoji: '💦' },
              { value: 'desconforto_estomacal', label: SYMPTOM_LABEL.desconforto_estomacal, emoji: '🫃' },
              { value: 'tontura', label: SYMPTOM_LABEL.tontura, emoji: '💫' },
              { value: 'fraqueza', label: SYMPTOM_LABEL.fraqueza, emoji: '🍂' },
              { value: 'outro', label: SYMPTOM_LABEL.outro, emoji: '📝' },
            ]}
            value={symptoms}
            onChange={onSymptomsChange}
          />
        </section>

        {db.profile.hairConcern && (
          <section className="animate-fade-up">
            <h2 className="mb-1 text-[15px] font-extrabold text-ink-900">
              Sobre o cabelo: notou algo hoje?
            </h2>
            <p className="mb-2.5 text-xs text-ink-400">
              Opcional. Suas observações ficam registradas para a sua equipe.
            </p>
            <OptionCards<HairObservation>
              columns={2}
              options={[
                { value: 'nenhuma', label: HAIR_LABEL.nenhuma },
                { value: 'talvez', label: HAIR_LABEL.talvez },
                { value: 'aumento', label: HAIR_LABEL.aumento },
                { value: 'nao_responder', label: HAIR_LABEL.nao_responder },
              ]}
              value={hair ? [hair] : []}
              onChange={(v) => setHair(v[0])}
            />
          </section>
        )}

        <section className="animate-fade-up">
          <label htmlFor="checkin-note" className="mb-2.5 block text-[15px] font-extrabold text-ink-900">
            Algo mais que queira registrar?
          </label>
          <Textarea
            id="checkin-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Opcional — qualquer detalhe que ajude a entender seu dia."
          />
        </section>

        <div className="space-y-2.5 pb-4">
          <Button size="lg" full disabled={!canSubmit} onClick={submit}>
            {redoing ? 'Salvar novo check-in' : 'Concluir check-in'}
          </Button>
          {!canSubmit && (
            <p className="text-center text-xs text-ink-400">
              Faltam só as 4 primeiras respostas — o resto é opcional.
            </p>
          )}
          <p className="text-center text-xs text-ink-400">
            Seu plano usa isso para adaptar amanhã. <Link to="/app/hoje" className="font-semibold text-brand-700 hover:underline">Voltar para Hoje</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
