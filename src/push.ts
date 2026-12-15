/** Powiadomienia push: działają, gdy Planline jest zamknięty albo w tle. */
import { getLang } from './i18n'
import { api } from './social'

export type PushStatus = 'unsupported' | 'install' | 'denied' | 'off' | 'on'

const DIGEST = 'planline:digest'
/** Czy to urządzenie chce podsumowanie tygodnia i miesiąca (domyślnie tak). */
export const digestOn = () => {
  try {
    return localStorage.getItem(DIGEST) !== '0'
  } catch {
    return true
  }
}
export async function setDigest(on: boolean) {
  try {
    localStorage.setItem(DIGEST, on ? '1' : '0')
  } catch {
    /* tryb prywatny - ustawienie zostaje do zamknięcia karty */
  }
  await syncPush()
}

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () => (navigator as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches

const registration = async () => (supported() ? ((await navigator.serviceWorker.getRegistration()) ?? null) : null)
const current = async () => (await registration())?.pushManager.getSubscription() ?? null

const send = (sub: PushSubscription) => {
  const json = sub.toJSON()
  return api('POST', '/push/subscribe', { endpoint: json.endpoint, keys: json.keys, lang: getLang(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, digest: digestOn() })
}

export async function pushStatus(): Promise<PushStatus> {
  // iPhone i iPad pozwalają na powiadomienia tylko aplikacji dodanej do ekranu głównego
  if (isIOS() && !standalone()) return 'install'
  if (!supported() || !(await registration())) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return Notification.permission === 'granted' && (await current()) ? 'on' : 'off'
}

const keyBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export async function enablePush(): Promise<PushStatus> {
  // iPhone przyjmuje prośbę o zgodę tylko wprost z kliknięcia - dlatego pytamy, zanim cokolwiek innego poczeka na odpowiedź
  const asked = supported() ? Notification.requestPermission() : Promise.resolve('denied' as NotificationPermission)
  const reg = await registration()
  if ((await asked) !== 'granted' || !reg) return pushStatus()
  const { key } = await api<{ key: string }>('GET', '/push/key')
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }))
  await send(sub)
  return 'on'
}

export async function disablePush(): Promise<PushStatus> {
  const sub = await current()
  if (sub) {
    await api('POST', '/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {})
    await sub.unsubscribe().catch(() => {})
  }
  return pushStatus()
}

/** Próbne powiadomienie: ile urządzeń tego konta je dostało. */
export const testPush = () => api<{ sent: number; failed: number }>('POST', '/push/test', { lang: getLang() })

/** Po zalogowaniu: to urządzenie ma już zgodę, więc przypisujemy je do bieżącego konta i języka. */
export async function syncPush() {
  try {
    if (!supported() || Notification.permission !== 'granted') return
    const sub = await current()
    if (sub) await send(sub)
  } catch {
    /* spróbujemy przy następnym uruchomieniu */
  }
}

/** Przy wylogowaniu: to urządzenie przestaje dostawać powiadomienia tego konta, a potem sesja wygasa na serwerze. */
export async function forgetPush(token: string) {
  const post = (url: string, body?: unknown) =>
    fetch(`/api${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  try {
    const sub = await current()
    if (sub) await post('/push/unsubscribe', { endpoint: sub.endpoint })
  } catch {
    /* serwer i tak usunie martwy adres przy pierwszej nieudanej wysyłce */
  }
  await post('/auth/logout').catch(() => {})
}
