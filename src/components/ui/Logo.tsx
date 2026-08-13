import { cn } from '@/lib/cn'

/**
 * Inline brand mark. Rendered as SVG (not an <img src>) so the app works
 * from any host — including single-file builds with a strict CSP.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('shrink-0', className)}>
      <rect width="64" height="64" rx="16" fill="var(--color-brand-600)" />
      <path
        d="M20 46V22c0-2.2 1.8-4 4-4h.4c1.3 0 2.5.6 3.2 1.7L40 38V20a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v24c0 2.2-1.8 4-4 4h-.4c-1.3 0-2.5-.6-3.2-1.7L24 28v18a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2z"
        fill="#ffffff"
      />
      <circle cx="47" cy="17" r="5" fill="var(--color-brand-300)" />
    </svg>
  )
}
