import type { ReactNode } from 'react'

export interface User {
  id: string
  email: string
  name: string
  created_at: string
  plan_at: string | null
  tasks: number
  files_size: number
  voice_at: string | null
  admin: boolean
  shop: Shop
  email_off: boolean
  stage: string
  stage_since: string
  reached: string[]
}
export interface Stage {
  id: string
  label: string
  hint: string
}
export interface Shop {
  /** grosze, tylko prawdziwe płatności */
  paid: number
  plan: boolean
  video: boolean
  trial: boolean
  test: boolean
}
export interface Order {
  id: string
  product: string
  mode: 'demo' | 'test' | 'live'
  paid: boolean
  trial: boolean
  upsell: boolean
  amount: number
  created_at: string
}
export interface Detail {
  user: { id: string; email: string; name: string; created_at: string; calendar: boolean }
  shop: Shop
  orders: Order[]
  events: { name: string; at: string; props: Record<string, string | number | boolean> }[]
  spaces: { owned: number; joined: number }
  voice: { total: number; last: string | null }
  last_login: string | null
  trial_days: number
}
export interface Key {
  name: string
  label: string
  use: string
  set: boolean
  hint: string | null
  updated_at: string | null
}

export const day = (s: string | null) => (s ? new Date(s).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' }) : '-')
export const size = (n: number) => (n <= 0 ? '-' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

export const zl = (grosze: number) => `${(grosze / 100).toLocaleString('pl-PL')} zł`
export const moment = (s: string) => new Date(s).toLocaleString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const MODE = { live: '', test: 'płatność testowa', demo: 'demo, bez płatności' }

/** Nazwy zdarzeń po ludzku; nieznane pokazujemy tak, jak przyszły. */
export const EVENT: Record<string, string> = {
  DoersLandingViewed: 'Wejście na stronę wyzwania',
  VSLStarted: 'Włączył wideo sprzedażowe',
  VSLProgress: 'Ogląda wideo sprzedażowe',
  ChallengeCTAClicked: 'Kliknął przycisk wyzwania',
  SignupStarted: 'Zaczął zakładać konto',
  SignupCompleted: 'Założył konto',
  ChallengeJoined: 'Dołączył do wyzwania',
  FirstTaskCompleted: 'Ukończył pierwsze zadanie',
  ChallengeTaskCompleted: 'Ukończył zadanie wyzwania',
  Day3Active: 'Aktywny 3. dnia',
  Day7Active: 'Aktywny 7. dnia',
  Day30Active: 'Aktywny 30. dnia',
  ChallengeCompleted: 'Ukończył wyzwanie',
  ProgressShared: 'Udostępnił postęp',
  OfferViewed: 'Zobaczył ofertę',
  CheckoutStarted: 'Zaczął płatność',
  PlanPageViewed: 'Wejście na stronę gotowego planu',
  PlanVideoStarted: 'Włączył wideo o planie',
  PlanCheckoutStarted: 'Zaczął kupować plan',
  PlanPurchased: 'Kupił plan',
  PlanLoaded: 'Wgrał plan do kalendarza',
  TrialStarted: 'Rozpoczął okres próbny',
  UpsellViewed: 'Zobaczył ofertę wideo',
  UpsellPurchased: 'Kupił wideo do planu',
  UpsellDeclined: 'Odrzucił wideo do planu',
}
export const KEY_EVENTS = ['PlanPurchased', 'UpsellPurchased', 'TrialStarted', 'SignupCompleted', 'PlanLoaded']

export function Badges({ shop }: { shop: Shop }) {
  if (!shop.plan && !shop.paid) return <span className="adm-muted">-</span>
  return (
    <>
      {shop.paid > 0 && <strong>{zl(shop.paid)}</strong>} {shop.plan && <span className="adm-pill is-on">plan</span>}
      {shop.video && <span className="adm-pill is-on">wideo</span>}
      {shop.trial && <span className="adm-pill">trial</span>}
      {shop.test && <span className="adm-pill">test</span>}
    </>
  )
}


export const ago = (s: string) => {
  const d = Math.floor((Date.now() - new Date(s).getTime()) / 86400_000)
  return d <= 0 ? 'dzisiaj' : d === 1 ? 'wczoraj' : `${d} dni temu`
}
const WEEK = 7 * 86400_000
export const isActive = (u: User) => Boolean(u.plan_at) && Date.now() - new Date(u.plan_at as string).getTime() < WEEK
export const isNew = (u: User) => Date.now() - new Date(u.created_at).getTime() < WEEK

export function Page({ title, lead, side, children }: { title: string; lead?: ReactNode; side?: ReactNode; children: ReactNode }) {
  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <div>
          <h1>{title}</h1>
          {lead && <p className="adm-muted">{lead}</p>}
        </div>
        {side}
      </header>
      {children}
    </div>
  )
}
