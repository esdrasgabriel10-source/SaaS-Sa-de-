import { ChoiceChip } from '@/components/ui/Chip'

/** Wrapping multi-select chip group used across preference questions. */
export function ChipGrid({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: string[]
  value: string[]
  onChange: (next: string[]) => void
  ariaLabel: string
}) {
  const toggle = (opt: string) =>
    onChange(value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt])
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <ChoiceChip key={opt} selected={value.includes(opt)} onClick={() => toggle(opt)}>
          {opt}
        </ChoiceChip>
      ))}
    </div>
  )
}
