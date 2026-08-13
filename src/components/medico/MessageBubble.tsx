import { Paperclip } from 'lucide-react'
import type { Message } from '@/domain/types'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/dates'

/**
 * A single message in the physician inbox. Own messages (sent by the
 * physician) use the brand tone and align right.
 */
export function MessageBubble({ message, own }: { message: Message; own: boolean }) {
  return (
    <div className={cn('flex flex-col gap-1', own ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-xl2 px-4 py-2.5 text-sm leading-relaxed shadow-soft sm:max-w-[75%]',
          own
            ? 'rounded-br-md bg-brand-600 text-white'
            : 'rounded-bl-md border border-sage-200/70 bg-white text-ink-700',
        )}
      >
        {!own && (
          <p className="mb-0.5 text-[11px] font-bold text-brand-700">{message.senderName}</p>
        )}
        <p className="whitespace-pre-wrap">{message.body}</p>
        {message.attachment && (
          <span
            className={cn(
              'mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
              own ? 'bg-white/15 text-white' : 'bg-sage-100 text-ink-700',
            )}
          >
            <Paperclip className="size-3" aria-hidden />
            {message.attachment.label}
          </span>
        )}
      </div>
      <span className="px-1 text-[10px] text-ink-400">{formatDateTime(message.sentAt)}</span>
    </div>
  )
}
