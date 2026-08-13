import { useMemo, useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { DetectedFood } from '@/services/ai'
import { FOODS } from '@/data/foods'
import { Input } from '@/components/ui/Form'
import { emojiFor, guessTags } from './helpers'

/**
 * Editable list of foods in a meal being logged: remove what the analysis got
 * wrong, add what it missed (with suggestions from the food catalog).
 */
export function FoodItemsEditor({
  items,
  onChange,
  addPlaceholder = 'Adicionar alimento…',
}: {
  items: DetectedFood[]
  onChange: (next: DetectedFood[]) => void
  addPlaceholder?: string
}) {
  const [query, setQuery] = useState('')

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    return FOODS.filter(
      (f) =>
        f.name.toLowerCase().includes(q) &&
        !items.some((i) => i.name.toLowerCase() === f.name.toLowerCase()),
    ).slice(0, 5)
  }, [query, items])

  const remove = (name: string) => onChange(items.filter((i) => i.name !== name))

  const add = (food: DetectedFood) => {
    if (items.some((i) => i.name.toLowerCase() === food.name.toLowerCase())) return
    onChange([...items, food])
    setQuery('')
  }

  const addFromQuery = () => {
    const name = query.trim()
    if (name.length < 2) return
    const catalog = suggestions[0]
    if (catalog && catalog.name.toLowerCase() === name.toLowerCase()) {
      add({ name: catalog.name, tags: catalog.tags })
    } else {
      add({ name, tags: guessTags(name) })
    }
  }

  return (
    <div className="space-y-3">
      {items.length > 0 ? (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li
              key={item.name}
              className="flex items-center gap-3 rounded-xl border border-sage-200 bg-white px-3.5 py-2.5"
            >
              <span className="text-lg leading-none" aria-hidden>
                {emojiFor(item.name)}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-900">
                {item.name}
              </span>
              <button
                type="button"
                onClick={() => remove(item.name)}
                aria-label={`Remover ${item.name}`}
                className="rounded-full p-1.5 text-ink-400 transition-colors hover:bg-sage-100 hover:text-ink-700"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-sage-50 px-3.5 py-3 text-sm text-ink-500">
          Nenhum alimento na lista ainda — adicione abaixo o que você comeu.
        </p>
      )}

      <div>
        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addFromQuery()
              }
            }}
            placeholder={addPlaceholder}
            aria-label="Adicionar alimento"
          />
          <button
            type="button"
            onClick={addFromQuery}
            disabled={query.trim().length < 2}
            aria-label="Adicionar alimento digitado"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition-colors hover:bg-brand-100 disabled:cursor-not-allowed disabled:text-ink-300"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
        {suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {suggestions.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => add({ name: f.name, tags: f.tags })}
                className="rounded-full border border-sage-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-400 hover:bg-brand-50"
              >
                {f.emoji} {f.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
