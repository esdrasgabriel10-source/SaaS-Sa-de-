import { useId, type ReactNode } from 'react'

/**
 * One question per screen: kicker, question, optional context line, the
 * answer controls and a footer pinned to the bottom of the viewport.
 */
export function StepScreen({
  kicker,
  title,
  subtitle,
  children,
  footer,
}: {
  kicker?: string
  title: string
  subtitle?: string
  children?: ReactNode
  footer?: ReactNode
}) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-1 animate-fade-up flex-col">
      {kicker && (
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
          {kicker}
        </p>
      )}
      <h1
        id={headingId}
        className="mt-1 text-[22px] font-extrabold leading-snug tracking-tight text-ink-900 text-balance"
      >
        {title}
      </h1>
      {subtitle && <p className="mt-2 text-sm leading-relaxed text-ink-500">{subtitle}</p>}
      {children && <div className="mt-6">{children}</div>}
      {footer && <div className="mt-auto pt-8">{footer}</div>}
    </section>
  )
}
