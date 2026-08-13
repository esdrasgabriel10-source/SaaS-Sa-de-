import type { ReactNode } from 'react'
import { Card } from '@/components/ui/Card'

/** Chart card: title + one-line PT-BR reading of the trend + the chart itself. */
export function TrendCard({
  title,
  reading,
  children,
}: {
  title: string
  reading: string
  children: ReactNode
}) {
  return (
    <Card className="p-4">
      <h3 className="text-sm font-bold text-ink-900">{title}</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{reading}</p>
      <div className="mt-4">{children}</div>
    </Card>
  )
}
