import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useDb } from '@/state/store'
import { PageHeader } from '@/components/ui/Display'
import { Input } from '@/components/ui/Form'
import { EmptyState } from '@/components/ui/Feedback'
import { buildQueueRows } from '@/components/pro/queue'
import { PatientRow } from '@/components/pro/PatientRow'

/** Searchable patient list — every row opens the professional patient page. */
export default function ProPacientesPage() {
  const db = useDb()
  const [query, setQuery] = useState('')

  const rows = useMemo(() => buildQueueRows(db), [db])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => r.name.toLowerCase().includes(q))
  }, [rows, query])

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Pacientes"
        subtitle={`${rows.length} pacientes ativos no seu painel`}
        className="animate-fade-up"
      />

      <div className="relative mt-5 max-w-md animate-fade-up">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-300"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar paciente pelo nome…"
          aria-label="Buscar paciente pelo nome"
          className="pl-10"
        />
      </div>

      <div className="mt-5 space-y-2.5">
        {filtered.map((row, i) => (
          <div key={row.id} className="animate-fade-up" style={{ animationDelay: `${i * 50}ms` }}>
            <PatientRow row={row} />
          </div>
        ))}
        {filtered.length === 0 && (
          <EmptyState
            emoji="🔍"
            title="Nenhum paciente encontrado"
            description={`Não encontramos ninguém com “${query.trim()}”. Confira a grafia ou limpe a busca.`}
          />
        )}
      </div>

      <p className="mt-4 text-xs text-ink-400">
        Ana Martins é a paciente completa deste protótipo — os demais são demonstrativos, com
        resumo somente leitura.
      </p>
    </div>
  )
}
