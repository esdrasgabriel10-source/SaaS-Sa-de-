/** Local-date helpers. Seed data is generated relative to "today" so the demo always feels current. */

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function daysAgoISO(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return toISODate(d)
}

export function daysAgoDateTime(n: number, time = '12:00'): string {
  return `${daysAgoISO(n)}T${time}:00`
}

export function diffDays(fromISO: string, toISO: string): number {
  const a = new Date(`${fromISO}T12:00:00`)
  const b = new Date(`${toISO}T12:00:00`)
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

export function weekdayName(iso: string): string {
  return WEEKDAYS[new Date(`${iso}T12:00:00`).getDay()]
}

export function formatShort(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

export function formatLong(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function formatDateTime(isoDateTime: string): string {
  const d = new Date(isoDateTime)
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) +
    ', ' +
    d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function relativeLabel(iso: string): string {
  const diff = diffDays(iso, todayISO())
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Ontem'
  if (diff < 7) return `Há ${diff} dias`
  if (diff < 14) return 'Semana passada'
  return formatShort(iso)
}

export function nowTime(): string {
  return new Date().toTimeString().slice(0, 5)
}

export function nowISO(): string {
  return new Date().toISOString()
}

export function greetingForNow(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}
