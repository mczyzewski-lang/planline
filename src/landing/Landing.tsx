import { useEffect, useRef, useState, type ReactNode } from 'react'
import { clientId, signIn } from '../auth'
import { ArrowUp, Check, Logo, Play, Spaces, Star } from '../icons'
import { HowVideo } from '../HowVideo'
import { GoogleG, Login } from '../Login'
import { OFFERS, PLAN_PRICE, planTaskCount } from '../shop/plan'
import { updateSettings } from '../store'
import './landing.css'

/**
 * Strona główna dla niezalogowanych: tłumaczy, po co jest Planline i jak działa,
 * w tonie „konkretna oferta” - problem, mechanizm, co dostajesz, obiekcje, wezwanie do działania.
 * Zasady: żadnych zmyślonych liczb, opinii ani odliczania; tylko to, co aplikacja naprawdę robi.
 */
export function Landing() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [card, setCard] = useState(false)
  const [film, setFilm] = useState(false)

  // bez wbudowanego identyfikatora Google (instalacja własna) logowanie wymaga starego ekranu z polem konfiguracji
  if (card) return <Login />

  const login = async () => {
    if (!clientId()) return setCard(true)
    setBusy(true)
    setError(null)
    try {
      await signIn()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const guest = () => updateSettings({ skippedLogin: true })

  const Cta = ({ dark }: { dark?: boolean }) => (
    <div className={`lp-cta ${dark ? 'lp-cta--dark' : ''}`}>
      <button className="lp-btn lp-btn--main" onClick={guest}>
        Zacznij teraz - bez konta <ArrowUp width={18} height={18} className="lp-arrow" />
      </button>
      <button className="lp-btn lp-btn--google" onClick={login} disabled={busy}>
        <GoogleG /> {busy ? 'Logowanie…' : 'Zaloguj się przez Google'}
      </button>
      <small>Bez karty. Bez logowania zadania zostają w tej przeglądarce - konto dodaje synchronizację i kalendarz.</small>
      {error && (
        <p className="lp-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )

  return (
    <div className="lp">
      <header className="lp-top">
        <span className="lp-brand">
          <Logo size={34} /> Planline
        </span>
        <span className="lp-top-right">
          <button className="lp-login" onClick={login} disabled={busy}>
            Zaloguj się
          </button>
          <Menu />
        </span>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-text">
          <p className="lp-eyebrow">Planer tygodnia dla ludzi, którzy mają za dużo na głowie</p>
          <h1>
            Nie masz problemu z czasem. Masz problem z tym, że <mark>wszystko jest „ważne”</mark>.
          </h1>
          <p className="lp-sub">
            Planline każe Ci wybrać najwyżej 3 zadania, które naprawdę ruszają tydzień - i układa wokół nich całą resztę. Otwierasz, wpisujesz, robisz.
          </p>
          <Cta />
        </div>
        <div className="lp-vsl">
          <HowVideo
            src="/landing-media/vsl.mp4"
            poster="/landing-media/vsl.jpg"
            autoPlay={false}
            label="Odtwórz film: jak działa Planline"
            after={(replay) => (
              <>
                <button className="lp-btn lp-btn--yellow" onClick={guest}>
                  Zacznij teraz - bez konta <ArrowUp width={18} height={18} className="lp-arrow" />
                </button>
                <button className="lp-replay" onClick={replay}>
                  Obejrzyj jeszcze raz
                </button>
              </>
            )}
          />
          <small>Film · 1 min · z dźwiękiem</small>
        </div>
      </section>

      <section className="lp-band lp-problem">
        <h2>Lista na 47 pozycji to nie plan. To lista wyrzutów sumienia.</h2>
        <ul className="lp-pains">
          <li>Dopisujesz zadania szybciej, niż je odhaczasz.</li>
          <li>Najważniejsza rzecz tygodnia przegrywa z mailem „na już”.</li>
          <li>W piątek jesteś zmęczony, a nie umiesz powiedzieć, co właściwie zostało zrobione.</li>
        </ul>
        <p className="lp-punch">
          To nie lenistwo. To brak filtra. <strong>Planline jest tym filtrem.</strong>
        </p>
      </section>

      <section className="lp-sec" id="jak-to-dziala">
        <p className="lp-eyebrow">Jak to działa</p>
        <h2>Trzy kroki. Żadnego „systemu” do nauczenia.</h2>
        <ol className="lp-steps">
          <Step n={1} title="Wybierz North Star tygodnia">
            Najwyżej 3 kluczowe zadania. Limit jest celowy: jeśli wszystko jest priorytetem, nic nim nie jest. Czwarta gwiazdka? Najpierw zdejmij którąś z poprzednich.
          </Step>
          <Step n={2} title="Wrzuć resztę jednym zdaniem">
            Piszesz <code>13:00 60m Call z klientem</code> - godzina i czas trwania ustawiają się same. Bez formularzy, bez klikania po polach.
          </Step>
          <Step n={3} title="Rób jedną rzecz naraz">
            Tryb skupienia z minutnikiem pokazuje tylko to, nad czym teraz siedzisz. Czego nie skończysz, przechodzi na następny dzień - nic nie ginie.
          </Step>
        </ol>
        <Phone />
      </section>

      <section className="lp-sec lp-why">
        <p className="lp-eyebrow">Dlaczego warto</p>
        <h2>Duży wynik. Mały wysiłek. Bez czekania.</h2>
        <div className="lp-grid4">
          <Tile k="Wynik" v="Tydzień, w którym wiesz, co musi być zrobione - i widzisz, czy to robisz." />
          <Tile k="Dlaczego to działa" v="Limit gwiazdek wymusza wybór. Nie da się go „obejść dobrymi chęciami”." />
          <Tile k="Ile to trwa" v="Start to jedno kliknięcie. Pierwsze zadanie dodajesz od razu, bez rejestracji." />
          <Tile k="Ile to kosztuje wysiłku" v="Jedno pole do pisania. Resztę - daty, godziny, przenoszenie - robi aplikacja." />
        </div>
      </section>

      <section className="lp-sec">
        <p className="lp-eyebrow">Co dostajesz</p>
        <h2>Wszystko, czego trzeba, żeby tydzień się domknął</h2>
        <ul className="lp-stack">
          <Item title="Cały tydzień na jednym ekranie">Od poniedziałku do niedzieli plus półka „później” na rzeczy bez terminu.</Item>
          <Item title="North Star i główny cel">Do 3 kluczowych zadań tygodnia i jeden cel, który widzisz nad każdym dniem.</Item>
          <Item title="Dodawanie jednym zdaniem">Godzina i czas trwania prosto z tego, co wpisujesz.</Item>
          <Item title="Tryb skupienia">Minutnik, jedno zadanie i muzyka do koncentracji.</Item>
          <Item title="Kalendarz Google i Meet">Po zalogowaniu spotkania pojawiają się w planie obok zadań.</Item>
          <Item title="Synchronizacja i telefon">Zalogowany masz ten sam plan na każdym urządzeniu. Na telefonie instalujesz Planline jak aplikację.</Item>
          <Item title="Dni wolne i święta">Zaznaczasz wolne - zadania możesz jednym ruchem przenieść na najbliższy dzień pracy.</Item>
        </ul>
      </section>

      <section className="lp-band lp-spaces" id="przestrzenie">
        <span className="lp-spaces-mark">
          <Spaces />
        </span>
        <h2>Robisz coś z ludźmi? Są przestrzenie.</h2>
        <p>
          Wrzucasz zadania do wspólnej przestrzeni, wysyłasz link. Każdy bierze zadanie jednym kliknięciem albo dostaje je od Ciebie - i wszyscy widzą, kto co robi. Obok jest czat. Twój własny plan zostaje
          prywatny.
        </p>
        <p className="lp-free">Dla zaproszonych osób przestrzenie są i zawsze będą bezpłatne.</p>
        {film ? (
          <HowVideo className="lp-video" />
        ) : (
          <button className="lp-btn lp-btn--ghost" onClick={() => setFilm(true)}>
            <Play width={16} height={16} /> Zobacz, jak to działa (46 s)
          </button>
        )}
      </section>

      <section className="lp-sec lp-plans" id="gotowe-plany">
        <p className="lp-eyebrow">Gotowe plany</p>
        <h2>Nie wiesz, od czego zacząć? Weź gotowy plan.</h2>
        <p className="lp-plans-lead">
          Tydzień po tygodniu, z zadaniem priorytetowym na każdy tydzień. Po zakupie plan od razu ląduje w Twoim Planline - odhaczasz i idziesz dalej. Każdy plan kosztuje{' '}
          {(PLAN_PRICE / 100).toLocaleString('pl-PL')} zł, jednorazowo.
        </p>
        <div className="lp-plan-grid">
          {OFFERS.map(({ plan, path, head, em }) => (
            <a key={plan.id} className="lp-plan" href={path}>
              <small>{plan.weeks.length} tyg. · {planTaskCount(plan)} zadań</small>
              <h3>
                {head} <em>{em}</em>
              </h3>
              <p>
                Od „{plan.start.toLowerCase()}” do celu: {plan.goal.toLowerCase()}.
              </p>
              <span className="lp-plan-go">
                <b>{(PLAN_PRICE / 100).toLocaleString('pl-PL')} zł</b> Zobacz plan <ArrowUp width={16} height={16} className="lp-arrow" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="lp-sec">
        <p className="lp-eyebrow">Zanim powiesz „nie”</p>
        <h2>Najczęstsze wymówki - i uczciwe odpowiedzi</h2>
        <div className="lp-faq">
          <Faq q="„Mam już aplikację do zadań.”">
            Dobrze. Ona przechowuje zadania. Planline każe wybrać, które z nich mają znaczenie w tym tygodniu. To inna robota.
          </Faq>
          <Faq q="„Nie mam czasu na wdrażanie nowego narzędzia.”">Nie ma czego wdrażać. Jedno pole, jeden tydzień, trzy gwiazdki. Jeśli umiesz napisać SMS-a, umiesz używać Planline.</Faq>
          <Faq q="„Muszę zakładać konto?”">Nie. Klikasz „Zacznij teraz” i planujesz. Konto Google przydaje się dopiero, gdy chcesz mieć plan na kilku urządzeniach albo spotkania z kalendarza.</Faq>
          <Faq q="„Co z moimi danymi?”">
            Bez logowania zadania nie opuszczają Twojej przeglądarki. Szczegóły są w <a href="/privacy">polityce prywatności</a>.
          </Faq>
        </div>
      </section>

      <section className="lp-final">
        <h2>Najgorszy scenariusz: tracisz dwie minuty.</h2>
        <p>Najlepszy: w poniedziałek rano wiesz, co ma być zrobione do piątku - i w piątek to jest zrobione.</p>
        <Cta dark />
      </section>

      <footer className="lp-foot">
        <span>© Planline</span>
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Service</a>
      </footer>
    </div>
  )
}

/** Menu w prawym górnym rogu: skoki do sekcji strony. */
function Menu() {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const go = (id: string) => {
    setOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <div className="lp-menu" ref={wrap}>
      <button className="lp-burger" onClick={() => setOpen(!open)} aria-label="Menu" aria-haspopup="menu" aria-expanded={open}>
        <i />
        <i />
        <i />
      </button>
      {open && (
        <div className="lp-menu-list" role="menu">
          <button role="menuitem" onClick={() => go('gotowe-plany')}>
            Gotowe plany
          </button>
          <button role="menuitem" onClick={() => go('jak-to-dziala')}>
            Jak to działa
          </button>
          <button role="menuitem" onClick={() => go('przestrzenie')}>
            Przestrzenie
          </button>
        </div>
      )}
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li>
      <span className="lp-step-n">{n}</span>
      <div>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </li>
  )
}

function Tile({ k, v }: { k: string; v: string }) {
  return (
    <div className="lp-tile">
      <small>{k}</small>
      <p>{v}</p>
    </div>
  )
}

function Item({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li>
      <span className="lp-check">
        <Check width={14} height={14} />
      </span>
      <div>
        <strong>{title}</strong>
        <span>{children}</span>
      </div>
    </li>
  )
}

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details>
      <summary>{q}</summary>
      <p>{children}</p>
    </details>
  )
}

/** Poglądowy ekran aplikacji - przykład, nie zrzut z czyjegoś konta. */
function Phone() {
  const days = [
    ['pon', 7],
    ['wt', 8],
    ['śr', 9],
    ['czw', 10],
    ['pt', 11],
  ] as const
  return (
    <div className="lp-phone" aria-hidden="true">
      <div className="lp-phone-days">
        {days.map(([d, n]) => (
          <span key={d} className={d === 'wt' ? 'is-on' : ''}>
            <small>{d}</small>
            {n}
          </span>
        ))}
      </div>
      <div className="lp-phone-goal">
        <Star filled width={14} height={14} /> Podpisać 2 nowych klientów
      </div>
      <div className="lp-phone-h">Wtorek</div>
      <Row star title="Wysłać ofertę do Budaro" meta="9:00 · 60 min" />
      <Row done title="Stand-up" meta="10:15 · 15 min" />
      <Row title="Call z księgową" meta="13:00 · 30 min" />
      <Row title="Odpisać na maile" meta="45 min" />
      <div className="lp-phone-add">
        13:00 60m Call<i />
      </div>
    </div>
  )
}

function Row({ title, meta, star, done }: { title: string; meta: string; star?: boolean; done?: boolean }) {
  return (
    <div className={`lp-row ${done ? 'is-done' : ''} ${star ? 'is-star' : ''}`}>
      <span className="lp-row-c">{done && <Check width={11} height={11} />}</span>
      <div>
        <b>{title}</b>
        <small>{meta}</small>
      </div>
      {star && <Star filled width={16} height={16} className="lp-row-s" />}
    </div>
  )
}
