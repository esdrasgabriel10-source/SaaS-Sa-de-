import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { CoverageCategory } from '@/domain/types'

/**
 * "Cobertura do dia" — progressive, non-punitive states. Never red-as-failure;
 * level is also encoded by fill amount, not color alone.
 */

const LEVEL_META: Record<CoverageCategory['level'], { label: string; fill: number; cls: string }> = {
  presente: { label: 'Presente', fill: 1, cls: 'bg-brand-600' },
  parcial: { label: 'Parcial', fill: 0.55, cls: 'bg-brand-400' },
  a_caminho: { label: 'A caminho', fill: 0.18, cls: 'bg-sage-200' },
}

const ICONS: Record<CoverageCategory['key'], string> = {
  proteina: '🍳',
  hidratacao: '💧',
  vegetais: '🥬',
  frutas: '🍊',
  fibra: '🌾',
  variedade: '🎨',
}

export function CoverageGrid({ categories }: { categories: CoverageCategory[] }) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {categories.map((cat) => {
        const meta = LEVEL_META[cat.level]
        const open = openKey === cat.key
        return (
          <li key={cat.key} className="min-w-0">
            <button
              type="button"
              onClick={() => setOpenKey(open ? null : cat.key)}
              aria-expanded={open}
              className={cn(
                'w-full rounded-xl2 border bg-white p-3 text-left transition-all',
                open ? 'border-brand-300 shadow-lift' : 'border-sage-200/70 shadow-soft hover:border-brand-200',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-lg" aria-hidden>
                  {ICONS[cat.key]}
                </span>
                <ChevronDown
                  className={cn('size-3.5 text-ink-300 transition-transform', open && 'rotate-180')}
                  aria-hidden
                />
              </div>
              <p className="mt-1.5 truncate text-sm font-bold text-ink-900">{cat.label}</p>
              <p className="text-[11px] font-semibold text-ink-400">{meta.label}</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sage-100" aria-hidden>
                <div
                  className={cn('h-full rounded-full transition-all duration-500', meta.cls)}
                  style={{ width: `${meta.fill * 100}%` }}
                />
              </div>
              {open && (
                <div className="mt-2.5 border-t border-sage-100 pt-2">
                  {cat.contributors.length > 0 ? (
                    <ul className="space-y-1">
                      {cat.contributors.map((c) => (
                        <li key={c} className="text-xs text-ink-500">
                          {c}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-ink-400">
                      {cat.hint ?? 'Nada registrado ainda — sem pressa.'}
                    </p>
                  )}
                </div>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
