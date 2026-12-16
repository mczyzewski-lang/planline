import { rememberCalendar } from './contacts'
import { t } from './i18n'
import { addDays, toISO, toRFC3339, endTime, type ISODate } from './dates'
import type { GoogleEvent, Task, User } from './store'

/**
 * Integracja z Kalendarzem Google (Google Identity Services + Calendar REST API).
 * Gdy serwer ma sekret klienta OAuth, logowanie idzie kodem: serwer zachowuje token odświeżania
 * i wydaje świeży dostęp do kalendarza bez okna logowania. Bez sekretu zostaje tryb przeglądarkowy,
 * w którym dostęp wygasa po godzinie.
 */
const SCOPE = 'openid email profile https://www.googleapis.com/auth/calendar.events'
/** Dodatkowa zgoda, o którą prosimy dopiero, gdy użytkownik włączy podpowiedzi z kontaktów. */
const CONTACTS_SCOPE = 'https://www.googleapis.com/auth/contacts.readonly https://www.googleapis.com/auth/contacts.other.readonly'
const PEOPLE = 'https://people.googleapis.com/v1'
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
const TOKEN_KEY = 'planline:gtoken'
/** Serwer ma token odświeżania tego konta - dostęp do kalendarza odnawia się sam. */
const RENEWABLE_KEY = 'planline:grenew'
const SESSION_KEY = 'planline:session'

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
      reject(new Error(t('Nie udało się wczytać logowania Google. Sprawdź połączenie.')))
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

const renewable = () => localStorage.getItem(RENEWABLE_KEY) === '1' && !!localStorage.getItem(SESSION_KEY)
export const isRenewable = renewable
/** Czy kalendarz jest dostępny: jest ważny token albo serwer potrafi wydać nowy. */
export const hasToken = () => storedToken() !== null || renewable()

const saveToken = (value: string, expiresIn: number) =>
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ value, exp: Date.now() + expiresIn * 1000 } satisfies Token))

let offlineMode: Promise<boolean> | null = null
/** Czy serwer obsługuje logowanie kodem (ma sekret klienta). Pytamy raz, zawczasu - okno logowania musi otworzyć się od razu po kliknięciu. */
export const offlineAvailable = () =>
  (offlineMode ??= fetch('/api/auth/config')
    .then((r) => (r.ok ? r.json() : null))
    .then((c) => c?.offline === true)
    .catch(() => false))

let renewing: Promise<string | null> | null = null
/** Ważny token kalendarza; gdy lokalny wygasł, prosi serwer o nowy. */
async function freshToken(): Promise<string | null> {
  const t = storedToken()
  if (t || !renewable()) return t
  renewing ??= (async () => {
    try {
      const res = await fetch('/api/auth/google/token', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem(SESSION_KEY)}` } })
      // 401: sesja Planline wygasła, 409: Google cofnęło dostęp - w obu przypadkach potrzebne jest ponowne połączenie
      if (res.status === 401 || res.status === 409) localStorage.removeItem(RENEWABLE_KEY)
      if (!res.ok) return null
      const d = await res.json()
      saveToken(d.accessToken, d.expiresIn)
      return d.accessToken as string
    } catch {
      return null
    } finally {
      renewing = null
    }
  })()
  return renewing
}
/** Ważny token Google (albo null) - serwer Planline potwierdza nim tożsamość. */
export const accessToken = () => storedToken()

/**
 * Logowanie kontem Google: jedno okno zgody daje profil (imię, e-mail, zdjęcie) i dostęp do kalendarza.
 * Musi być wywołane z kliknięcia użytkownika (popup). `hint` pomija wybór konta przy ponownym logowaniu.
 */
export async function connect(clientId: string, hint?: string, contacts = false): Promise<{ user: User; session?: string }> {
  // wcześniej udzielone zgody zostają (include_granted_scopes), więc kontakty dopisujemy tylko raz
  const scope = contacts ? `${SCOPE} ${CONTACTS_SCOPE}` : SCOPE
  const [offline] = await Promise.all([offlineAvailable(), loadGis()])
  const onError = (reject: (e: Error) => void) => (e: any) =>
    reject(
      new Error(
        e?.type === 'popup_closed'
          ? t('Okno logowania zostało zamknięte.')
          : e?.type === 'popup_failed_to_open'
            ? t('Przeglądarka zablokowała okno logowania - zezwól na wyskakujące okna.')
            : t('Logowanie Google nie powiodło się.'),
      ),
    )
  if (offline) {
    const code = await new Promise<string>((resolve, reject) => {
      google.accounts.oauth2
        .initCodeClient({
          client_id: clientId,
          scope,
          include_granted_scopes: true,
          ux_mode: 'popup',
          login_hint: hint,
          callback: (r: any) => (r.error || !r.code ? reject(new Error(r.error_description || r.error || t('Logowanie Google nie powiodło się.'))) : resolve(r.code)),
          error_callback: onError(reject),
        })
        .requestCode()
    })
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XmlHttpRequest' },
      body: JSON.stringify({ code }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new Error(data?.error ?? t('Nie udało się połączyć z serwerem.'))
    saveToken(data.google.accessToken, data.google.expiresIn)
    if (data.renewable) localStorage.setItem(RENEWABLE_KEY, '1')
    else localStorage.removeItem(RENEWABLE_KEY)
    return { user: { name: data.user.name, email: data.user.email, picture: data.user.picture ?? undefined }, session: data.token }
  }
  await new Promise<void>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope,
      include_granted_scopes: true,
      callback: (r: any) => {
        if (r.error) return reject(new Error(r.error_description || r.error))
        saveToken(r.access_token, Number(r.expires_in))
        resolve()
      },
      error_callback: onError(reject),
    })
    client.requestAccessToken({ prompt: '', hint })
  })
  localStorage.removeItem(RENEWABLE_KEY)
  const info = await call('https://www.googleapis.com/oauth2/v3/userinfo')
  return { user: { name: info.name || info.email, email: info.email, picture: info.picture } }
}

export function disconnect() {
  const t = storedToken()
  const keep = localStorage.getItem(RENEWABLE_KEY) === '1'
  sessionStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(RENEWABLE_KEY)
  // cofnięcie tokenu unieważnia też token odświeżania, z którego korzystają inne urządzenia - wtedy tylko zapominamy lokalny
  if (t && !keep && typeof google !== 'undefined') google.accounts.oauth2.revoke(t, () => {})
}

export class AuthExpired extends Error {
  constructor() {
    super(t('Dostęp do Kalendarza Google wygasł - odnów go w ustawieniach.'))
  }
}

async function call(url: string, init?: RequestInit) {
  const send = async () => {
    const token = await freshToken()
    if (!token) throw new AuthExpired()
    return fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } })
  }
  let res = await send()
  if (res.status === 401) {
    // token odrzucony przed czasem - jedna próba z nowym od serwera
    sessionStorage.removeItem(TOKEN_KEY)
    res = await send()
    if (res.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY)
      throw new AuthExpired()
    }
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw Object.assign(new Error(body?.error?.message ?? t('Google Calendar: błąd {status}', { status: res.status })), { status: res.status })
  }
  return res.status === 204 ? null : res.json()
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
    title: e.summary || t('(bez tytułu)'),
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
  const people: { email?: string; name?: string }[] = []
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
      if (!ev) continue
      out.push(ev)
      // z kim się spotykasz - podpowiedzi przy zapraszaniu gości (zostają w przeglądarce)
      for (const a of item.attendees ?? []) if (!a.resource && !a.self) people.push({ email: a.email, name: a.displayName })
      if (item.organizer && !item.organizer.self) people.push({ email: item.organizer.email, name: item.organizer.displayName })
    }
    pageToken = data.nextPageToken
  } while (pageToken)
  rememberCalendar(people.filter((p) => !p.email?.endsWith('calendar.google.com')))
  return out
}

/** Tworzy w Kalendarzu wydarzenie z linkiem Google Meet na podstawie zadania. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const isEmail = (v: string) => EMAIL.test(v.trim())

function eventTimes(task: Task) {
  const duration = task.duration ?? 30
  const end = endTime(task.time!, duration)
  const endDate = end < task.time! ? addDays(task.date!, 1) : task.date!
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return { start: { dateTime: toRFC3339(task.date!, task.time!), timeZone }, end: { dateTime: toRFC3339(endDate, end), timeZone } }
}

/** Przenosi zmianę tytułu albo terminu zadania do wydarzenia, które Planline utworzył w Kalendarzu. */
export async function updateEvent(id: string, task: Task): Promise<void> {
  if (!task.date || !task.time) return
  await call(`${API}/${encodeURIComponent(id)}?sendUpdates=all`, {
    method: 'PATCH',
    body: JSON.stringify({ summary: task.title, ...eventTimes(task) }),
  })
}

/** Dopisuje gościa do wydarzenia; Google wysyła mu zaproszenie e-mailem. */
export async function inviteGuest(id: string, email: string): Promise<GoogleEvent> {
  const url = `${API}/${encodeURIComponent(id)}`
  const current = await call(url)
  const attendees: any[] = current.attendees ?? []
  if (!attendees.some((a) => a.email?.toLowerCase() === email.toLowerCase())) attendees.push({ email })
  const data = await call(`${url}?sendUpdates=all&conferenceDataVersion=1`, { method: 'PATCH', body: JSON.stringify({ attendees }) })
  const ev = mapEvent(data)
  if (!ev) throw new Error(t('Google nie zwróciło wydarzenia.'))
  return ev
}

/** Usuwa wydarzenie utworzone przez Planline. Brak wydarzenia (już usunięte w Kalendarzu) nie jest błędem. */
export async function deleteEvent(id: string): Promise<void> {
  const token = await freshToken()
  if (!token) throw new AuthExpired()
  const res = await fetch(`${API}/${encodeURIComponent(id)}?sendUpdates=all`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok && res.status !== 404 && res.status !== 410) throw new Error(t('Google Calendar: błąd {status}', { status: res.status }))
}

/** Cofa dostęp Planline do konta Google: na serwerze (token odświeżania) i w tej przeglądarce. */
export async function revokeAccess(): Promise<void> {
  const session = localStorage.getItem(SESSION_KEY)
  const t = storedToken()
  if (session) await fetch('/api/auth/google', { method: 'DELETE', headers: { Authorization: `Bearer ${session}` } }).catch(() => {})
  if (t) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(t)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(() => {})
  sessionStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(RENEWABLE_KEY)
}

export async function createMeet(task: Task, guests: string[] = []): Promise<GoogleEvent> {
  if (!task.date || !task.time) throw new Error(t('Ustaw datę i godzinę, aby utworzyć spotkanie.'))
  const data = await call(`${API}?conferenceDataVersion=1&sendUpdates=all`, {
    method: 'POST',
    body: JSON.stringify({
      summary: task.title,
      description: task.notes || undefined, // Kalendarz Google przyjmuje proste formatowanie HTML
      ...eventTimes(task),
      attendees: guests.length ? guests.map((email) => ({ email })) : undefined,
      conferenceData: {
        createRequest: { requestId: `planline-${task.id}`, conferenceSolutionKey: { type: 'hangoutsMeet' } },
      },
    }),
  })
  const ev = mapEvent(data)
  if (!ev) throw new Error(t('Google nie zwróciło utworzonego wydarzenia.'))
  return ev
}

if (typeof window !== 'undefined' && typeof fetch === 'function') void offlineAvailable()

/**
 * Kontakty Google do podpowiedzi gości: zapisane kontakty (ze zdjęciem) i osoby, z którymi była korespondencja.
 * Czytane prosto z Google do przeglądarki - nie przechodzą przez serwer Planline.
 * Rzuca błąd ze statusem 403, gdy zgoda na kontakty nie została udzielona.
 */
export async function listContacts(): Promise<{ email: string; name?: string; picture?: string }[]> {
  const out = new Map<string, { email: string; name?: string; picture?: string }>()
  const take = (p: any) => {
    const name: string | undefined = p.names?.[0]?.displayName
    const picture: string | undefined = p.photos?.find((x: any) => x.url && !x.default)?.url
    for (const e of p.emailAddresses ?? []) {
      const email = String(e.value ?? '').trim().toLowerCase()
      if (EMAIL.test(email) && !out.has(email)) out.set(email, { email, name, picture })
    }
  }
  const pages = async (url: string, key: string) => {
    let pageToken: string | undefined
    for (let i = 0; i < 3; i++) {
      const data = await call(`${url}&pageSize=1000${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`)
      for (const p of data?.[key] ?? []) take(p)
      pageToken = data?.nextPageToken
      if (!pageToken) break
    }
  }
  await pages(`${PEOPLE}/people/me/connections?personFields=names,emailAddresses,photos&sortOrder=LAST_MODIFIED_DESCENDING`, 'connections')
  await pages(`${PEOPLE}/otherContacts?readMask=names,emailAddresses`, 'otherContacts')
  return [...out.values()]
}

/**
 * Szuka w kalendarzu własnych spotkań o danym tytule, dniu tygodnia (1 = poniedziałek) i godzinie.
 * Tylko te, które użytkownik sam zorganizował - cudzych spotkań nie proponujemy do usunięcia.
 */
export async function findOwnEvents(title: string, time: string, weekday: number, from: ISODate, to: ISODate): Promise<{ id: string; date: ISODate; guests: number }[]> {
  const want = title.trim().toLowerCase()
  const out: { id: string; date: ISODate; guests: number }[] = []
  let pageToken: string | undefined
  do {
    const q = new URLSearchParams({ q: title, timeMin: toRFC3339(from, '00:00'), timeMax: toRFC3339(to, '00:00'), singleEvents: 'true', orderBy: 'startTime', maxResults: '250' })
    if (pageToken) q.set('pageToken', pageToken)
    const data = await call(`${API}?${q}`)
    for (const e of data.items ?? []) {
      if (e.status === 'cancelled' || !e.start?.dateTime || !(e.organizer?.self || e.creator?.self)) continue
      if (String(e.summary ?? '').trim().toLowerCase() !== want) continue
      const s = new Date(e.start.dateTime)
      const hhmm = `${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`
      if (hhmm !== time || ((s.getDay() + 6) % 7) + 1 !== weekday) continue
      out.push({ id: e.id, date: toISO(s), guests: (e.attendees ?? []).filter((a: any) => !a.self && !a.resource).length })
    }
    pageToken = data.nextPageToken
  } while (pageToken)
  return out
}
