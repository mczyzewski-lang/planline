import { addDays, toISO, toRFC3339, endTime, type ISODate } from './dates'
import type { GoogleEvent, Task, User } from './store'

/**
 * Integracja z Kalendarzem Google w całości po stronie przeglądarki
 * (Google Identity Services + Calendar REST API) — bez własnego backendu.
 * Wymaga OAuth Client ID typu „Web application” wpisanego w ustawieniach.
 */
const SCOPE = 'openid email profile https://www.googleapis.com/auth/calendar.events'
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
const TOKEN_KEY = 'planline:gtoken'

declare const google: any

interface Token {
  value: string
  exp: number
}

let gisLoading: Promise<void> | null = null

function loadGis(): Promise<void> {
  gisLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      gisLoading = null
      reject(new Error('Nie udało się wczytać logowania Google. Sprawdź połączenie.'))
    }
    document.head.appendChild(s)
  })
  return gisLoading
}

function storedToken(): string | null {
  try {
    const t: Token | null = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? 'null')
    return t && t.exp > Date.now() + 60_000 ? t.value : null
  } catch {
    return null
  }
}

export const hasToken = () => storedToken() !== null
/** Ważny token Google (albo null) — serwer Planline potwierdza nim tożsamość. */
export const accessToken = () => storedToken()

/**
 * Logowanie kontem Google: jedno okno zgody daje profil (imię, e-mail, zdjęcie) i dostęp do kalendarza.
 * Musi być wywołane z kliknięcia użytkownika (popup). `hint` pomija wybór konta przy ponownym logowaniu.
 */
export async function connect(clientId: string, hint?: string): Promise<User> {
  await loadGis()
  await new Promise<void>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (r: any) => {
        if (r.error) return reject(new Error(r.error_description || r.error))
        const token: Token = { value: r.access_token, exp: Date.now() + Number(r.expires_in) * 1000 }
        sessionStorage.setItem(TOKEN_KEY, JSON.stringify(token))
        resolve()
      },
      error_callback: (e: any) =>
        reject(
          new Error(
            e?.type === 'popup_closed'
              ? 'Okno logowania zostało zamknięte.'
              : e?.type === 'popup_failed_to_open'
                ? 'Przeglądarka zablokowała okno logowania — zezwól na wyskakujące okna.'
                : 'Logowanie Google nie powiodło się.',
          ),
        ),
    })
    client.requestAccessToken({ prompt: '', hint })
  })
  const info = await call('https://www.googleapis.com/oauth2/v3/userinfo')
  return { name: info.name || info.email, email: info.email, picture: info.picture }
}

export function disconnect() {
  const t = storedToken()
  sessionStorage.removeItem(TOKEN_KEY)
  if (t && typeof google !== 'undefined') google.accounts.oauth2.revoke(t, () => {})
}

export class AuthExpired extends Error {
  constructor() {
    super('Dostęp do Kalendarza Google wygasł — odnów go w ustawieniach.')
  }
}

async function call(url: string, init?: RequestInit) {
  const token = storedToken()
  if (!token) throw new AuthExpired()
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
  if (res.status === 401) {
    sessionStorage.removeItem(TOKEN_KEY)
    throw new AuthExpired()
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error?.message ?? `Google Calendar: błąd ${res.status}`)
  }
  return res.json()
}

function mapEvent(e: any): GoogleEvent | null {
  if (e.status === 'cancelled') return null
  if (e.eventType && e.eventType !== 'default') return null // bez „poza biurem”, lokalizacji pracy itp.
  const people: any[] = e.attendees ?? []
  if (people.find((a) => a.self)?.responseStatus === 'declined') return null

  let date: ISODate
  let time: string | null = null
  let duration: number | null = null
  if (e.start?.dateTime) {
    const s = new Date(e.start.dateTime)
    const end = new Date(e.end?.dateTime ?? e.start.dateTime)
    date = toISO(s)
    time = `${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`
    duration = Math.round((end.getTime() - s.getTime()) / 60_000) || null
  } else if (e.start?.date) {
    date = e.start.date
  } else {
    return null
  }

  const video = e.conferenceData?.entryPoints?.find((p: any) => p.entryPointType === 'video')?.uri
  const rooms = people.filter((a) => a.resource).map((a) => a.displayName || a.email)
  return {
    id: e.id,
    title: e.summary || '(bez tytułu)',
    date,
    time,
    duration,
    meetLink: e.hangoutLink ?? video,
    room: rooms.join(', ') || e.location || undefined,
    organizer: e.organizer?.displayName || e.organizer?.email,
    attendees: people.filter((a) => !a.resource && !a.self).map((a) => a.displayName || a.email),
    htmlLink: e.htmlLink,
  }
}

/** Wydarzenia z głównego kalendarza dla zakresu [from, to). */
export async function listEvents(from: ISODate, to: ISODate): Promise<GoogleEvent[]> {
  const out: GoogleEvent[] = []
  let pageToken: string | undefined
  do {
    const q = new URLSearchParams({
      timeMin: toRFC3339(from, '00:00'),
      timeMax: toRFC3339(to, '00:00'),
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '250',
    })
    if (pageToken) q.set('pageToken', pageToken)
    const data = await call(`${API}?${q}`)
    for (const item of data.items ?? []) {
      const ev = mapEvent(item)
      if (ev) out.push(ev)
    }
    pageToken = data.nextPageToken
  } while (pageToken)
  return out
}

/** Tworzy w Kalendarzu wydarzenie z linkiem Google Meet na podstawie zadania. */
export async function createMeet(task: Task): Promise<GoogleEvent> {
  if (!task.date || !task.time) throw new Error('Ustaw datę i godzinę, aby utworzyć spotkanie.')
  const duration = task.duration ?? 30
  const end = endTime(task.time, duration)
  const endDate = end < task.time ? addDays(task.date, 1) : task.date
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const data = await call(`${API}?conferenceDataVersion=1`, {
    method: 'POST',
    body: JSON.stringify({
      summary: task.title,
      description: task.notes || undefined,
      start: { dateTime: toRFC3339(task.date, task.time), timeZone },
      end: { dateTime: toRFC3339(endDate, end), timeZone },
      conferenceData: {
        createRequest: { requestId: `planline-${task.id}`, conferenceSolutionKey: { type: 'hangoutsMeet' } },
      },
    }),
  })
  const ev = mapEvent(data)
  if (!ev) throw new Error('Google nie zwróciło utworzonego wydarzenia.')
  return ev
}
