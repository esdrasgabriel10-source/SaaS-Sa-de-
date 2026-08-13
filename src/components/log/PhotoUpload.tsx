import { useState, type ChangeEvent, type DragEvent } from 'react'
import { Camera, ImagePlus, X } from 'lucide-react'
import { cn } from '@/lib/cn'

/**
 * Photo picker for meal logging: tap to choose on mobile, drag & drop on
 * desktop. Shows a local preview (object URL managed by the parent).
 */
export function PhotoUpload({
  id,
  label,
  hint,
  previewUrl,
  previewAlt = 'Prévia da foto enviada',
  onSelect,
  onClear,
  icon = 'camera',
  compact = false,
  className,
}: {
  id: string
  label: string
  hint?: string
  previewUrl?: string | null
  previewAlt?: string
  onSelect: (file: File) => void
  onClear?: () => void
  icon?: 'camera' | 'image'
  compact?: boolean
  className?: string
}) {
  const [dragging, setDragging] = useState(false)
  const Icon = icon === 'camera' ? Camera : ImagePlus

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onSelect(file)
    e.target.value = ''
  }

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith('image/')) onSelect(file)
  }

  if (previewUrl) {
    return (
      <div className={cn('relative overflow-hidden rounded-xl2 border border-sage-200', className)}>
        <img
          src={previewUrl}
          alt={previewAlt}
          className={cn('w-full object-cover', compact ? 'max-h-40' : 'max-h-64')}
        />
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Remover foto"
            className="absolute right-2 top-2 rounded-full bg-ink-900/70 p-1.5 text-white transition-colors hover:bg-ink-900"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
    )
  }

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl2 border-2 border-dashed text-center transition-colors',
        compact ? 'px-4 py-5' : 'px-6 py-9',
        dragging
          ? 'border-brand-500 bg-brand-50'
          : 'border-sage-200 bg-sage-50/60 hover:border-brand-300 hover:bg-brand-50/50',
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-white text-brand-700 shadow-soft">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="text-sm font-bold text-ink-900">{label}</span>
      {hint && <span className="max-w-xs text-xs text-ink-500">{hint}</span>}
      <input
        id={id}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleChange}
        aria-label={label}
      />
    </label>
  )
}
