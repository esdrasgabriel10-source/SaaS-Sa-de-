import type { MealCompletionLevel, MealSlot } from '@/domain/types'
import { ChoiceChip } from '@/components/ui/Chip'
import { COMPLETION_OPTIONS, SLOT_OPTIONS } from './helpers'

/** Chip row for "quanto você conseguiu comer?" — ranges, never percentages. */
export function CompletionChips({
  value,
  onChange,
}: {
  value: MealCompletionLevel | null
  onChange: (v: MealCompletionLevel) => void
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Quanto você conseguiu comer">
      {COMPLETION_OPTIONS.map((opt) => (
        <ChoiceChip key={opt.value} selected={value === opt.value} onClick={() => onChange(opt.value)}>
          {opt.label}
        </ChoiceChip>
      ))}
    </div>
  )
}

/** Chip row to pick which meal of the day this log belongs to. */
export function SlotChips({
  value,
  onChange,
}: {
  value: MealSlot
  onChange: (v: MealSlot) => void
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Qual refeição">
      {SLOT_OPTIONS.map((opt) => (
        <ChoiceChip key={opt.value} selected={value === opt.value} onClick={() => onChange(opt.value)}>
          {opt.label}
        </ChoiceChip>
      ))}
    </div>
  )
}
