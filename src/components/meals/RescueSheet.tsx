import { useMemo, useState } from 'react'
import type { MealSlot } from '@/domain/types'
import { buildRescueOptions, type RescueCapacity } from '@/domain/engine/mealRescue'
import { slotLabel } from '@/domain/engine/patientState'
import { useAppStore, useDb } from '@/state/store'
import { getCoverageToday } from '@/state/selectors'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { OptionCards } from '@/components/ui/Form'
import { Chip } from '@/components/ui/Chip'

/**
 * Meal Rescue — "Estou sem fome" opens this flow: gauge capacity, then offer
 * realistic easier alternatives within the configured plan. No judgment.
 */

const CATEGORY_LABEL = {
  pequeno_simples: 'Pequeno e simples',
  facil_preparar: 'Fácil de preparar',
  facil_consumir: 'Mais fácil de consumir',
  ja_em_casa: 'Algo que você já tem em casa',
} as const

export function RescueSheet({
  open,
  slot,
  onClose,
}: {
  open: boolean
  slot: MealSlot
  onClose: () => void
}) {
  const db = useDb()
  const logMeal = useAppStore((s) => s.logMeal)
  const [capacity, setCapacity] = useState<RescueCapacity | null>(null)
  const [loggedId, setLoggedId] = useState<string | null>(null)

  const proteinLowToday = useMemo(
    () =>
      getCoverageToday(db).categories.find((c) => c.key === 'proteina')?.level !== 'presente',
    [db],
  )

  const options = useMemo(
    () =>
      capacity
        ? buildRescueOptions({
            capacity,
            slot,
            profile: db.profile,
            proteinLowToday,
          })
        : [],
    [capacity, slot, db.profile, proteinLowToday],
  )

  const close = () => {
    setCapacity(null)
    setLoggedId(null)
    onClose()
  }

  const chooseOption = (optId: string) => {
    const opt = options.find((o) => o.id === optId)
    if (!opt) return
    logMeal({
      slot,
      items: [opt.title],
      tags: opt.tags,
      method: 'rapida',
      status: 'resgatado',
      completion: capacity === 'quase_nada' ? 'pouco' : 'metade',
      note: 'Refeição resgatada em dia de pouco apetite',
    })
    setLoggedId(optId)
  }

  return (
    <Sheet open={open} onClose={close} title="Tudo bem. Vamos simplificar.">
      {loggedId ? (
        <div className="animate-pop space-y-4 py-4 text-center">
          <span className="text-4xl" aria-hidden>
            🤍
          </span>
          <p className="text-lg font-bold text-ink-900">Registrado, sem culpa.</p>
          <p className="mx-auto max-w-sm text-sm text-ink-500">
            Dias assim acontecem — o que importa é a consistência, não a perfeição. Seu plano vai
            considerar isso amanhã.
          </p>
          <Button onClick={close}>Voltar para o meu dia</Button>
        </div>
      ) : !capacity ? (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-500">
            Estar sem fome no {slotLabel(slot)} não é falha nenhuma. Vamos tornar essa refeição mais
            simples — quanto você acha que consegue comer?
          </p>
          <OptionCards
            options={[
              { value: 'quase_nada', label: 'Quase nada', emoji: '🫖', description: 'Algo mínimo, de preferência líquido' },
              { value: 'algo_pequeno', label: 'Algo pequeno', emoji: '🥣', description: 'Umas colheradas, um lanche' },
              { value: 'refeicao_menor', label: 'Uma refeição menor', emoji: '🍽️', description: 'Um prato reduzido' },
              { value: 'nao_sei', label: 'Não sei', emoji: '🤍', description: 'Sem pressão — te mostro opções fáceis' },
            ]}
            value={capacity ? [capacity] : []}
            onChange={(v) => setCapacity(v[0] as RescueCapacity)}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-ink-500">
            Com base no que costuma funcionar para você, estas são as opções mais fáceis agora:
          </p>
          {options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => chooseOption(opt.id)}
              className="w-full rounded-xl2 border border-sage-200 bg-white p-4 text-left transition-all hover:border-brand-400 hover:shadow-soft"
            >
              <Chip tone="sage" className="mb-1.5">
                {CATEGORY_LABEL[opt.category]}
              </Chip>
              <p className="font-bold text-ink-900">{opt.title}</p>
              <p className="mt-0.5 text-sm text-ink-500">{opt.description}</p>
              <p className="mt-1.5 text-xs font-medium text-brand-700">{opt.why}</p>
            </button>
          ))}
          <button
            onClick={() => setCapacity(null)}
            className="w-full py-2 text-center text-sm font-semibold text-ink-400 hover:text-ink-700"
          >
            Voltar
          </button>
        </div>
      )}
    </Sheet>
  )
}
