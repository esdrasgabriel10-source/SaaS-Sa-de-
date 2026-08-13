import { ArrowRightLeft, NotebookPen, ClipboardCheck } from 'lucide-react'
import type { ProfessionalNote } from '@/domain/types'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { formatDateTime } from '@/lib/dates'

const KIND_META: Record<
  ProfessionalNote['kind'],
  { label: string; tone: 'sage' | 'brand' | 'warm'; Icon: typeof NotebookPen }
> = {
  nota: { label: 'Nota clínica', tone: 'sage', Icon: NotebookPen },
  revisao: { label: 'Revisão de plano', tone: 'brand', Icon: ClipboardCheck },
  handoff: { label: 'Encaminhamento', tone: 'warm', Icon: ArrowRightLeft },
}

/** A nutritionist note as seen by the physician. Handoffs get a warm highlight. */
export function NutriNoteCard({ note }: { note: ProfessionalNote }) {
  const { label, tone, Icon } = KIND_META[note.kind]
  const isHandoff = note.kind === 'handoff'
  return (
    <Card tone={isHandoff ? 'warm' : 'paper'} className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-[13px] font-bold text-ink-900">{note.authorName}</p>
        <span className="text-[11px] text-ink-400">{formatDateTime(note.createdAt)}</span>
      </div>
      <Chip tone={tone} className="mt-1.5">
        <Icon className="size-3" aria-hidden />
        {label}
      </Chip>
      <p className="mt-2.5 text-sm leading-relaxed text-ink-700">{note.body}</p>
    </Card>
  )
}
