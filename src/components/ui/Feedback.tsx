import type { ReactNode } from 'react'
import { CircleAlert, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-xl bg-sage-100', className)} />
}

export function EmptyState({
  emoji,
  title,
  description,
  action,
  className,
}: {
  emoji: string
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center gap-2 rounded-xl2 bg-sage-50 px-6 py-10 text-center', className)}>
      <span className="text-3xl" aria-hidden>
        {emoji}
      </span>
      <p className="font-bold text-ink-900">{title}</p>
      <p className="max-w-sm text-sm text-ink-500">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = 'Algo não saiu como esperado',
  description = 'Não foi possível carregar esta parte. Tente novamente.',
  onRetry,
}: {
  title?: string
  description?: string
  onRetry?: () => void
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-xl2 bg-warm-50 px-6 py-8 text-center">
      <CircleAlert className="size-6 text-warm-600" aria-hidden />
      <p className="font-bold text-ink-900">{title}</p>
      <p className="max-w-sm text-sm text-ink-500">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-1">
          <RefreshCw className="size-4" aria-hidden /> Tentar novamente
        </Button>
      )}
    </div>
  )
}

/** thinking indicator for AI responses */
export function AITyping() {
  return (
    <div className="flex items-center gap-1.5 px-1 py-2" role="status" aria-label="Nura está pensando">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 animate-pulse rounded-full bg-brand-400"
          style={{ animationDelay: `${i * 180}ms` }}
        />
      ))}
    </div>
  )
}
