import { useEffect, useRef, useState } from 'react'
import { dayMonth } from '../dates'
import { anonId, track } from '../doers/track'
import { Check, Close, Star } from '../icons'
import { getState, updateSettings } from '../store'
import { loadPlan, offerAt, OFFERS, ownedStart, planStart, planTaskCount, PLAN_PRICE, startTrial, TRIAL_DAYS, type PlanOffer } from './plan'
import './shop.css'

type Mode = 'demo' | 'test' | 'live'
interface Config {
  mode: Mode
  products: Record<string, { amount: number }>
  upsell: { amount: number }
}
interface Order {
  id: string
  mode: Mode
  paid: boolean
  trial: boolean
  upsell: boolean
  upsellOffered: boolean
  videoUrl: string | null
  url?: string
}

// który plan sprzedaje ta strona, wynika z adresu
const OFFER: PlanOffer = offerAt(location.pathname) ?? OFFERS[0]
const PLAN = OFFER.plan
const PRODUCT = PLAN.id
const zl = (grosze: number) => `${(grosze / 100).toLocaleString('pl-PL')} zł`
const TASKS = planTaskCount(PLAN)
/** „12 tygodni”, ale „24 tygodnie” */
const weeksWord = (n: number) => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'tygodnie' : 'tygodni'}`
const WEEKS = weeksWord(PLAN.weeks.length)

async function api<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/shop${url}`, { method, headers: { 'Content-Type': 'application/json', ...(localStorage.getItem('planline:session') ? { Authorization: `Bearer ${localStorage.getItem('planline:session')}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? 'Nie udało się połączyć z serwerem.')
  return data as T
}

/** Strona gotowego planu: film, zawartość, płatność, a po niej wczytanie planu do Planline i dopłata za wideo. */
export default function PlanPage() {
  const [config, setConfig] = useState<Config | null>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const [trial, setTrial] = useState(true)
  const orderId = useRef(new URLSearchParams(location.search).get('order'))

  useEffect(() => {
    api<Config>('GET', '/config')
      .then(setConfig)
      .catch((e) => setError(e.message))
    if (orderId.current) {
      api<Order>('GET', `/order/${encodeURIComponent(orderId.current)}`)
        .then(setOrder)
        .catch((e) => setError(e.message))
    } else track('PlanPageViewed')
  }, [])

  const buy = async () => {
    if (!consent) return setError('Zaznacz zgodę na natychmiastowe dostarczenie planu.')
    setBusy(true)
    setError('')
    try {
      const o = await api<{ id: string; mode: Mode; url?: string }>('POST', '/checkout', { product: PRODUCT, trial, aid: anonId() })
      track('PlanCheckoutStarted', { mode: o.mode, trial })
      if (o.url) return location.assign(o.url)
      history.replaceState(null, '', `${location.pathname}?order=${encodeURIComponent(o.id)}`)
      orderId.current = o.id
      setOrder({ id: o.id, mode: o.mode, paid: false, trial, upsell: false, upsellOffered: false, videoUrl: null })
      window.scrollTo(0, 0)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const price = config?.products[PRODUCT]?.amount ?? PLAN_PRICE
  const mode = order?.mode ?? config?.mode
  return (
    <div className="shop">
      {mode && mode !== 'live' && (
        <p className="shop-mode" role="note">
          {mode === 'demo'
            ? 'Tryb demo - płatność jest udawana, nic nie pobieramy i nie zbieramy danych karty.'
            : 'Tryb testowy Stripe - nic nie jest pobierane. Karta testowa: 4242 4242 4242 4242, dowolna przyszła data i CVC.'}
        </p>
      )}
      {order?.paid ? (
        <Confirmation order={order} setOrder={setOrder} upsellPrice={config?.upsell.amount ?? 9700} />
      ) : order ? (
        <DemoPay order={order} price={price} setOrder={setOrder} />
      ) : orderId.current && !error ? (
        <main className="shop-main shop-center">
          <p>Sprawdzam płatność…</p>
        </main>
      ) : (
        <Landing price={price} consent={consent} setConsent={setConsent} trial={trial} setTrial={setTrial} buy={buy} busy={busy} error={error} />
      )}
    </div>
  )
}

interface LandingProps {
  price: number
  consent: boolean
  setConsent: (v: boolean) => void
  trial: boolean
  setTrial: (v: boolean) => void
  buy: () => void
  busy: boolean
  error: string
}
function Landing({ price, consent, setConsent, trial, setTrial, buy, busy, error }: LandingProps) {
  const started = useRef(false)
  let week = 0
  return (
    <main className="shop-main">
      <header className="shop-hero">
        <img src="./logo-full.svg" alt="Planline" height={28} />
        <p className="shop-kicker">Gotowy plan · tydzień po tygodniu</p>
        <h1>
          {OFFER.head} <em>{OFFER.em}</em>
        </h1>
        <p className="shop-lead">
          {WEEKS}, {TASKS} zadań do odhaczenia. Od „{PLAN.start.toLowerCase()}” do celu: {PLAN.goal.toLowerCase()}.
        </p>
      </header>

      {OFFER.video && (
        <figure className="shop-video">
          <video
            src={OFFER.video.src}
            poster={OFFER.video.poster}
            controls
            playsInline
            preload="metadata"
            onPlay={() => {
              if (started.current) return
              started.current = true
              track('PlanVideoStarted')
            }}
          />
          <figcaption>Prezenter w filmie jest wygenerowany przez AI.</figcaption>
        </figure>
      )}

      <a className="shop-cta" href="#kup">
        Kup plan za {zl(price)}
      </a>

      <section className="shop-section">
        <h2>Co jest w planie</h2>
        <ol className="shop-phases">
          {PLAN.phases.map((p, i) => {
            const first = week
            week += p.weeks
            return (
              <li key={p.name}>
                <header>
                  <b>{i + 1}</b>
                  <strong>{p.name}</strong>
                  <small>
                    tygodnie {first + 1}–{week}
                  </small>
                </header>
                <ul>
                  {PLAN.weeks.slice(first, week).map((w, j) => (
                    <li key={j}>
                      <Star filled width={14} height={14} />
                      <span>
                        <small>Tydzień {first + j + 1}</small>
                        {w.tasks.find((t) => t.startsWith('*'))?.slice(1)}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ol>
        <p className="shop-note">Przy każdym tygodniu widzisz tu zadanie priorytetowe. W planie każdy tydzień ma też zadania pomocnicze.</p>
      </section>

      <section className="shop-section">
        <h2>Jak to działa</h2>
        <ol className="shop-steps">
          <li>
            <b>1</b>Płacisz {zl(price)} - jednorazowo.
          </li>
          <li>
            <b>2</b>Plan od razu ląduje w Planline: zadania rozłożone na {WEEKS}, start w poniedziałek {dayMonth(planStart())}.
          </li>
          <li>
            <b>3</b>Odhaczasz tydzień po tygodniu. Zadanie z gwiazdką robisz najpierw.
          </li>
        </ol>
        <p className="shop-note">
          {OFFER.note}
        </p>
      </section>

      <section className="shop-buy" id="kup">
        <h2>
          Cały plan: <em>{zl(price)}</em>
        </h2>
        <label className="shop-check">
          <input type="checkbox" checked={trial} onChange={(e) => setTrial(e.target.checked)} />
          <span>
            Zacznij też {TRIAL_DAYS} dni Planline za darmo. Bez karty - po okresie próbnym nic nie pobierzemy.
          </span>
        </label>
        <label className="shop-check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            Chcę dostać plan od razu po zapłacie i wiem, że po jego dostarczeniu tracę prawo odstąpienia od umowy. Akceptuję{' '}
            <a href="./terms" target="_blank" rel="noreferrer">
              regulamin
            </a>{' '}
            i{' '}
            <a href="./privacy" target="_blank" rel="noreferrer">
              politykę prywatności
            </a>
            .
          </span>
        </label>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        <button className="shop-cta" onClick={buy} disabled={busy}>
          {busy ? 'Chwila…' : `Kup plan za ${zl(price)}`}
        </button>
      </section>
    </main>
  )
}

/** Tryb demo: zamiast bramki płatności jeden przycisk. Nie zbiera żadnych danych. */
function DemoPay({ order, price, setOrder }: { order: Order; price: number; setOrder: (o: Order) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (order.mode !== 'demo')
    return (
      <main className="shop-main shop-center">
        <h1>Płatność nie została dokończona</h1>
        <p>Możesz wrócić i spróbować jeszcze raz.</p>
        <a className="shop-cta" href={location.pathname}>
          Wróć do planu
        </a>
      </main>
    )
  const pay = async () => {
    setBusy(true)
    try {
      setOrder(await api<Order>('POST', `/order/${encodeURIComponent(order.id)}/demo-pay`))
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <main className="shop-main shop-center">
      <p className="shop-kicker">Płatność · tryb demo</p>
      <h1>Plan „{PLAN.title}”</h1>
      <p>
        W tym miejscu będzie okno płatności Stripe. W trybie demo przycisk tylko udaje zapłatę {zl(price)}.
      </p>
      {error && (
        <p className="shop-error" role="alert">
          {error}
        </p>
      )}
      <button className="shop-cta" onClick={pay} disabled={busy}>
        {busy ? 'Chwila…' : `Zapłać ${zl(price)} (demo)`}
      </button>
      <a className="shop-link" href={location.pathname}>
        Anuluj
      </a>
    </main>
  )
}

function Confirmation({ order, setOrder, upsellPrice }: { order: Order; setOrder: (o: Order) => void; upsellPrice: number }) {
  const [trialUntil, setTrialUntil] = useState<string | null>(null)
  const [popup, setPopup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dismissed = `planline:upsell-seen:${order.id}`

  // plan trafia do Planline od razu po potwierdzeniu płatności
  useEffect(() => {
    const added = loadPlan(order.id, PLAN)
    if (!getState().settings.user) updateSettings({ skippedLogin: true })
    if (added) {
      track('PlanPurchased', { mode: order.mode, trial: order.trial }, undefined, `purchase-${order.id}`)
      track('PlanLoaded', { tasks: added })
    }
    if (order.trial) {
      setTrialUntil(startTrial())
      if (added) track('TrialStarted')
    }
    if (order.upsell || !order.upsellOffered || !OFFER.upsell || sessionStorage.getItem(dismissed)) return
    const id = setTimeout(() => {
      setPopup(true)
      track('UpsellViewed')
    }, 1200)
    return () => clearTimeout(id)
  }, [order.id])

  const close = (declined: boolean) => {
    sessionStorage.setItem(dismissed, '1')
    setPopup(false)
    if (declined) track('UpsellDeclined')
  }
  const addVideo = async () => {
    setBusy(true)
    setError('')
    try {
      const o = await api<Order>('POST', `/order/${encodeURIComponent(order.id)}/upsell`)
      if (o.url) return location.assign(o.url)
      track('UpsellPurchased', { mode: o.mode }, undefined, `upsell-${order.id}`)
      setOrder(o)
      close(false)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="shop-main shop-center">
      <span className="shop-done">
        <Check width={30} height={30} />
      </span>
      <h1>Plan jest już w Twoim Planline</h1>
      <ul className="shop-summary">
        <li>
          <strong>{TASKS} zadań</strong> rozłożonych na {WEEKS}
        </li>
        <li>
          Start: <strong>poniedziałek {dayMonth(ownedStart(PLAN) ?? planStart())}</strong>
        </li>
        {trialUntil && (
          <li>
            Okres próbny Planline do <strong>{dayMonth(trialUntil)}</strong> - bez karty, nic nie pobierzemy
          </li>
        )}
        {order.upsell && (
          <li>
            <strong>Wideo dodane do zamówienia.</strong>{' '}
            {order.videoUrl ? (
              <a href={order.videoUrl} target="_blank" rel="noreferrer">
                Obejrzyj wideo
              </a>
            ) : (
              'Tryb demo/testowy: wideo nie jest jeszcze podłączone.'
            )}
          </li>
        )}
      </ul>
      <a className="shop-cta" href={`./?day=${ownedStart(PLAN) ?? ''}`}>
        Otwórz mój plan
      </a>
      <p className="shop-note">Plan jest zapisany w tej przeglądarce. Zaloguj się w Planline przez Google, żeby mieć go także na innych urządzeniach.</p>
      {!order.upsell && order.upsellOffered && OFFER.upsell && !popup && (
        <button className="shop-link" onClick={() => setPopup(true)}>
          Dodaj wideo do planu ({zl(upsellPrice)})
        </button>
      )}

      {popup && (
        <div className="shop-backdrop" onClick={() => close(true)}>
          <div className="shop-popup" role="dialog" aria-modal="true" aria-labelledby="upsell-title" onClick={(e) => e.stopPropagation()}>
            <button className="shop-popup-close" onClick={() => close(true)} aria-label="Zamknij">
              <Close />
            </button>
            <p className="shop-kicker">Dodatek do Twojego planu</p>
            <h2 id="upsell-title">Wideo: jak przejść ten plan krok po kroku</h2>
            <p>Nagranie twórcy Planline - jak działać według planu, na podstawie własnych doświadczeń.</p>
            <ul>
              <li>
                <Check width={16} height={16} /> Jak ułożyć tydzień, gdy pracujesz jeszcze na etacie
              </li>
              <li>
                <Check width={16} height={16} /> Na czym najłatwiej utknąć w pierwszych czterech tygodniach
              </li>
              <li>
                <Check width={16} height={16} /> Jak prowadzić pierwsze rozmowy z klientami
              </li>
            </ul>
            {error && (
              <p className="shop-error" role="alert">
                {error}
              </p>
            )}
            <button className="shop-cta" onClick={addVideo} disabled={busy}>
              {busy ? 'Chwila…' : `Dodaj wideo za ${zl(upsellPrice)}`}
            </button>
            <p className="shop-note">
              {order.mode === 'demo' ? 'Tryb demo - nic nie pobieramy.' : 'Zapłacisz tą samą kartą, bez wpisywania jej ponownie. Jeśli to niemożliwe, otworzy się okno płatności.'}
            </p>
            <button className="shop-link" onClick={() => close(true)}>
              Nie, dziękuję - przejdź do planu
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
