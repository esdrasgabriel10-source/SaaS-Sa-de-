import { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { Textarea } from '@/components/ui/Form'
import { cn } from '@/lib/cn'

/**
 * Textarea with an optional microphone button. Uses the browser's
 * SpeechRecognition (pt-BR) when available; otherwise the mic is hidden and
 * plain typing works everywhere.
 */

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function VoiceTextInput({
  id,
  value,
  onChange,
  onVoiceUsed,
  placeholder,
  rows = 3,
}: {
  id: string
  value: string
  onChange: (next: string) => void
  /** called once when a voice transcript is appended */
  onVoiceUsed?: () => void
  placeholder?: string
  rows?: number
}) {
  const speechCtor = useMemo(getSpeechCtor, [])
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const valueRef = useRef(value)
  valueRef.current = value

  useEffect(() => {
    return () => recognitionRef.current?.abort()
  }, [])

  const stopListening = () => {
    recognitionRef.current?.stop()
    setListening(false)
  }

  const startListening = () => {
    if (!speechCtor) return
    const rec = new speechCtor()
    rec.lang = 'pt-BR'
    rec.interimResults = false
    rec.maxAlternatives = 1
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      if (transcript) {
        const current = valueRef.current
        onChange(current ? `${current} ${transcript}` : transcript)
        onVoiceUsed?.()
      }
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recognitionRef.current = rec
    setListening(true)
    rec.start()
  }

  return (
    <div className="relative">
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={speechCtor ? 'pr-14' : undefined}
      />
      {speechCtor && (
        <button
          type="button"
          onClick={listening ? stopListening : startListening}
          aria-label={listening ? 'Parar de ouvir' : 'Falar em vez de digitar'}
          aria-pressed={listening}
          className={cn(
            'absolute right-2.5 top-2.5 flex size-9 items-center justify-center rounded-full transition-colors',
            listening
              ? 'bg-warm-500 text-white'
              : 'bg-brand-50 text-brand-700 hover:bg-brand-100',
          )}
        >
          {listening ? <Square className="size-4" aria-hidden /> : <Mic className="size-4" aria-hidden />}
        </button>
      )}
      {listening && (
        <p className="mt-1.5 text-xs font-semibold text-warm-600" role="status">
          Ouvindo… fale o que você comeu e toque no quadrado para parar.
        </p>
      )}
    </div>
  )
}
