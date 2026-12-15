import { useSyncExternalStore } from 'react'
import { t } from './i18n'
import { today, type ISODate } from './dates'
import { api, session } from './social'

export interface VoiceTask {
  title: string
  date: ISODate | null
  time: string | null
  duration: number | null
  notes: string
}
export interface VoiceResult {
  transcript: string
  tasks: VoiceTask[]
  /** false = notatka trafiła w całości do jednego zadania (bez rozpisania przez model) */
  smart: boolean
}

/** Najdłuższe nagranie; dłuższe zatrzymuje się samo. */
export const VOICE_MAX_SECONDS = 120

// --- czy notatki głosowe są włączone na serwerze (klucz wklejony w /admin) ---

let enabled = false
let checkedAt = 0
const listeners = new Set<() => void>()

export function checkVoice() {
  if (!session() || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return
  if (Date.now() - checkedAt < 60_000) return
  checkedAt = Date.now()
  api<{ enabled: boolean }>('GET', '/voice/status')
    .then((r) => {
      if (r.enabled === enabled) return
      enabled = r.enabled
      listeners.forEach((l) => l())
    })
    .catch(() => {
      /* brak serwera albo sesji - mikrofon zostaje ukryty */
    })
}

export const useVoiceEnabled = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => enabled,
  )

const MIMES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

export interface Recording {
  /** Kończy nagranie i oddaje dźwięk. */
  stop: () => Promise<Blob>
  /** Porzuca nagranie i zwalnia mikrofon. */
  cancel: () => void
}

export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const mimeType = MIMES.find((m) => MediaRecorder.isTypeSupported(m))
  const rec = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32_000 } : undefined)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data)
  }
  const release = () => stream.getTracks().forEach((t) => t.stop())
  rec.start(1000)
  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        rec.onstop = () => {
          release()
          resolve(new Blob(chunks, { type: (rec.mimeType || mimeType || 'audio/webm').split(';')[0] }))
        }
        if (rec.state === 'inactive') rec.onstop?.(new Event('stop'))
        else rec.stop()
      }),
    cancel: () => {
      rec.onstop = null
      if (rec.state !== 'inactive') rec.stop()
      release()
    },
  }
}

/** Wysyła nagranie; serwer oddaje transkrypcję i zadania do zatwierdzenia. */
export async function sendVoice(audio: Blob, day: ISODate | null): Promise<VoiceResult> {
  const res = await fetch('/api/voice', {
    method: 'POST',
    headers: {
      'Content-Type': audio.type || 'audio/webm',
      Authorization: `Bearer ${session() ?? ''}`,
      'X-Today': today(),
      ...(day ? { 'X-Day': day } : {}),
    },
    body: audio,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? t('Nie udało się wysłać nagrania.'))
  return data as VoiceResult
}
