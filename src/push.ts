/** Powiadomienia push: działają, gdy Planline jest zamknięty albo w tle. */
import { getLang } from './i18n'
import { api } from './social'

export type PushStatus = 'unsupported' | 'install' | 'denied' | 'off' | 'on'

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () => (navigator as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches

const registration = async () => (supported() ? ((await navigator.serviceWorker.getRegistration()) ?? null) : null)
const current = async () => (await registration())?.pushManager.getSubscription() ?? null

const send = (sub: PushSubscription) => {
  const json = sub.toJSON()
  return api('POST', '/push/subscribe', { endpoint: json.endpoint, keys: json.keys, lang: getLang() })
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
  const reg = await registration()
  if (!reg) return pushStatus()
  if ((await Notification.requestPermission()) !== 'granted') return pushStatus()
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
