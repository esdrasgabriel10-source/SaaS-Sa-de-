import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react'
import type { MealSlot, PatientProfile } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { slotLabel } from '@/domain/engine/patientState'
import { formatShort } from '@/lib/dates'
import { brand } from '@/config/brand'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Avatar, DemoBadge, SectionTitle } from '@/components/ui/Display'
import { ConfirmSheet } from '@/components/care/ConfirmSheet'
import { ToggleSwitch } from '@/components/care/ToggleSwitch'

/** Perfil — the patient's hub: who they are, how they live, what is stored. */

const NOTIF_STORAGE_KEY = 'nura-notifprefs-v1'

const COOKING_FREQUENCY_LABEL: Record<PatientProfile['cookingFrequency'], string> = {
  raramente: 'Raramente',
  algumas_vezes: 'Algumas vezes por semana',
  quase_sempre: 'Quase sempre',
}
const COOKING_SKILL_LABEL: Record<PatientProfile['cookingSkill'], string> = {
  basica: 'Básica',
  intermediaria: 'Intermediária',
  avancada: 'Avançada',
}
const PREP_TIME_LABEL: Record<PatientProfile['prepTime'], string> = {
  ate_15: 'Até 15 minutos',
  ate_30: 'Até 30 minutos',
  mais_30: 'Mais de 30 minutos',
}
const BUDGET_LABEL: Record<PatientProfile['budget'], string> = {
  economico: 'Econômico',
  moderado: 'Moderado',
  flexivel: 'Flexível',
}

const SLOT_ORDER: MealSlot[] = ['cafe', 'almoco', 'lanche', 'jantar']

interface NotifPrefs {
  checkinReminder: boolean
  teamUpdates: boolean
  weeklyReport: boolean
}

const DEFAULT_NOTIF_PREFS: NotifPrefs = {
  checkinReminder: true,
  teamUpdates: true,
  weeklyReport: true,
}

function loadNotifPrefs(): NotifPrefs {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY)
    if (raw) return { ...DEFAULT_NOTIF_PREFS, ...(JSON.parse(raw) as Partial<NotifPrefs>) }
  } catch {
    // corrupted storage — fall back to defaults
  }
  return DEFAULT_NOTIF_PREFS
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <p className="text-sm text-ink-500">{label}</p>
      <p className="text-right text-sm font-semibold text-ink-900">{value}</p>
    </div>
  )
}

function LinkCard({
  to,
  icon,
  title,
  description,
}: {
  to: string
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-3 rounded-xl2 border border-sage-200/70 bg-white p-4 shadow-soft transition-all hover:border-brand-300 hover:shadow-lift"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          {icon}
        </span>
        <div>
          <p className="text-sm font-bold text-ink-900">{title}</p>
          <p className="text-xs text-ink-500">{description}</p>
        </div>
      </div>
      <ArrowRight className="size-4 shrink-0 text-ink-300" aria-hidden />
    </Link>
  )
}

export default function PerfilPage() {
  const db = useDb()
  const navigate = useNavigate()
  const removeMemory = useAppStore((s) => s.removeMemory)
  const resetDemo = useAppStore((s) => s.resetDemo)
  const startOnboarding = useAppStore((s) => s.startOnboarding)

  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>(loadNotifPrefs)
  const [confirmMemories, setConfirmMemories] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(notifPrefs))
    } catch {
      // storage unavailable — toggles still work for the session
    }
  }, [notifPrefs])

  const { profile } = db
  const patientUser = db.users.find((u) => u.role === 'patient')

  const clearAllMemories = () => {
    for (const memory of db.aiMemory) removeMemory(memory.id)
  }

  const redoOnboarding = () => {
    startOnboarding()
    navigate('/onboarding')
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-8">
      <DemoBadge />

      {/* Identity */}
      <header className="mt-4 flex items-center gap-4 animate-fade-up">
        <Avatar name={profile.name} hue={patientUser?.avatarHue ?? 174} size="lg" />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">{profile.name}</h1>
          <p className="text-sm text-ink-500">{profile.age} anos</p>
        </div>
      </header>

      <div className="mt-6 space-y-6">
        {/* Objetivos */}
        <section className="space-y-2.5 animate-fade-up">
          <SectionTitle>Objetivos</SectionTitle>
          <Card className="p-4">
            <div className="flex flex-wrap gap-1.5">
              {profile.goals.map((goal) => (
                <Chip key={goal} tone="brand">
                  {goal}
                </Chip>
              ))}
            </div>
          </Card>
        </section>

        {/* Preferências */}
        <section className="space-y-2.5 animate-fade-up">
          <SectionTitle>Preferências</SectionTitle>
          <Card className="space-y-3 p-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Gosta de</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.likes.map((item) => (
                  <Chip key={item} tone="sage">
                    {item}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-400">
                Prefere evitar
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.dislikes.length > 0 ? (
                  profile.dislikes.map((item) => (
                    <Chip key={item} tone="plain">
                      {item}
                    </Chip>
                  ))
                ) : (
                  <p className="text-sm text-ink-400">Nada registrado.</p>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Restrições</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.restrictions.length > 0 ? (
                  profile.restrictions.map((item) => (
                    <Chip key={item} tone="warm">
                      {item}
                    </Chip>
                  ))
                ) : (
                  <p className="text-sm text-ink-400">Nenhuma restrição registrada.</p>
                )}
              </div>
            </div>
          </Card>
        </section>

        {/* Rotina */}
        <section className="space-y-2.5 animate-fade-up">
          <SectionTitle>Rotina</SectionTitle>
          <Card className="divide-y divide-sage-100 px-4 py-1">
            <InfoRow label="Refeições por dia" value={String(profile.mealsPerDay)} />
            <InfoRow
              label="Horários"
              value={SLOT_ORDER.map((slot) => `${slotLabel(slot)} ${profile.mealTimes[slot]}`).join(
                ' · ',
              )}
            />
            <InfoRow label="Cozinha" value={COOKING_FREQUENCY_LABEL[profile.cookingFrequency]} />
            <InfoRow label="Habilidade na cozinha" value={COOKING_SKILL_LABEL[profile.cookingSkill]} />
            <InfoRow label="Tempo de preparo" value={PREP_TIME_LABEL[profile.prepTime]} />
            <InfoRow label="Orçamento" value={BUDGET_LABEL[profile.budget]} />
            <InfoRow label="Rotina de trabalho" value={profile.workRoutine} />
            <InfoRow
              label="Refeições fora"
              value={profile.eatsOutPattern.length > 0 ? profile.eatsOutPattern.join(' · ') : 'Sem padrão registrado'}
            />
          </Card>
        </section>

        {/* Contexto de tratamento */}
        <section className="space-y-2.5 animate-fade-up">
          <SectionTitle>Contexto de tratamento</SectionTitle>
          <Card tone="sage" className="p-4">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-700">
                <Stethoscope className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink-900">{profile.treatment.treatmentLabel}</p>
                <p className="mt-0.5 text-xs text-ink-500">
                  Desde {formatShort(profile.treatment.startedAt)}
                  {profile.treatment.physicianName && ` · ${profile.treatment.physicianName}`}
                </p>
                {profile.treatment.supervised && (
                  <Chip tone="brand" className="mt-2">
                    <ShieldCheck className="size-3" aria-hidden />
                    Acompanhamento médico ativo
                  </Chip>
                )}
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-white/70 px-3.5 py-2.5 text-xs leading-relaxed text-ink-500">
              O {brand.name} não registra doses nem orienta medicação. Decisões sobre medicação
              pertencem ao seu médico.
            </p>
          </Card>
        </section>

        {/* Conexões */}
        <section className="space-y-2.5 animate-fade-up">
          <SectionTitle>Cuidado e personalização</SectionTitle>
          <div className="space-y-2.5">
            <LinkCard
              to="/app/profissionais"
              icon={<Users className="size-5" aria-hidden />}
              title="Time de cuidado"
              description="Sua nutricionista e seu médico, em um só lugar."
            />
            <LinkCard
              to="/app/nura"
              icon={<BookOpen className="size-5" aria-hidden />}
              title={`Memória da ${brand.assistantShortName}`}
              description="Veja e edite tudo o que a assistente sabe sobre você."
            />
          </div>
        </section>

        {/* Notificações */}
        <section className="space-y-2.5 animate-fade-up">
          <SectionTitle>Notificações</SectionTitle>
          <Card className="px-3 py-1.5">
            <ToggleSwitch
              checked={notifPrefs.checkinReminder}
              onChange={(v) => setNotifPrefs((p) => ({ ...p, checkinReminder: v }))}
              label="Lembrete do check-in"
              description="Um toque gentil no fim do dia."
            />
            <ToggleSwitch
              checked={notifPrefs.teamUpdates}
              onChange={(v) => setNotifPrefs((p) => ({ ...p, teamUpdates: v }))}
              label="Avisos da equipe"
              description="Mensagens e revisões de plano."
            />
            <ToggleSwitch
              checked={notifPrefs.weeklyReport}
              onChange={(v) => setNotifPrefs((p) => ({ ...p, weeklyReport: v }))}
              label="Resumo semanal"
              description="Quando seu resumo da semana ficar pronto."
            />
            <p className="px-1 pb-2.5 pt-1 text-[11px] text-ink-400">
              Preferências locais deste dispositivo (protótipo).
            </p>
          </Card>
        </section>

        {/* Privacidade */}
        <section className="space-y-2.5 animate-fade-up">
          <SectionTitle>Privacidade e dados</SectionTitle>
          <Card className="p-4">
            <p className="text-sm font-bold text-ink-900">O que fica guardado</p>
            <ul className="mt-2 space-y-1 text-sm text-ink-500">
              {[
                'Registros de refeições e hidratação',
                'Check-ins diários e sintomas relatados',
                'Mensagens com sua equipe de cuidado',
                `Memórias da ${brand.assistantShortName} (${db.aiMemory.length} itens)`,
                'Relatórios semanais e linha do tempo',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-2 size-1 shrink-0 rounded-full bg-brand-500" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmMemories(true)}
                disabled={db.aiMemory.length === 0}
              >
                Apagar memórias da {brand.assistantShortName}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirmReset(true)}>
                Reiniciar dados do demo
              </Button>
            </div>
          </Card>
        </section>

        {/* Refazer onboarding */}
        <section className="animate-fade-up">
          <Card tone="brand" className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-700">
                <Sparkles className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-bold text-ink-900">Sua rotina mudou?</p>
                <p className="text-xs text-ink-500">
                  Refaça o onboarding para atualizar preferências e contexto.
                </p>
              </div>
            </div>
            <Button size="sm" variant="secondary" className="shrink-0" onClick={redoOnboarding}>
              Refazer
            </Button>
          </Card>
        </section>
      </div>

      <ConfirmSheet
        open={confirmMemories}
        onClose={() => setConfirmMemories(false)}
        title="Apagar memórias?"
        description={`Isso remove os ${db.aiMemory.length} itens que a ${brand.assistantShortName} usa para personalizar sugestões. Ela vai reaprender aos poucos com seus registros — e você pode adicionar memórias manualmente quando quiser.`}
        confirmLabel="Apagar tudo"
        danger
        onConfirm={clearAllMemories}
      />
      <ConfirmSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reiniciar o demo?"
        description="Todos os dados fictícios voltam ao estado inicial do cenário atual: registros, mensagens, memórias e preferências de plano. Esta ação não pode ser desfeita."
        confirmLabel="Reiniciar dados"
        danger
        onConfirm={resetDemo}
      />
    </div>
  )
}
