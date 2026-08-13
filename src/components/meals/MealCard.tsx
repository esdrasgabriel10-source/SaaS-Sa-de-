import { useState } from 'react'
import { Check, CircleHelp, RefreshCw, Camera, HeartOff } from 'lucide-react'
import type { MealLog, PlannedMeal } from '@/domain/types'
import { slotLabel } from '@/domain/engine/patientState'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { MealVisualPlate } from '@/components/ui/Display'
import { Sheet } from '@/components/ui/Sheet'

/**
 * Smart Meal Card — the planned-meal unit of the Today timeline.
 * Supports reality instead of punishing deviation: eaten / ate something
 * else / no appetite / substitute / photo.
 */

export interface MealCardProps {
  meal: PlannedMeal
  log?: MealLog
  appetiteReduced: boolean
  onEaten: () => void
  onAteOther: () => void
  onNoAppetite: () => void
  onSubstitute: () => void
  onPhoto: () => void
}

const COMPLETION_LABEL: Record<string, string> = {
  pouco: 'comeu um pouco',
  metade: 'comeu cerca da metade',
  maior_parte: 'comeu a maior parte',
  quase_tudo: 'comeu quase tudo',
}

export function MealCard({
  meal,
  log,
  appetiteReduced,
  onEaten,
  onAteOther,
  onNoAppetite,
  onSubstitute,
  onPhoto,
}: MealCardProps) {
  const [whyOpen, setWhyOpen] = useState(false)
  const done = !!log && log.status !== 'pulado'
  const useLight = appetiteReduced && meal.lightVariant
  const title = useLight ? meal.lightVariant!.title : meal.title
  const description = useLight ? meal.lightVariant!.description : meal.description
  const portion = useLight ? meal.lightVariant!.portionHint : meal.portionHint

  return (
    <Card className={cn('overflow-hidden transition-opacity', done && 'opacity-90')}>
      <div className="flex gap-3.5 p-4">
        <MealVisualPlate emojis={[meal.emoji]} tone={meal.slot === 'jantar' ? 2 : 0} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                {slotLabel(meal.slot)} · {meal.time}
              </p>
              <h3 className="mt-0.5 text-[15px] font-bold leading-snug text-ink-900">{title}</h3>
            </div>
            {done ? (
              <Chip tone="brand" className="shrink-0">
                <Check className="size-3" aria-hidden />
                {log!.status === 'resgatado' ? 'Resgatada' : 'Registrada'}
              </Chip>
            ) : (
              useLight && (
                <Chip tone="warm" className="shrink-0">
                  Modo leve
                </Chip>
              )
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] text-ink-500">{description}</p>
          <p className="mt-1 text-xs font-semibold text-brand-700">{portion}</p>
          {done && log?.completion && (
            <p className="mt-1 text-xs text-ink-400">Você {COMPLETION_LABEL[log.completion]}.</p>
          )}
        </div>
      </div>

      {!done && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-sage-100 bg-sage-50/50 px-4 py-2.5">
          <Button size="sm" onClick={onEaten}>
            <Check className="size-3.5" aria-hidden /> Comi isso
          </Button>
          <Button size="sm" variant="ghost" onClick={onAteOther}>
            Comi outra coisa
          </Button>
          <Button size="sm" variant="ghost" onClick={onNoAppetite}>
            <HeartOff className="size-3.5" aria-hidden /> Sem fome
          </Button>
          <Button size="sm" variant="ghost" onClick={onSubstitute}>
            <RefreshCw className="size-3.5" aria-hidden /> Trocar
          </Button>
          <Button size="sm" variant="ghost" onClick={onPhoto} aria-label="Registrar com foto">
            <Camera className="size-3.5" aria-hidden />
          </Button>
          <button
            onClick={() => setWhyOpen(true)}
            className="ml-auto flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-ink-400 hover:text-brand-700"
          >
            <CircleHelp className="size-3.5" aria-hidden /> Por quê?
          </button>
        </div>
      )}

      <Sheet open={whyOpen} onClose={() => setWhyOpen(false)} title="Por que essa sugestão?">
        <p className="text-sm leading-relaxed text-ink-700">{meal.reason}</p>
        {useLight && (
          <p className="mt-3 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm text-brand-800">
            Hoje seu plano está em modo apetite baixo, então mostramos a versão mais leve desta
            refeição. A versão completa continua disponível no seu plano.
          </p>
        )}
        <p className="mt-3 text-xs text-ink-400">
          Nada muda sem explicação — esse é um princípio do {`produto`}. Ajustes maiores passam
          sempre pela sua nutricionista.
        </p>
      </Sheet>
    </Card>
  )
}
