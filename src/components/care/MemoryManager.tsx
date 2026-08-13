import { useState } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { AIMemoryItem } from '@/domain/types'
import { useAppStore, useDb } from '@/state/store'
import { brand } from '@/config/brand'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Form'
import { EmptyState } from '@/components/ui/Feedback'

/**
 * "O que a Nura sabe sobre mim" — full transparency over the assistant's
 * memory: every item can be edited, removed, or added by the patient.
 */

const SOURCE_LABEL: Record<AIMemoryItem['source'], { label: string; tone: 'sage' | 'brand' | 'plain' }> = {
  onboarding: { label: 'Do seu onboarding', tone: 'sage' },
  observado: { label: 'Observado nos registros', tone: 'brand' },
  correcao: { label: 'Corrigido por você', tone: 'plain' },
  manual: { label: 'Adicionado por você', tone: 'plain' },
}

function MemoryRow({ item }: { item: AIMemoryItem }) {
  const updateMemory = useAppStore((s) => s.updateMemory)
  const removeMemory = useAppStore((s) => s.removeMemory)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(item.text)

  const save = () => {
    const text = draft.trim()
    if (text.length > 0) updateMemory(item.id, text)
    setEditing(false)
  }

  return (
    <li className="rounded-xl2 border border-sage-200/70 bg-white p-3.5">
      {editing ? (
        <div className="space-y-2">
          <label htmlFor={`mem-edit-${item.id}`} className="sr-only">
            Editar memória
          </label>
          <Input
            id={`mem-edit-${item.id}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
            }}
            autoFocus
          />
          <div className="flex gap-1.5">
            <Button size="sm" onClick={save} disabled={draft.trim().length === 0}>
              <Check className="size-3.5" aria-hidden /> Salvar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDraft(item.text)
                setEditing(false)
              }}
            >
              <X className="size-3.5" aria-hidden /> Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm leading-relaxed text-ink-900">{item.text}</p>
            <Chip tone={SOURCE_LABEL[item.source].tone} className="mt-1.5">
              {SOURCE_LABEL[item.source].label}
            </Chip>
          </div>
          <div className="flex shrink-0 gap-0.5">
            <button
              onClick={() => setEditing(true)}
              aria-label={`Editar: ${item.text}`}
              className="rounded-full p-2 text-ink-400 transition-colors hover:bg-sage-100 hover:text-ink-700"
            >
              <Pencil className="size-4" aria-hidden />
            </button>
            <button
              onClick={() => removeMemory(item.id)}
              aria-label={`Remover: ${item.text}`}
              className="rounded-full p-2 text-ink-400 transition-colors hover:bg-warm-50 hover:text-warm-600"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

export function MemoryManager() {
  const db = useDb()
  const addMemory = useAppStore((s) => s.addMemory)
  const [newText, setNewText] = useState('')

  const add = () => {
    const text = newText.trim()
    if (text.length === 0) return
    addMemory(text, 'manual')
    setNewText('')
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-ink-500">
        Personalização sem mistério: tudo o que a {brand.assistantShortName} usa para adaptar as
        sugestões está aqui. Você pode corrigir, remover ou adicionar o que quiser — nada fica
        escondido.
      </p>

      {db.aiMemory.length === 0 ? (
        <EmptyState
          emoji="🌱"
          title="Nenhuma memória por aqui"
          description={`A ${brand.assistantShortName} vai reaprender aos poucos com seus registros — ou adicione algo abaixo.`}
        />
      ) : (
        <ul className="space-y-2">
          {db.aiMemory.map((item) => (
            <MemoryRow key={item.id} item={item} />
          ))}
        </ul>
      )}

      <div className="rounded-xl2 bg-sage-50 p-3.5">
        <label htmlFor="mem-add" className="block text-sm font-semibold text-ink-700">
          Adicionar algo que a {brand.assistantShortName} deveria saber
        </label>
        <div className="mt-2 flex gap-2">
          <Input
            id="mem-add"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') add()
            }}
            placeholder="Ex.: prefiro jantar bem cedo"
          />
          <Button onClick={add} disabled={newText.trim().length === 0} aria-label="Adicionar memória">
            <Plus className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  )
}
