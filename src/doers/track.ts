import { ANGLES } from './core'

/**
 * Pomiar lejka DOERS. Zdarzenia idą do własnego serwera (/api/e) i - jeśli na stronie jest
 * menedżer tagów - do `window.dataLayer`. Nigdy nie wysyłamy treści zadań: tylko nazwy zdarzeń i liczby.
 */
export type EventName =
  | 'DoersLandingViewed'
  | 'VSLStarted'
  | 'VSLProgress'
  | 'ChallengeCTAClicked'
  | 'DemoTaskToggled'
  | 'WorkbookStep'
  | 'TaskDraftStarted'
  | 'TaskDraftSubmitted'
  | 'SignupStarted'
  | 'SignupCompleted'
  | 'ChallengeJoined'
  | 'FirstTaskCompleted'
  | 'ChallengeTaskCompleted'
  | 'Day3Active'
  | 'Day7Active'
  | 'ChallengeEnded'
  | 'ChallengeCompleted'
  | 'ProgressShared'
  | 'Day30Active'
  | 'OfferViewed'
  | 'OfferTimerStarted'
  | 'CheckoutStarted'
  | 'PurchaseDemo'
  | 'PlanPageViewed'
  | 'PlanVideoStarted'
  | 'PlanCheckoutStarted'
  | 'PlanPurchased'
  | 'PlanLoaded'
  | 'TrialStarted'
  | 'UpsellViewed'
  | 'UpsellPurchased'
  | 'UpsellDeclined'
  | 'PlansIndexViewed'
  | 'PlanWelcomePlayed'

type Props = Record<string, string | number | boolean>

const ATTR = 'planline:doers-attr'
const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const
const SAFE = /^[\w.-]{1,80}$/

/** Zapamiętuje dozwolone parametry kampanii z adresu (pierwsze wejście w tej karcie wygrywa). */
export function captureAttribution(search = location.search): Record<string, string> {
  try {
    const kept = sessionStorage.getItem(ATTR)
    if (kept) return JSON.parse(kept)
    const q = new URLSearchParams(search)
    const out: Record<string, string> = {}
    for (const k of KEYS) {
      const v = q.get(k)
      if (v && SAFE.test(v)) out[k] = v
    }
    const angle = q.get('angle')
    if (angle && (ANGLES as readonly string[]).includes(angle)) out.angle = angle
    sessionStorage.setItem(ATTR, JSON.stringify(out))
    return out
  } catch {
    return {}
  }
}

/** Losowy identyfikator przeglądarki - łączy zdarzenia jednej osoby bez danych osobowych. */
export function anonId(): string {
  try {
    let id = localStorage.getItem('planline:aid')
    if (!id) localStorage.setItem('planline:aid', (id = crypto.randomUUID()))
    return id
  } catch {
    return 'none'
  }
}

/** `id` ustawiaj dla zdarzeń, które mogą przyjść z dwóch urządzeń - serwer przyjmie je raz. */
export function track(name: EventName, props: Props = {}, attr: Record<string, string> = captureAttribution(), id: string = crypto.randomUUID()) {
  const event = { id, name, aid: anonId(), props: { ...attr, ...props } }
  try {
    ;(window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: name, event_id: id, ...event.props })
    const body = new Blob([JSON.stringify(event)], { type: 'application/json' })
    if (!navigator.sendBeacon?.('/api/e', body)) void fetch('/api/e', { method: 'POST', body, keepalive: true }).catch(() => {})
  } catch {
    /* pomiar nie może zepsuć strony */
  }
}
