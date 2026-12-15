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
  /** powód, dla którego model nie rozpisał notatki, jeśli zawiódł */
  problem?: string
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

const voiceHeaders = (day: ISODate | null) => ({
  Authorization: `Bearer ${session() ?? ''}`,
  'X-Today': today(),
  ...(day ? { 'X-Day': day } : {}),
})

/** Wysyła gotową transkrypcję (z trybu na żywo); serwer oddaje zadania do zatwierdzenia. */
export async function sendTranscript(transcript: string, day: ISODate | null): Promise<VoiceResult> {
  const res = await fetch('/api/voice/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...voiceHeaders(day) },
    body: JSON.stringify({ transcript }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? t('Nie udało się przetworzyć nagrania.'))
  return data as VoiceResult
}

export interface Capture {
  /** true = słowa pojawiają się na ekranie w trakcie mówienia */
  live: boolean
  /** Kończy nagranie i oddaje zadania do zatwierdzenia. */
  finish: (day: ISODate | null) => Promise<VoiceResult>
  cancel: () => void
}

/** Transkrypcja na żywo (ElevenLabs Scribe Realtime). Rzuca, gdy nie da się jej uruchomić. */
async function startLive(onText: (text: string) => void): Promise<Capture> {
  const res = await fetch('/api/voice/token', { method: 'POST', headers: { Authorization: `Bearer ${session() ?? ''}` } })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.token) throw new Error(data?.error ?? 'token')
  const { Scribe, RealtimeEvents, CommitStrategy } = await import('@elevenlabs/client')
  const done: string[] = []
  let partial = ''
  const text = () => [...done, partial].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  const conn = Scribe.connect({
    token: data.token,
    modelId: data.model || 'scribe_v2_realtime',
    commitStrategy: CommitStrategy.VAD,
    vadSilenceThresholdSecs: 1,
    microphone: { echoCancellation: true, noiseSuppression: true },
  })
  let closed = false
  let failed: ((e: Error) => void) | null = null
  conn.on(RealtimeEvents.PARTIAL_TRANSCRIPT, (m) => {
    partial = m.text ?? ''
    onText(text())
  })
  conn.on(RealtimeEvents.COMMITTED_TRANSCRIPT, (m) => {
    if (m.text?.trim()) done.push(m.text.trim())
    partial = ''
    onText(text())
  })
  conn.on(RealtimeEvents.ERROR, () => failed?.(new Error('scribe')))
  conn.on(RealtimeEvents.CLOSE, () => {
    closed = true
    failed?.(new Error('closed'))
  })
  const close = () => {
    if (!closed) conn.close()
    closed = true
  }
  // start liczy się dopiero, gdy serwer potwierdzi sesję - inaczej wracamy do zwykłego nagrania
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), 7000)
    failed = (e) => {
      clearTimeout(timer)
      reject(e)
    }
    conn.on(RealtimeEvents.SESSION_STARTED, () => {
      clearTimeout(timer)
      resolve()
    })
  }).catch((e) => {
    close()
    throw e
  })
  failed = null
  return {
    live: true,
    finish: async (day) => {
      // chwila na dokończenie ostatnich słów; niezatwierdzony fragment bierzemy z podglądu
      if (!closed) await new Promise((r) => setTimeout(r, 900))
      close()
      const transcript = text()
      if (!transcript) throw new Error(t('Nie usłyszałem żadnych słów. Spróbuj nagrać jeszcze raz.'))
      return sendTranscript(transcript, day)
    },
    cancel: close,
  }
}

/** Zaczyna notatkę: na żywo, a gdy to niemożliwe - zwykłe nagranie przepisywane po zakończeniu. */
export async function startCapture(onText: (text: string) => void): Promise<Capture> {
  // najpierw zgoda na mikrofon, żeby jej brak dał jasny komunikat, a nie ciche przejście na zapas
  const probe = await navigator.mediaDevices.getUserMedia({ audio: true })
  probe.getTracks().forEach((tr) => tr.stop())
  try {
    return await startLive(onText)
  } catch {
    const rec = await startRecording()
    return { live: false, finish: async (day) => sendVoice(await rec.stop(), day), cancel: rec.cancel }
  }
}
