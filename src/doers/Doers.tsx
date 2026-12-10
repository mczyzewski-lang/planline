import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { clientId, signIn } from '../auth'
import { addDays, dayMonth, today, weekdayShort } from '../dates'
import { updateSettings, useStore } from '../store'
import { joinDoers, startDate, type Draft } from './challenge'
import { DOERS, TOTAL, angleOf, progress, type Angle } from './core'
import { Film } from './Film'
import { captureAttribution, track } from './track'
import './doers.css'

const SUB = 'Metoda jest prosta: jeden cel i trzy kluczowe zadania na tydzień. Rozpisujesz je w krótkim arkuszu, a one lądują w Twoim planie w Planline.'
const HERO: Record<Angle, string> = {
  outcome: 'Rusz w 7 dni cel, który odkładasz od miesięcy.',
  identity: 'Mniej planowania. Jeden cel, trzy zadania, 7 dni.',
  unfinished: 'Ten odkładany cel? Rusz go w 7 dni.',
}

const GET: [string, string][] = [
  ['Arkusz, który prowadzi za rękę', 'Trzy pytania z podpowiedziami i przykładami. Około 5 minut.'],
  ['Cel zapisany jednym zdaniem', 'Zostaje na górze Twojego planu, żeby każda decyzja miała punkt odniesienia.'],
  ['Trzy kluczowe zadania na konkretne dni', 'Lądują w planie tygodnia z gwiazdką — nie giną między drobiazgami.'],
  ['Podsumowanie po 7 dniach', 'Ile z trzech jest zrobione — czarno na białym.'],
  ['Planline na później', 'Plan tygodnia, Kalendarz Google i tryb skupienia zostają z Tobą po wyzwaniu.'],
]

/** Kroki arkusza: pytanie, wyjaśnienie metody, pytania pomocnicze i przykłady. */
const SHEET = [
  {
    tab: 'Cel',
    q: 'Co chcesz osiągnąć?',
    why: 'Jedna rzecz, która zmieni najwięcej. Nie lista — jedno zdanie, po którym poznasz, że się udało.',
    hints: ['Co odkładasz najdłużej, choć wiesz, że jest ważne?', 'Gdyby w tym kwartale udała się tylko jedna rzecz — która?', 'Po czym poznasz, że to już?'],
    examples: ['Zdobyć pierwszych 10 klientów', 'Uruchomić sklep internetowy', 'Zmienić pracę do wakacji'],
    placeholder: 'np. Zdobyć pierwszych 10 klientów',
  },
  {
    tab: 'Tydzień',
    q: 'Co musi być gotowe za 7 dni, żeby ten cel był bliżej?',
    why: 'Cel jest daleko, tydzień jest blisko. Nazwij jeden konkretny efekt — coś, co da się pokazać albo wysłać.',
    hints: ['Wyobraź sobie koniec tygodnia. Co już istnieje, czego dziś nie ma?', 'Na co ktoś czeka i bez Ciebie nie ruszy?', 'Uczciwie: co da się zrobić w 7 dni, a nie w 7 tygodni?'],
    examples: ['Oferta wysłana do 5 firm', 'Strona produktu gotowa do pokazania', 'CV i 3 wysłane zgłoszenia'],
    placeholder: 'np. Oferta wysłana do 5 firm',
  },
  {
    tab: '3 zadania',
    q: 'Jakie 3 zadania do tego doprowadzą?',
    why: 'Kluczowe zadanie to takie, bez którego tydzień się nie uda. Zaczyna się od czasownika i da się je skończyć w jeden dzień.',
    hints: [
      'Co trzeba zrobić najpierw, żeby reszta miała sens?',
      'Które zadanie odkładasz, bo jest trudne — a nie dlatego, że jest nieważne?',
      'Czy da się to skończyć w jeden dzień? Jeśli nie, podziel.',
    ],
    examples: [],
    placeholder: '',
  },
] as const
const TASK_HINTS = ['np. Napisać ofertę i wysłać do 5 firm', 'np. Nagrać krótkie demo produktu', 'np. Zadzwonić do 3 poleconych osób']

const FAQ: [string, string][] = [
  ['Czy to naprawdę darmowe?', 'Tak. Udział w wyzwaniu jest bezpłatny i nie wymaga karty. Jeśli Planline będzie mieć płatne funkcje, pozostaną opcjonalne i na osobnych warunkach.'],
  ['Na czym polega metoda?', 'Jeden cel, a pod nim najwyżej trzy kluczowe zadania na tydzień — te, bez których cel nie ruszy. Reszta listy może poczekać. W Planline ta metoda nazywa się North Star.'],
  ['Nie wiem, jaki mam cel. Co wtedy?', 'Arkusz ma pytania pomocnicze i przykłady. Wpisz to, co odkładasz najdłużej — cel i zadania możesz potem zmienić w aplikacji.'],
  ['Co, jeśli nie zrobię wszystkich trzech?', 'Nic się nie kasuje. Po 7 dniach zobaczysz uczciwy wynik: ile z trzech jest zrobione. Niezrobione zadania zostają w planie.'],
  [
    'Czy potrzebuję dodatkowej aplikacji?',
    'Nie. Planline działa w przeglądarce na telefonie i komputerze i można go dodać do ekranu głównego. Konto Google jest opcjonalne — służy do synchronizacji między urządzeniami.',
  ],
  [
    'Kiedy zaczynamy?',
    DOERS.cohortStart && DOERS.cohortStart > today() ? `Wspólny start: ${dayMonth(DOERS.cohortStart)}. Arkusz możesz wypełnić już teraz.` : 'Dziś albo jutro — wybierasz na końcu arkusza.',
  ],
  [
    'Czy mój cel i zadania są publiczne?',
    'Nie. Bez konta zostają w tej przeglądarce, a z kontem synchronizują się tylko między Twoimi urządzeniami. Udostępnić możesz wyłącznie liczbowy wynik — i tylko jeśli zechcesz.',
  ],
]

const DRAFT = 'planline:doers-draft'
const SPREAD = [0, 2, 4]
const uid = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36)
/** Szkic żyje tylko w tej karcie (sessionStorage) — nie zostaje na współdzielonym urządzeniu. */
function loadDraft(): Draft {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')
    if (d && typeof d.id === 'string' && Array.isArray(d.titles))
      return {
        id: d.id,
        goal: String(d.goal ?? ''),
        week: String(d.week ?? ''),
        titles: [0, 1, 2].map((i) => String(d.titles[i] ?? '')),
        days: [0, 1, 2].map((i) => (Number.isInteger(d.days?.[i]) && d.days[i] >= 0 && d.days[i] < DOERS.days ? d.days[i] : SPREAD[i])),
        when: d.when === 'tomorrow' ? 'tomorrow' : 'today',
      }
  } catch {
    /* uszkodzony szkic — zaczynamy od pustego */
  }
  return { id: uid(), goal: '', week: '', titles: ['', '', ''], days: [...SPREAD], when: 'today' }
}

const Tick = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.500 4.500L19 7.500" />
  </svg>
)

type StepId = 0 | 1 | 2 | 3 | 'save' | 'going'

/** Publiczny landing wyzwania DOERS — /doers. */
export default function Doers() {
  const { tasks, settings } = useStore()
  const attr = useMemo(() => captureAttribution(), [])
  const angle = angleOf(attr.angle)
  const now = today()
  const mine = settings.doers ? progress(tasks, settings.doers, now) : null
  const inside = !!mine && mine.state !== 'ended' && !settings.doers!.closed

  const [draft, setDraft] = useState(() => {
    const d = loadDraft()
    // kto ma już główny cel w Planline, zaczyna od niego
    return d.goal || !settings.mainGoal?.text ? d : { ...d, goal: settings.mainGoal.text }
  })
  const [step, setStep] = useState<StepId>(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sticky, setSticky] = useState(false)
  const heroCta = useRef<HTMLElement>(null)
  const form = useRef<HTMLElement>(null)
  const final = useRef<HTMLElement>(null)
  const started = useRef(false)

  useEffect(() => {
    const before = document.title
    document.title = 'Jeden cel, trzy zadania, 7 dni — darmowe wyzwanie DOERS | Planline'
    track('DoersLandingViewed', {}, attr)
    return () => void (document.title = before)
  }, [attr])

  // przyklejony przycisk: po przewinięciu hero, ale nie nad arkuszem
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
    if (!started.current && (next.goal.trim() || next.titles.some((t) => t.trim()))) {
      started.current = true
      track('TaskDraftStarted', {}, attr)
    }
  }

  const cta = (place: string) => () => track('ChallengeCTAClicked', { place }, attr)
  const go = (next: 0 | 1 | 2 | 3) => {
    if (typeof step === 'number' && next > step) track('WorkbookStep', { step: next }, attr)
    setStep(next)
    form.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  /** Zapis do planu i przejście do aplikacji — cel i zadania czekają w planie. */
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

  const count = draft.titles.filter((t) => t.trim()).length
  const submit = () => {
    track('TaskDraftSubmitted', { count, skipped: count === 0 }, attr)
    // zalogowani i instalacje bez logowania Google nie potrzebują kroku z kontem
    if (settings.user || !clientId()) return enter(draft)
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

  const toForm = () => {
    track('ChallengeCTAClicked', { place: 'film' }, attr)
    form.current?.scrollIntoView({ behavior: 'smooth' })
  }
  const goHref = inside ? '/' : '#start'
  const first = startDate(draft.when, now)
  const dayLabel = (i: number) => (addDays(first, i) === now ? 'dziś' : addDays(first, i) === addDays(now, 1) ? 'jutro' : weekdayShort(addDays(first, i)))
  const sheet = step === 0 || step === 1 || step === 2 ? SHEET[step] : null
  const value = step === 0 ? draft.goal : draft.week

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
            Metoda
          </a>
          <a href="/">{settings.user ? 'Mój plan' : 'Zaloguj się'}</a>
        </nav>
      </header>

      <main>
        <section className="dz-hero" ref={heroCta}>
          <p className="dz-eyebrow">Darmowe wyzwanie DOERS · 7 dni</p>
          <h1>{HERO[angle]}</h1>
          <p className="dz-sub">{SUB}</p>
          <ul className="dz-ticks">
            <li>0 zł</li>
            <li>Bez karty</li>
            <li>Bez konta</li>
          </ul>
          <Film attr={attr} onCta={toForm} />
          <a className="dz-btn" href={goHref} onClick={cta('hero')}>
            {inside ? 'Wróć do swojego planu' : 'Wypełnij arkusz'}
          </a>
          <p className="dz-micro">
            {inside
              ? `Jesteś w wyzwaniu · ${mine!.state === 'before' ? 'start przed Tobą' : `dzień ${mine!.day} z ${DOERS.days}`} · ${mine!.total}/${TOTAL}`
              : 'Trzy pytania, około 5 minut. Wszystko możesz potem zmienić.'}
          </p>
        </section>

        <section className="dz-sec dz-start" id="start" ref={form}>
          {step === 'going' ? (
            <div className="dz-going" role="status">
              <span className="dz-going-mark">
                <Tick />
              </span>
              <h2>Plan gotowy.</h2>
              <p>Osadzamy go w Planline…</p>
            </div>
          ) : inside ? (
            <>
              <h2>Jesteś w wyzwaniu.</h2>
              <p>
                {mine!.state === 'before' ? `Start ${dayMonth(settings.doers!.start)}.` : `Dzień ${mine!.day} z ${DOERS.days}.`} Kluczowe zadania: {mine!.total}/{TOTAL}. Twój plan czeka.
              </p>
              <a className="dz-btn" href="/">
                Wróć do swojego planu
              </a>
            </>
          ) : step === 'save' ? (
            <div className="dz-save">
              <h2>Gdzie zapisać Twój plan?</h2>
              <p>Z kontem Google plan jest na każdym urządzeniu. Bez konta zostaje w tej przeglądarce — zalogować się możesz później.</p>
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
              <button type="button" className="dz-skip" onClick={() => setStep(3)}>
                Wróć do planu
              </button>
            </div>
          ) : (
            <form
              className="dz-sheet"
              onSubmit={(e) => {
                e.preventDefault()
                if (step === 3) submit()
                else go((step + 1) as 1 | 2 | 3)
              }}
            >
              <ol className="dz-tabs" aria-label="Kroki arkusza">
                {[...SHEET.map((x) => x.tab), 'Plan'].map((t, i) => (
                  <li key={t} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
                    <button type="button" disabled={i > step} onClick={() => go(i as 0 | 1 | 2 | 3)}>
                      <b>{i < step ? <Tick /> : i + 1}</b> {t}
                    </button>
                  </li>
                ))}
              </ol>

              {sheet ? (
                <>
                  <h2>{sheet.q}</h2>
                  <p>{sheet.why}</p>
                  {step === 2 ? (
                    <>
                      {draft.goal.trim() && (
                        <p className="dz-recap">
                          <b>Cel:</b> {draft.goal.trim()}
                          {draft.week.trim() && (
                            <>
                              <br />
                              <b>Za 7 dni:</b> {draft.week.trim()}
                            </>
                          )}
                        </p>
                      )}
                      {draft.titles.map((t, i) => (
                        <div key={i} className="dz-key">
                          <label className="dz-field">
                            <span>Kluczowe zadanie {i + 1}</span>
                            <input
                              value={t}
                              onChange={(e) => edit({ titles: draft.titles.map((x, j) => (j === i ? e.target.value : x)) })}
                              placeholder={TASK_HINTS[i]}
                              maxLength={200}
                              autoComplete="off"
                              enterKeyHint={i < 2 ? 'next' : 'done'}
                            />
                          </label>
                          {t.trim() && (
                            <div className="dz-days" role="radiogroup" aria-label={`Dzień zadania ${i + 1}`}>
                              {Array.from({ length: DOERS.days }, (_, d) => (
                                <button key={d} type="button" role="radio" aria-checked={draft.days[i] === d} onClick={() => edit({ days: draft.days.map((x, j) => (j === i ? d : x)) })}>
                                  {dayLabel(d)}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </>
                  ) : (
                    <>
                      <label className="dz-field">
                        <span>{step === 0 ? 'Mój cel' : 'Za 7 dni'}</span>
                        <textarea
                          key={step}
                          rows={2}
                          value={value}
                          onChange={(e) => edit(step === 0 ? { goal: e.target.value } : { week: e.target.value })}
                          placeholder={sheet.placeholder}
                          maxLength={240}
                          autoComplete="off"
                        />
                      </label>
                      <div className="dz-examples">
                        <span>Przykłady:</span>
                        {sheet.examples.map((x) => (
                          <button key={x} type="button" onClick={() => edit(step === 0 ? { goal: x } : { week: x })}>
                            {x}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  <details className="dz-hints">
                    <summary>Nie wiem, co wpisać</summary>
                    <ul>
                      {sheet.hints.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </details>
                  <button className="dz-btn" disabled={step === 0 && !draft.goal.trim()} onClick={step === 0 ? cta('form') : undefined}>
                    {step === 2 ? 'Zobacz swój plan' : 'Dalej'}
                  </button>
                  {step > 0 && (
                    <button type="button" className="dz-skip" onClick={() => go((step + 1) as 2 | 3)}>
                      {step === 1 ? 'Pomiń to pytanie' : 'Dodam zadania później'}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h2>Twój plan na 7 dni</h2>
                  <div className="dz-plan">
                    <p className="dz-plan-goal">
                      <small>Cel</small>
                      {draft.goal.trim()}
                    </p>
                    {draft.week.trim() && (
                      <p>
                        <small>Za 7 dni</small>
                        {draft.week.trim()}
                      </p>
                    )}
                    <small>3 kluczowe zadania</small>
                    {count ? (
                      <ul>
                        {draft.titles.map((t, i) =>
                          t.trim() ? (
                            <li key={i}>
                              <i />
                              <span>{t.trim()}</span>
                              <em>{dayLabel(draft.days[i])}</em>
                            </li>
                          ) : null,
                        )}
                      </ul>
                    ) : (
                      <p className="dz-plan-empty">Jeszcze puste — dopiszesz je w Planline.</p>
                    )}
                  </div>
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
                  <button className="dz-btn">Osadź plan w Planline</button>
                  <button type="button" className="dz-skip" onClick={() => go(2)}>
                    Popraw
                  </button>
                  <p className="dz-micro">Cel trafi na górę planu, a zadania na wybrane dni — z gwiazdką. Wszystko da się potem zmienić.</p>
                </>
              )}
            </form>
          )}
        </section>

        <section className="dz-sec" id="jak">
          <p className="dz-eyebrow">Metoda</p>
          <h2>Dużo robisz, a cel stoi? Brakuje połączenia.</h2>
          <p>Większość list zadań nie ma celu, a większość celów nie ma zadań. Dlatego odhaczasz drobiazgi, a ważne rzeczy czekają. Metoda łączy jedno z drugim w trzech krokach.</p>
          <ol className="dz-steps">
            <Step n="1" title="Jeden cel.">
              Jedno zdanie, które mówi, dokąd idziesz. Zostaje na górze planu i każde zadanie da się do niego porównać.
            </Step>
            <Step n="2" title="Trzy kluczowe zadania na tydzień.">
              Te, bez których cel nie ruszy. Najwyżej trzy, każde na konkretny dzień. Reszta listy może poczekać.
            </Step>
            <Step n="3" title="Dzień zaczynasz od kluczowego zadania.">
              W Planline mają gwiazdkę, więc widać je od razu. Zrobisz tylko je — tydzień był dobry.
            </Step>
          </ol>
        </section>

        <section className="dz-sec dz-get">
          <p className="dz-eyebrow">Co dostajesz</p>
          <h2>Wszystko, czego trzeba na te 7 dni.</h2>
          <ul>
            {GET.map(([t, d]) => (
              <li key={t}>
                <i>
                  <Tick />
                </i>
                <div>
                  <strong>{t}</strong>
                  <span>{d}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="dz-price">
            <b>0 zł</b>
            <p>
              <strong>Dlaczego za darmo?</strong> Bo jeśli ten tydzień ruszy Twój cel z miejsca, zostaniesz w Planline na dłużej. Jeśli nie — nic nie tracisz: nie podajesz karty ani nawet adresu
              e-mail.
            </p>
          </div>
        </section>

        <section className="dz-sec dz-who">
          <div>
            <h3>To jest dla Ciebie, jeśli</h3>
            <ul>
              <li>masz cel, który odkładasz od miesięcy,</li>
              <li>dużo robisz, a ważne rzeczy stoją w miejscu,</li>
              <li>wolisz rozpisać i zrobić niż oglądać kolejny film o produktywności.</li>
            </ul>
          </div>
          <div className="is-not">
            <h3>To nie jest dla Ciebie, jeśli</h3>
            <ul>
              <li>szukasz kursu albo codziennych lekcji,</li>
              <li>chcesz, żeby ktoś wybrał cel i zadania za Ciebie,</li>
              <li>potrzebujesz systemu do zarządzania całym zespołem.</li>
            </ul>
          </div>
        </section>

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
          <h2>Za 7 dni ten cel może być już w ruchu.</h2>
          <a className="dz-btn" href={goHref} onClick={cta('final')}>
            {inside ? 'Wróć do swojego planu' : 'Wypełnij arkusz'}
          </a>
        </section>
      </main>

      <footer className="dz-foot">
        <span>DOERS. by Planline · © Galactic Sp. z o.o.</span>
        <span>
          <a href="/privacy">Polityka prywatności</a> · <a href="/terms">Warunki korzystania</a>
        </span>
      </footer>

      {!inside && step === 0 && (
        <a className={`dz-sticky ${sticky ? 'is-on' : ''}`} href="#start" onClick={cta('sticky')} tabIndex={sticky ? 0 : -1} aria-hidden={!sticky}>
          Wypełnij arkusz · 0 zł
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
