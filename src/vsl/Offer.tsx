import { useCallback, useEffect, useRef, useState } from 'react'
import { track } from '../doers/track'
import { Check, Close, Star } from '../icons'

/**
 * Oferta pod filmem /metoda. PROTOTYP: płatność nie jest podłączona — „zakup” niczego nie pobiera
 * i nie zbiera danych karty, tylko odblokowuje dalszy krok w tej przeglądarce.
 * Wszystkie liczby i skład pakietu są w jednym miejscu, żeby dało się je zmienić bez szukania po kodzie.
 */
export const OFFER = {
  name: 'Planline — system i społeczność doersów',
  /** cena regularna za rok, netto (zł) */
  full: 1970,
  /** rabat w oknie czasowym (%) */
  off: 50,
  vat: 23,
  minutes: 10,
  includes: [
    ['Roczny dostęp do Planline', 'Cel na górze planu, gwiazdki tygodnia, tryb skupienia, Kalendarz Google, synchronizacja między urządzeniami.'],
    ['Metoda Gwiazdy Północnej krok po kroku', 'Warsztat tygodnia: od celu, przez ocenę zadań, do trzech kluczowych.'],
    ['Społeczność doersów', 'Ludzie, przy których głupio odpuścić — wspólne tygodnie i rozliczanie się z kluczowych zadań. W przygotowaniu.'],
  ] as [string, string][],
}
const price = (expired: boolean) => (expired ? OFFER.full : Math.round(OFFER.full * (1 - OFFER.off / 100)))
const zl = (n: number) => `${n.toLocaleString('pl-PL', { maximumFractionDigits: 2 })} zł`
const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`

const UNTIL = 'planline:offer-until'
const ACCESS = 'planline:access'
const read = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
export const hasAccess = () => !!read(ACCESS)

export interface OfferClock {
  /** ms do końca okna; null, dopóki zegar nie ruszył */
  left: number | null
  expired: boolean
  start: (from: string) => void
}

/** Zegar oferty: rusza raz (lektor ogłasza ofertę albo ktoś do niej przewinie) i nie resetuje się po odświeżeniu strony. */
export function useOfferClock(): OfferClock {
  const [until, setUntil] = useState(() => Number(read(UNTIL)) || 0)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!until) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [until])
  const start = useCallback((from: string) => {
    setUntil((cur) => {
      if (cur || Number(read(UNTIL))) return cur || Number(read(UNTIL))
      const next = Date.now() + OFFER.minutes * 60_000
      try {
        localStorage.setItem(UNTIL, String(next))
      } catch {
        /* tryb prywatny — zegar żyje do zamknięcia strony */
      }
      track('OfferTimerStarted', { place: from })
      return next
    })
  }, [])
  return { left: until ? Math.max(0, until - now) : null, expired: !!until && until <= now, start }
}

/** Ostatnia scena filmu w wersji z ofertą: od metody, przez narzędzie, do zegara. */
export function OfferOutro({ t, left, onGo }: { t: number; left: number | null; onGo: () => void }) {
  const show = (from: number) => (t >= from ? 'is-on' : '')
  if (t < 7.6)
    return (
      <div className="vsl-stage vsl-stage--center">
        <div className="vsl-north">
          <Star filled width={54} height={54} />
          <strong>Gwiazda Północna</strong>
          <span className={show(3)}>jeden punkt · tylko to, co do niego prowadzi</span>
        </div>
      </div>
    )
  if (t < 18.2)
    return (
      <div className="vsl-stage vsl-stage--center">
        <p className="vsl-kicker">Sama metoda nie wystarczy</p>
        <div className="vsl-pair">
          <p className={show(11.9)}>
            <b>1</b>
            <strong>System</strong>
            <span>codziennie pokazuje, co jest ważne</span>
          </p>
          <p className={show(15.4)}>
            <b>2</b>
            <strong>Ludzie</strong>
            <span>przy których głupio odpuścić</span>
          </p>
        </div>
      </div>
    )
  if (t < 30.2)
    return (
      <div className="vsl-stage vsl-stage--center">
        <p className="vsl-kicker">Planline: system + społeczność</p>
        <div className="vsl-yes vsl-yes--tight">
          <p className={show(22.1)}>Cel na górze</p>
          <p className={show(24.1)}>Gwiazdki na dziś</p>
          <p className={show(26.8)}>Ludzie pilnują</p>
        </div>
      </div>
    )
  if (t < 34.2)
    return (
      <div className="vsl-stage vsl-stage--center">
        <div className="vsl-north">
          <strong>Znasz już metodę.</strong>
          <span className={show(31.5)}>Teraz trzeba zacząć.</span>
        </div>
      </div>
    )
  return (
    <div className="vsl-stage vsl-stage--center">
      <div className="vsl-north">
        <strong className="vsl-north-off">−{OFFER.off}%</strong>
        <span className="is-on">roczny dostęp · {mmss(left ?? OFFER.minutes * 60_000)}</span>
      </div>
      {t >= 38.5 && (
        <button
          className="vsl-cta vsl-cta--film"
          onClick={(e) => {
            e.stopPropagation()
            onGo()
          }}
        >
          Zobacz ofertę ↓
        </button>
      )}
    </div>
  )
}

export function Offer({ clock, attr, onPaid }: { clock: OfferClock; attr: Record<string, string>; onPaid: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [checkout, setCheckout] = useState(false)
  const [done, setDone] = useState(false)
  const { start } = clock

  // kto przewinął do oferty bez filmu, też dostaje swoje 10 minut
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && start('scroll'), { threshold: 0.4 })
    if (box.current) io.observe(box.current)
    return () => io.disconnect()
  }, [start])

  const now = price(clock.expired)
  const gross = Math.round(now * (1 + OFFER.vat / 100) * 100) / 100
  const pay = () => {
    try {
      localStorage.setItem(ACCESS, JSON.stringify({ demo: true, at: Date.now(), price: now }))
    } catch {
      /* bez pamięci przeglądarki dostęp zostaje do zamknięcia strony */
    }
    track('PurchaseDemo', { total: now, expired: clock.expired }, attr)
    setDone(true)
    setTimeout(onPaid, 1400)
  }

  return (
    <div className="vsl-startcard vsl-offer" ref={box}>
      <p className="vsl-eyebrow vsl-eyebrow--dark">
        <Star filled width={14} height={14} /> {OFFER.name}
      </p>
      <h2>{clock.expired ? 'Okno 10 minut minęło. Dostęp jest w cenie regularnej.' : `System i społeczność na rok o połowę taniej — przez ${OFFER.minutes} minut.`}</h2>
      {!clock.expired && (
        <div className="vsl-timer" role="timer" aria-label="Czas do końca oferty">
          <b>{mmss(clock.left ?? OFFER.minutes * 60_000)}</b>
          <span>{clock.left === null ? 'zegar ruszy za chwilę' : 'tyle zostało na cenę −50%'}</span>
        </div>
      )}
      <p>
        <strong>Dlaczego zegar?</strong> Bo samo obejrzenie filmu niczego nie zmienia. Najłatwiej zacząć teraz, kiedy wiesz, co robić — a kto zapłacił z góry, ten naprawdę zaczyna korzystać.
      </p>
      <ul className="vsl-includes">
        {OFFER.includes.map(([t, d]) => (
          <li key={t}>
            <i>
              <Check width={14} height={14} />
            </i>
            <span>
              <strong>{t}</strong>
              {d}
            </span>
          </li>
        ))}
      </ul>
      <div className="vsl-price">
        {!clock.expired && <s>{zl(OFFER.full)}</s>}
        <b>{zl(now)}</b>
        <span>netto za rok · {zl(Math.round((now / 12) * 100) / 100)} miesięcznie</span>
      </div>
      <button
        className="vsl-cta"
        onClick={() => {
          track('CheckoutStarted', { total: now, expired: clock.expired }, attr)
          setCheckout(true)
        }}
      >
        Kupuję roczny dostęp
      </button>
      <small className="vsl-fine">Prototyp oferty: płatność nie jest jeszcze podłączona — nic nie zostanie pobrane i nie podajesz danych karty.</small>

      {checkout && (
        <div className="sheet-backdrop" onClick={() => !done && setCheckout(false)}>
          <div className="vsl-checkout" role="dialog" aria-modal="true" aria-label="Zamówienie" onClick={(e) => e.stopPropagation()}>
            {done ? (
              <div className="vsl-paid" role="status">
                <i>
                  <Check width={28} height={28} />
                </i>
                <strong>Dostęp aktywny</strong>
                <span>Teraz ustaw swój cel.</span>
              </div>
            ) : (
              <>
                <header>
                  <strong>Zamówienie</strong>
                  <button onClick={() => setCheckout(false)} aria-label="Zamknij">
                    <Close />
                  </button>
                </header>
                <p className="vsl-demo">Tryb testowy — płatność nie jest podłączona. Kliknięcie niczego nie pobiera.</p>
                <dl>
                  <dt>{OFFER.name} · 12 miesięcy</dt>
                  <dd>{zl(OFFER.full)}</dd>
                  {!clock.expired && (
                    <>
                      <dt>
                        Rabat −{OFFER.off}% (zostało {mmss(clock.left ?? 0)})
                      </dt>
                      <dd>−{zl(OFFER.full - now)}</dd>
                    </>
                  )}
                  <dt>VAT {OFFER.vat}%</dt>
                  <dd>{zl(Math.round((gross - now) * 100) / 100)}</dd>
                  <dt className="is-total">Do zapłaty</dt>
                  <dd className="is-total">{zl(gross)}</dd>
                </dl>
                <button className="vsl-cta" onClick={pay}>
                  Zapłać {zl(gross)} (test)
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
