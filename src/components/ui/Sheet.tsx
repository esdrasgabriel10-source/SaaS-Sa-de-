import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SheetProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  /** bottom sheet on mobile, centered dialog on md+ */
  size?: 'md' | 'lg'
}

/**
 * Accessible bottom sheet (mobile) / dialog (desktop): focus trap, Escape to
 * close, scroll lock, backdrop click.
 */
export function Sheet({ open, onClose, title, children, size = 'md' }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const previouslyFocused = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    previouslyFocused.current = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    panel?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key === 'Tab' && panel) {
        const focusables = panel.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      previouslyFocused.current?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center">
      <button
        aria-label="Fechar"
        tabIndex={-1}
        className="absolute inset-0 bg-ink-900/40 animate-fade-in cursor-default"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          'relative w-full bg-white shadow-sheet outline-none',
          'rounded-t-xl3 md:rounded-xl3 animate-sheet-up md:animate-pop',
          'max-h-[88dvh] overflow-y-auto overscroll-contain pb-safe',
          size === 'md' ? 'md:max-w-lg' : 'md:max-w-2xl',
        )}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur rounded-t-xl3">
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-sage-200 md:hidden" aria-hidden />
          <div className="flex items-center justify-between px-5 pt-3 pb-2">
            {title ? (
              <h2 className="text-lg font-bold text-ink-900">{title}</h2>
            ) : (
              <span aria-hidden />
            )}
            <button
              onClick={onClose}
              aria-label="Fechar"
              className="rounded-full p-2 text-ink-500 hover:bg-sage-100 hover:text-ink-700 transition-colors"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
