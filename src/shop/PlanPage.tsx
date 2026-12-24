import { useEffect, useRef, useState } from 'react'
import { dayMonth } from '../dates'
import { anonId, track } from '../doers/track'
import { Check, Close, Star } from '../icons'
import { getState, updateSettings } from '../store'
import { AdsPin, useAdmin } from './AdsPin'
import { PlanDemo } from './PlanDemo'
import { Welcome } from './Welcome'
import { TaskExtras } from './PlanDemo'
import { fetchPlan, hasUpsell, loadPlan, ownedStart, planAt, planStart, PLAN_PRICE, PLAN_VIDEO, startTrial, TRIAL_DAYS, weeksWord, type Plan } from './plan'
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

// który plan sprzedaje ta strona, wynika z adresu; /<plan>/demo to podgląd zadań dla administratora
const AT = planAt(location.pathname)!
const ENTRY = AT.entry
const PRODUCT = ENTRY.id
const zl = (grosze: number) => `${(grosze / 100).toLocaleString('pl-PL')} zł`
const TASKS = ENTRY.tasks
const WEEKS = weeksWord(ENTRY.weeks)
const VIDEO = PLAN_VIDEO[PRODUCT]

async function api<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/shop${url}`, { method, headers: { 'Content-Type': 'application/json', ...(localStorage.getItem('planline:session') ? { Authorization: `Bearer ${localStorage.getItem('planline:session')}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? 'Nie udało się połączyć z serwerem.')
  return data as T
}

/** Strona gotowego planu: obietnica, zawartość, płatność, a po niej wczytanie planu do Planline i film powitalny. */
export default function PlanPage() {
  const [plan, setPlan] = useState<Plan | null>(null)
  const [config, setConfig] = useState<Config | null>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const [trial, setTrial] = useState(true)
  const orderId = useRef(new URLSearchParams(location.search).get('order'))
  const admin = useAdmin()

  useEffect(() => {
    fetchPlan(PRODUCT)
      .then(setPlan)
      .catch(() => setError('Nie udało się wczytać planu. Odśwież stronę.'))
    if (AT.demo) return
    api<Config>('GET', '/config')
      .then(setConfig)
      .catch((e) => setError(e.message))
    if (orderId.current) {
      api<Order>('GET', `/order/${encodeURIComponent(orderId.current)}`)
        .then(setOrder)
        .catch((e) => setError(e.message))
    } else track('PlanPageViewed', { plan: PRODUCT })
  }, [])

  const buy = async () => {
    if (!consent) {
      setError('Zaznacz zgodę na natychmiastowe dostarczenie planu.')
      document.getElementById('zgoda')?.focus()
      return
    }
    setBusy(true)
    setError('')
    try {
      const o = await api<{ id: string; mode: Mode; url?: string }>('POST', '/checkout', { product: PRODUCT, trial, aid: anonId() })
      track('PlanCheckoutStarted', { mode: o.mode, trial, plan: PRODUCT })
      if (o.url) return location.assign(o.url)
      history.replaceState(null, '', `${location.pathname}?order=${encodeURIComponent(o.id)}`)
      orderId.current = o.id
      setOrder({ id: o.id, mode: o.mode, paid: false, trial, upsell: false, upsellOffered: false, videoUrl: null })
      document.querySelector('.shop')?.scrollTo(0, 0)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (AT.demo) return <PlanDemo entry={ENTRY} plan={plan} admin={admin} />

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
        plan ? (
          <Confirmation plan={plan} order={order} setOrder={setOrder} upsellPrice={config?.upsell.amount ?? 9700} />
        ) : (
          <main className="shop-main shop-center">
            <p>{error || 'Wczytuję plan…'}</p>
          </main>
        )
      ) : order ? (
        <DemoPay order={order} price={price} setOrder={setOrder} />
      ) : orderId.current && !error ? (
        <main className="shop-main shop-center">
          <p>Sprawdzam płatność…</p>
        </main>
      ) : (
        <Landing plan={plan} price={price} consent={consent} setConsent={setConsent} trial={trial} setTrial={setTrial} buy={buy} busy={busy} error={error} />
      )}
      {admin && <AdsPin id={PRODUCT} demoHref={`${ENTRY.path}/demo`} />}
    </div>
  )
}

interface LandingProps {
  plan: Plan | null
  price: number
  consent: boolean
  setConsent: (v: boolean) => void
  trial: boolean
  setTrial: (v: boolean) => void
  buy: () => void
  busy: boolean
  error: string
}
function Landing({ plan, price, consent, setConsent, trial, setTrial, buy, busy, error }: LandingProps) {
  const started = useRef(false)
  const hero = useRef<HTMLAnchorElement>(null)
  const box = useRef<HTMLElement>(null)
  const [sticky, setSticky] = useState(false)
  // telefon: po przewinięciu poniżej pierwszego przycisku cena i przycisk zostają na dole, aż do okna zakupu
  useEffect(() => {
    if (!hero.current || !box.current || !('IntersectionObserver' in window)) return
    const seen = new Map<Element, boolean>()
    const io = new IntersectionObserver((list) => {
      for (const e of list) seen.set(e.target, e.isIntersecting)
      setSticky(seen.get(hero.current!) === false && seen.get(box.current!) === false)
    })
    io.observe(hero.current)
    io.observe(box.current)
    return () => io.disconnect()
  }, [plan])
  const stars = ENTRY.weeks
  let week = 0
  return (
    <main className="shop-main">
      <header className="shop-hero">
        <a href="./" aria-label="Planline">
          <img src="./logo-full.svg" alt="" height={28} />
        </a>
        <p className="shop-kicker">
          Gotowy plan · {WEEKS} · {TASKS} zadań
        </p>
        <h1>
          {ENTRY.head} <em>{ENTRY.em}</em>
        </h1>
        <p className="shop-lead">{plan?.lead ?? `Od „${ENTRY.start.toLowerCase()}” do celu: ${ENTRY.goal.toLowerCase()}.`}</p>
        <div className="shop-route" aria-label="Skąd i dokąd prowadzi plan">
          <span>
            <small>Dziś</small>
            {ENTRY.start}
          </span>
          <i aria-hidden="true" />
          <span>
            <small>Za {WEEKS}</small>
            {ENTRY.goal}
          </span>
        </div>
      </header>

      {VIDEO && (
        <figure className="shop-video">
          <video
            src={VIDEO.src}
            poster={VIDEO.poster}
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

      <div className="shop-ctawrap">
        <a className="shop-cta" href="#kup" ref={hero}>
          Kup plan za {zl(price)}
        </a>
        <p className="shop-micro">Płacisz raz. Plan od razu ląduje w twoim kalendarzu Planline.</p>
      </div>

      {plan && (
        <>
          <section className="shop-section">
            <h2>Brzmi znajomo?</h2>
            <ul className="shop-list shop-list--pain">
              {plan.pains.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="shop-turn">
              Nie brakuje ci wiedzy. Brakuje kolejności: <strong>co zrobić w tym tygodniu, a co może poczekać.</strong>
            </p>
          </section>

          <section className="shop-section">
            <h2>Po {ENTRY.weeks} tygodniach masz</h2>
            <ul className="shop-list shop-list--ok">
              {plan.outcomes.map((x) => (
                <li key={x}>
                  <Check width={16} height={16} />
                  {x}
                </li>
              ))}
            </ul>
          </section>

          <section className="shop-section">
            <h2>Zajrzyj do środka: tydzień 1</h2>
            <p className="shop-note shop-note--top">Tak wygląda każdy tydzień: jedno zadanie North Star i kilka zadań, które je przygotowują. Każde z krótkim opisem, jak je zrobić.</p>
            <ul className="shop-peek">
              {plan.weeks[0].tasks.map((task) => (
                <li key={task.t} className={task.star ? 'is-star' : ''}>
                  <span className="shop-peek-mark" aria-hidden="true">
                    {task.star ? <Star filled width={15} height={15} /> : null}
                  </span>
                  <span>
                    {task.star && <small>North Star tygodnia</small>}
                    <strong>{task.t}</strong>
                    <p>{task.d}</p>
                    <TaskExtras task={task} />
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="shop-section">
            <h2>Cały plan, tydzień po tygodniu</h2>
            <ol className="shop-phases">
              {plan.phases.map((p, i) => {
                const first = week
                week += p.weeks
                return (
                  <li key={p.name}>
                    <header>
                      <b>{i + 1}</b>
                      <strong>{p.name}</strong>
                      <small>{p.weeks === 1 ? `tydzień ${first + 1}` : `tygodnie ${first + 1}-${week}`}</small>
                    </header>
                    <ul>
                      {plan.weeks.slice(first, week).map((w, j) => (
                        <li key={j}>
                          <Star filled width={14} height={14} />
                          <span>
                            <small>
                              Tydzień {first + j + 1} · {w.name}
                            </small>
                            {w.tasks.find((t) => t.star)?.t}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
            </ol>
            <p className="shop-note">Widzisz tu zadanie North Star każdego tygodnia. W planie każdy tydzień ma też zadania pomocnicze z opisami.</p>
          </section>

          <section className="shop-section shop-ai">
            <h2>
              AI zrobi za ciebie sporo. <em>Nie zdecyduje, co jest ważne.</em>
            </h2>
            <p>
              Maila, ofertę czy prezentację przygotujesz dziś z AI w kilka minut. Trudniejsze jest co innego: wiedzieć, co w tym tygodniu naprawdę przesuwa twój cel. Dlatego każdy tydzień planu ma jedno zadanie North Star. Robisz je najpierw. Reszta może poczekać.
            </p>
          </section>

          <section className="shop-section">
            <h2>Dla kogo jest ten plan</h2>
            <ul className="shop-list shop-list--ok">
              {plan.forWho.map((x) => (
                <li key={x}>
                  <Check width={16} height={16} />
                  {x}
                </li>
              ))}
            </ul>
            <h3>A dla kogo nie</h3>
            <ul className="shop-list shop-list--no">
              {plan.notFor.map((x) => (
                <li key={x}>
                  <Close width={16} height={16} />
                  {x}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section className="shop-section">
        <h2>Jak to działa</h2>
        <ol className="shop-steps">
          <li>
            <b>1</b>
            <span>Płacisz {zl(price)}. Raz, bez abonamentu.</span>
          </li>
          <li>
            <b>2</b>
            <span>
              Plan od razu ląduje w Planline: zadania rozłożone na {WEEKS}, start w poniedziałek {dayMonth(planStart())}.
            </span>
          </li>
          <li>
            <b>3</b>
            <span>Co tydzień robisz najpierw zadanie z gwiazdką. Resztę odhaczasz po kolei albo przesuwasz.</span>
          </li>
        </ol>
      </section>

      {plan && (
        <section className="shop-section">
          <h2>Pytania przed zakupem</h2>
          <div className="shop-faq">
            {plan.faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <section className="shop-buy" id="kup" ref={box}>
        <h2>
          Cały plan: <em>{zl(price)}</em>
        </h2>
        <ul className="shop-stack">
          <li>
            <Check width={16} height={16} />
            {WEEKS} rozpisane zadanie po zadaniu
          </li>
          <li>
            <Check width={16} height={16} />
            {TASKS} zadań z opisem, jak je zrobić
          </li>
          <li>
            <Check width={16} height={16} />
            {stars} zadań North Star: po jednym na tydzień
          </li>
          <li>
            <Check width={16} height={16} />
            Plan w kalendarzu Planline od poniedziałku {dayMonth(planStart())}
          </li>
        </ul>
        <label className="shop-check">
          <input type="checkbox" checked={trial} onChange={(e) => setTrial(e.target.checked)} />
          <span>
            Zacznij też {TRIAL_DAYS} dni Planline za darmo. Bez karty - po okresie próbnym nic nie pobierzemy.
          </span>
        </label>
        <label className="shop-check">
          <input id="zgoda" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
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
        <p className="shop-micro">Płatność jednorazowa. Bez abonamentu i bez ukrytych opłat.</p>
        {plan && <p className="shop-note">{plan.note}</p>}
      </section>

      <a className="shop-link shop-more" href="./plany">
        Zobacz pozostałe gotowe plany
      </a>

      <div className={`shop-sticky ${sticky ? 'is-on' : ''}`} aria-hidden={!sticky}>
        <span>
          <strong>{zl(price)}</strong>
          <small>jednorazowo</small>
        </span>
        <a className="shop-cta" href="#kup" tabIndex={sticky ? 0 : -1}>
          Kup plan
        </a>
      </div>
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
      <h1>Plan „{ENTRY.title}”</h1>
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

function Confirmation({ plan, order, setOrder, upsellPrice }: { plan: Plan; order: Order; setOrder: (o: Order) => void; upsellPrice: number }) {
  const [trialUntil, setTrialUntil] = useState<string | null>(null)
  const [popup, setPopup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dismissed = `planline:upsell-seen:${order.id}`

  // plan trafia do Planline od razu po potwierdzeniu płatności
  useEffect(() => {
    const added = loadPlan(order.id, plan)
    if (!getState().settings.user) updateSettings({ skippedLogin: true })
    if (added) {
      track('PlanPurchased', { mode: order.mode, trial: order.trial, plan: PRODUCT }, undefined, `purchase-${order.id}`)
      track('PlanLoaded', { tasks: added })
    }
    if (order.trial) {
      setTrialUntil(startTrial())
      if (added) track('TrialStarted')
    }
    if (order.upsell || !order.upsellOffered || !hasUpsell(PRODUCT) || sessionStorage.getItem(dismissed)) return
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
      <h1>Plan jest już w twoim Planline</h1>
      <Welcome weeks={ENTRY.weeks} />
      <ul className="shop-summary">
        <li>
          <strong>{TASKS} zadań</strong> rozłożonych na {WEEKS}
        </li>
        <li>
          Start: <strong>poniedziałek {dayMonth(ownedStart(PRODUCT) ?? planStart())}</strong>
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
      <a className="shop-cta" href={`./?day=${ownedStart(PRODUCT) ?? ''}`}>
        Otwórz mój plan
      </a>
      <p className="shop-note">Plan jest zapisany w tej przeglądarce. Zaloguj się w Planline przez Google, żeby mieć go także na innych urządzeniach.</p>
      {!order.upsell && order.upsellOffered && hasUpsell(PRODUCT) && !popup && (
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
