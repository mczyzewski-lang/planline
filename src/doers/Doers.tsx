import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { clientId, signIn } from '../auth'
import { dayMonth, today } from '../dates'
import { updateSettings, useStore } from '../store'
import { joinDoers, startDate, type Draft } from './challenge'
import { DOERS, TOTAL, angleOf, progress, type Angle } from './core'
import { captureAttribution, track } from './track'
import './doers.css'

const HERO: Record<Angle, { h1: string; sub: string }> = {
  outcome: { h1: '7 dni. 21 ważnych zadań. Jeden lepszy tydzień.', sub: 'Codziennie wybierz trzy ważne rzeczy. Zrealizuj je. Nabierz rozpędu w tym, co naprawdę ma dla Ciebie znaczenie.' },
  identity: { h1: 'Mniej scrollowania. Więcej działania.', sub: 'Siedem dni, żeby zacząć robić to, co od dawna sobie obiecujesz. Trzy ważne zadania dziennie — Twoje, nie cudze.' },
  unfinished: { h1: 'Wreszcie rusz z tym, co odkładasz.', sub: 'Zamień odkładane plany w siedem dni konkretnego działania. Trzy ważne zadania dziennie, zaczynając od jednego kroku.' },
}

const PLACEHOLDERS = ['Jedna rzecz, która przybliża mnie do celu', 'Ważna rzecz, którą odkładam', 'Jedna rzecz, którą realnie mogę skończyć']
const DEMO = ['Skończyć ofertę', '45 minut skupionej pracy', 'Załatwić to, co odkładam']

const FAQ: [string, string][] = [
  ['Czy to naprawdę darmowe?', 'Tak. Udział w wyzwaniu jest bezpłatny i nie wymaga karty. Jeśli Planline będzie mieć płatne funkcje, pozostaną opcjonalne i na osobnych warunkach.'],
  ['Jakie zadania wybierać?', 'Własne, konkretne i realne do zrobienia w jeden dzień. Jedno dziennie niech przybliża Cię do ważnego celu.'],
  ['Co, jeśli opuszczę dzień?', 'Wracasz następnego dnia. Dotychczasowy postęp zostaje — nie zaczynasz od zera.'],
  [
    'Czy potrzebuję dodatkowej aplikacji?',
    'Nie. Planline działa w przeglądarce na telefonie i komputerze i można go dodać do ekranu głównego. Konto Google jest opcjonalne — służy do synchronizacji między urządzeniami.',
  ],
  [
    'Kiedy zaczynamy?',
    DOERS.cohortStart && DOERS.cohortStart > today()
      ? `Wspólny start: ${dayMonth(DOERS.cohortStart)}. Zadania możesz zaplanować już teraz.`
      : 'Dziś albo jutro — wybierasz przy zapisie swoich pierwszych zadań.',
  ],
  ['Co po siedmiu dniach?', 'Zobaczysz podsumowanie tygodnia, a Twoje zadania zostaną w planie. Możesz dalej korzystać z Planline bez ponownej rejestracji.'],
  [
    'Czy moje zadania są publiczne?',
    'Nie. Bez konta zadania zostają w tej przeglądarce, a z kontem synchronizują się tylko między Twoimi urządzeniami. Udostępnić możesz wyłącznie liczbowy wynik — i tylko jeśli zechcesz.',
  ],
]

const DRAFT = 'planline:doers-draft'
const uid = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36)
/** Szkic żyje tylko w tej karcie (sessionStorage) — nie zostaje na współdzielonym urządzeniu. */
function loadDraft(): Draft {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')
    if (d && typeof d.id === 'string' && Array.isArray(d.titles)) return { id: d.id, titles: [0, 1, 2].map((i) => String(d.titles[i] ?? '')), when: d.when === 'tomorrow' ? 'tomorrow' : 'today' }
  } catch {
    /* uszkodzony szkic — zaczynamy od pustego */
  }
  return { id: uid(), titles: ['', '', ''], when: 'today' }
}

const Tick = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.500 4.500L19 7.500" />
  </svg>
)

/** Publiczny landing wyzwania DOERS — /doers. */
export default function Doers() {
  const { tasks, settings } = useStore()
  const attr = useMemo(() => captureAttribution(), [])
  const angle = angleOf(attr.angle)
  const hero = HERO[angle]
  const now = today()
  const mine = settings.doers ? progress(tasks, settings.doers, now) : null
  const inside = !!mine && mine.state !== 'ended'

  const [draft, setDraft] = useState(loadDraft)
  const [step, setStep] = useState<'form' | 'save' | 'going'>('form')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sticky, setSticky] = useState(false)
  const heroCta = useRef<HTMLAnchorElement>(null)
  const form = useRef<HTMLElement>(null)
  const final = useRef<HTMLElement>(null)
  const started = useRef(false)

  useEffect(() => {
    const before = document.title
    document.title = '7 dni działania — darmowe wyzwanie DOERS | Planline'
    track('DoersLandingViewed', {}, attr)
    return () => void (document.title = before)
  }, [attr])

  // przyklejony przycisk: po przewinięciu hero, ale nie nad formularzem
  useEffect(() => {
    const seen = new Map<Element, boolean>()
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) seen.set(en.target, en.isIntersecting)
      setSticky(!seen.get(heroCta.current!) && !seen.get(form.current!) && !seen.get(final.current!))
    })
    if (heroCta.current) io.observe(heroCta.current)
    if (form.current) io.observe(form.current)
    if (final.current) io.observe(final.current)
    return () => io.disconnect()
  }, [])

  const edit = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(next))
    } catch {
      /* tryb prywatny — szkic zostaje w pamięci strony */
    }
    if (!started.current && next.titles.some((t) => t.trim())) {
      started.current = true
      track('TaskDraftStarted', {}, attr)
    }
  }

  const cta = (place: string) => () => track('ChallengeCTAClicked', { place }, attr)

  /** Zapis do planu i przejście do aplikacji — zadania czekają na liście. */
  const enter = (d: Draft) => {
    setStep('going')
    joinDoers(d, angle, Object.fromEntries(Object.entries(attr).filter(([k]) => k !== 'angle')))
    if (!settings.user) updateSettings({ skippedLogin: true })
    try {
      sessionStorage.removeItem(DRAFT)
    } catch {
      /* nic do sprzątania */
    }
    setTimeout(() => location.assign('/'), 900)
  }

  const submit = (skip: boolean) => {
    const d = skip ? { ...draft, titles: [] } : draft
    const count = d.titles.filter((t) => t.trim()).length
    track('TaskDraftSubmitted', { count, skipped: skip }, attr)
    if (skip) setDraft(d)
    // zalogowani i instalacje bez logowania Google nie potrzebują kroku z kontem
    if (settings.user || !clientId()) return enter(d)
    setStep('save')
  }

  const google = async () => {
    setBusy(true)
    setError('')
    track('SignupStarted', {}, attr)
    try {
      await signIn()
      track('SignupCompleted', {}, attr)
      enter(draft)
    } catch (e) {
      setError(`${(e as Error).message} Możesz zacząć bez konta — albo otworzyć tę stronę w przeglądarce (Safari, Chrome) i spróbować ponownie.`)
    } finally {
      setBusy(false)
    }
  }

  const goLabel = inside ? 'Wróć do swojej listy' : 'Dołącz do darmowego wyzwania'
  const goHref = inside ? '/' : '#start'
  const startLabel = startDate(draft.when, now)

  return (
    <div className="dz">
      <header className="dz-nav">
        <a className="dz-lockup" href="/doers" aria-label="DOERS by Planline">
          <img src="/logo.svg" alt="" width={30} height={30} />
          <strong>DOERS.</strong>
          <span>by Planline</span>
        </a>
        <nav>
          <a className="dz-nav-how" href="#jak">
            Jak to działa
          </a>
          <a href="/">{settings.user ? 'Mój plan' : 'Zaloguj się'}</a>
        </nav>
      </header>

      <main>
        <section className="dz-hero">
          <div className="dz-hero-copy">
            <p className="dz-eyebrow">Darmowe 7-dniowe wyzwanie DOERS</p>
            <h1>{hero.h1}</h1>
            <p className="dz-sub">{hero.sub}</p>
            <a ref={heroCta} className="dz-btn" href={goHref} onClick={cta('hero')}>
              {goLabel}
            </a>
            <p className="dz-micro">
              {inside
                ? `Jesteś w wyzwaniu · ${mine!.state === 'before' ? 'start przed Tobą' : `dzień ${mine!.day} z ${DOERS.days}`} · ${mine!.total}/${TOTAL}`
                : 'Darmowy udział. Bez karty. Twoje cele, Twoje tempo.'}
            </p>
          </div>
          <div className="dz-hero-media">
            {DOERS.vsl.src ? <Vsl attr={attr} /> : <Demo attr={attr} />}
            <p className="dz-caption">Żadnej kolejnej teorii produktywności. Po prostu trzy ważne rzeczy dziennie przez siedem dni.</p>
          </div>
        </section>

        <section className="dz-sec dz-problem">
          <h2>Planowanie to nie to samo co działanie.</h2>
          <p>Kolejny film o produktywności. Kolejny idealny plan. Kolejna lista rzeczy na kiedyś. Wyzwanie DOERS pomaga zamienić zamiary w konkretne działanie.</p>
          <div className="dz-versus" aria-hidden="true">
            <ul className="dz-noise">
              {[
                'Obejrzeć: „5 systemów produktywności”',
                'Przepisać listę do nowej aplikacji',
                'Zaplanować idealny tydzień',
                'Poczytać o nawykach',
                'Uporządkować kolory etykiet',
                'Zacząć od poniedziałku',
              ].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <ul className="dz-clean">
              {DEMO.map((t, i) => (
                <li key={t} className={i < 2 ? 'is-done' : ''}>
                  <i>{i < 2 && <Tick />}</i>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="dz-sec" id="jak">
          <h2>Jak to działa</h2>
          <ol className="dz-steps">
            <Step n="1" title="Zaplanuj.">
              Wybierz trzy ważne zadania. Przynajmniej jedno niech przybliża Cię do istotnego celu.
            </Step>
            <Step n="2" title="Zrób.">
              Skup się na swojej liście. Odhacz rzeczy, które rzeczywiście wykonasz.
            </Step>
            <Step n="3" title="Zobacz.">
              Zobacz postęp. Powtórz jutro. Jeśli chcesz, podziel się wynikiem.
            </Step>
          </ol>
          {DOERS.vsl.src && <Demo attr={attr} />}
        </section>

        <section className="dz-sec dz-start" id="start" ref={form}>
          {step === 'going' ? (
            <div className="dz-going" role="status">
              <span className="dz-going-mark">
                <Tick />
              </span>
              <h2>Jesteś w DOERS.</h2>
              <p>Otwieramy Twoją listę…</p>
            </div>
          ) : inside ? (
            <>
              <h2>Jesteś w wyzwaniu.</h2>
              <p>
                {mine!.state === 'before' ? `Start ${dayMonth(settings.doers!.start)}.` : `Dzień ${mine!.day} z ${DOERS.days}.`} Zrobione: {mine!.total}/{TOTAL}. Twoja lista czeka.
              </p>
              <a className="dz-btn" href="/">
                Wróć do swojej listy
              </a>
            </>
          ) : step === 'form' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submit(false)
              }}
            >
              <h2>Jakie trzy rzeczy chcesz zrobić?</h2>
              <p>Zacznij od listy na jutro (lub na dziś, jeśli startujesz teraz). Twoje zadania będą gotowe po dołączeniu.</p>
              {draft.titles.map((t, i) => (
                <label key={i} className="dz-field">
                  <span>Zadanie {i + 1}</span>
                  <input
                    value={t}
                    onChange={(e) => edit({ titles: draft.titles.map((x, j) => (j === i ? e.target.value : x)) })}
                    placeholder={PLACEHOLDERS[i]}
                    maxLength={200}
                    autoComplete="off"
                    enterKeyHint={i < 2 ? 'next' : 'done'}
                  />
                </label>
              ))}
              {DOERS.cohortStart && DOERS.cohortStart > now ? (
                <p className="dz-when-note">Wspólny start: {dayMonth(DOERS.cohortStart)}.</p>
              ) : (
                <div className="dz-when" role="radiogroup" aria-label="Kiedy zaczynasz">
                  {(['today', 'tomorrow'] as const).map((w) => (
                    <button key={w} type="button" role="radio" aria-checked={draft.when === w} onClick={() => edit({ when: w })}>
                      {w === 'today' ? 'Zaczynam dziś' : 'Zaczynam jutro'}
                    </button>
                  ))}
                </div>
              )}
              <button className="dz-btn" onClick={cta('form')}>
                Zapisz zadania i dołącz
              </button>
              <button type="button" className="dz-skip" onClick={() => submit(true)}>
                Dodam zadania później
              </button>
              <p className="dz-micro">Możesz wpisać jedno, dwa albo trzy. Wszystko da się potem zmienić.</p>
            </form>
          ) : (
            <div className="dz-save">
              <h2>Gotowe. Gdzie zapisać Twoje wyzwanie?</h2>
              <p>Start: {startLabel === now ? 'dziś' : dayMonth(startLabel)}. Z kontem Google postęp jest na każdym urządzeniu. Bez konta zostaje w tej przeglądarce — zalogować się możesz później.</p>
              <button className="dz-btn dz-btn--light" onClick={google} disabled={busy}>
                {busy ? 'Logowanie…' : 'Kontynuuj z Google'}
              </button>
              <button className="dz-btn dz-btn--line" onClick={() => enter(draft)} disabled={busy}>
                Zacznij bez konta
              </button>
              {error && (
                <p className="dz-error" role="alert">
                  {error}
                </p>
              )}
              <button type="button" className="dz-skip" onClick={() => setStep('form')}>
                Wróć do zadań
              </button>
            </div>
          )}
        </section>

        <section className="dz-sec dz-manifest">
          <h2>Bądź Doersem.</h2>
          <p>Nie musisz mieć idealnego planu. Wystarczy, że zrobisz kolejny krok. Wracasz do działania. Robisz to, co ważne — nawet gdy nie wszystko idzie idealnie.</p>
          <p className="dz-big">Miało być zrobione. I jest.</p>
        </section>

        {DOERS.share && (
          <section className="dz-sec dz-share">
            <div>
              <h2>Twój wynik, jeśli zechcesz go pokazać.</h2>
              <p>Po drodze możesz udostępnić kartę z liczbami: który dzień i ile zadań zrobionych. Bez nazw i treści zadań. Zawsze dobrowolnie.</p>
            </div>
            <figure className="dz-card" aria-label="Przykład karty postępu">
              <strong>DOERS.</strong>
              <span>7 DAYS OF DOING</span>
              <b>DZIEŃ 3/7</b>
              <em>9/21</em>
              <span>ZADAŃ ZROBIONYCH</span>
              <small>#DoersChallenge</small>
              <figcaption>Przykład — karta pokaże Twoje prawdziwe liczby.</figcaption>
            </figure>
          </section>
        )}

        <section className="dz-sec dz-faq">
          <h2>Pytania</h2>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>

        <section className="dz-sec dz-final" ref={final}>
          <h2>Co za siedem dni będzie już zrobione?</h2>
          <a className="dz-btn" href={goHref} onClick={cta('final')}>
            {inside ? 'Wróć do swojej listy' : 'Zaczynam swoje 7 dni'}
          </a>
        </section>
      </main>

      <footer className="dz-foot">
        <span>DOERS. by Planline · © Galactic Sp. z o.o.</span>
        <span>
          <a href="/privacy">Polityka prywatności</a> · <a href="/terms">Warunki korzystania</a>
        </span>
      </footer>

      {!inside && step === 'form' && (
        <a className={`dz-sticky ${sticky ? 'is-on' : ''}`} href="#start" onClick={cta('sticky')} tabIndex={sticky ? 0 : -1} aria-hidden={!sticky}>
          Dołącz do darmowego wyzwania
        </a>
      )}
    </div>
  )
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <li>
      <b>{n}</b>
      <div>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </li>
  )
}

/** Podgląd mechaniki: klikalna lista dnia. To tylko demo — nic się nie zapisuje i nie liczy jako aktywacja. */
function Demo({ attr }: { attr: Record<string, string> }) {
  const [done, setDone] = useState([true, false, false])
  const count = done.filter(Boolean).length
  const total = 9 + count
  return (
    <div className="dz-demo">
      <header>
        <strong>DOERS.</strong>
        <span>Dzień 4 z 7</span>
        <b>
          {total}/{TOTAL}
        </b>
      </header>
      <div className="dz-demo-days" aria-hidden="true">
        {[3, 3, 3, count, 0, 0, 0].map((d, i) => (
          <i key={i} className={d >= 3 ? 'is-full' : i === 3 ? 'is-today' : ''}>
            {d >= 3 ? <Tick /> : i + 1}
          </i>
        ))}
      </div>
      <p className="dz-demo-head">
        Twoje 3 na dziś <b>{count}/3</b>
      </p>
      <ul>
        {DEMO.map((t, i) => (
          <li key={t}>
            <button
              role="checkbox"
              aria-checked={done[i]}
              onClick={() => {
                setDone(done.map((x, j) => (j === i ? !x : x)))
                track('DemoTaskToggled', {}, attr)
              }}
            >
              <i>{done[i] && <Tick />}</i>
              <span>{t}</span>
            </button>
          </li>
        ))}
      </ul>
      <small>Demo — przykładowe zadania. Kliknij, żeby odhaczyć.</small>
    </div>
  )
}

/** Film: odtwarzany dopiero po kliknięciu, z napisami i transkrypcją, jeśli są w konfiguracji. */
function Vsl({ attr }: { attr: Record<string, string> }) {
  const [failed, setFailed] = useState(false)
  const sent = useRef(new Set<number>())
  if (failed) return <Demo attr={attr} />
  return (
    <video
      className="dz-video"
      controls
      playsInline
      preload="none"
      poster={DOERS.vsl.poster || undefined}
      onError={() => setFailed(true)}
      onPlay={() => {
        if (sent.current.has(0)) return
        sent.current.add(0)
        track('VSLStarted', {}, attr)
      }}
      onTimeUpdate={(e) => {
        const v = e.currentTarget
        if (!v.duration) return
        for (const pct of [25, 50, 75, 100]) {
          if (sent.current.has(pct) || (v.currentTime / v.duration) * 100 < pct - 1) continue
          sent.current.add(pct)
          track('VSLProgress', { pct }, attr)
        }
      }}
    >
      <source src={DOERS.vsl.src} />
      {DOERS.vsl.captions && <track kind="captions" src={DOERS.vsl.captions} srcLang="pl" label="Polski" default />}
    </video>
  )
}
