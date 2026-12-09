import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Star } from '../icons'
import { GoalForm } from '../StarsSheet'
import { useStore } from '../store'
import { mountScene, type Frame } from './scene3d'
import { at, DURATION, PARAMS, SCENES, TYPES } from './script'
import './vsl.css'

const AUDIO = '/vsl-media/north-star.mp3'
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const BAR_COLORS = ['#5fae84', '#7397d6', '#c9a968', '#c97b5a']

const EXAMPLES: [string, string][] = [
  ['Uruchomić sprzedaż nowego produktu', '10 płacących klientów'],
  ['Dojść do 100 tys. zł przychodu miesięcznie', '3 miesiące z rzędu'],
  ['Zbudować lejek, który sam sprzedaje', '30 leadów tygodniowo z reklam'],
  ['Wydać książkę', 'gotowy rękopis u wydawcy'],
]

/** Karta jednego rodzaju produktywności: cztery parametry jako paski. */
function TypeCard({ type, on = true }: { type: (typeof TYPES)[number]; on?: boolean }) {
  return (
    <div className={`vsl-type vsl-type--${type.key}`}>
      <strong>{type.name}</strong>
      <small>{type.what}</small>
      {PARAMS.map((p, i) => (
        <div className="vsl-bar" key={p}>
          <span>{p}</span>
          <i>
            <b style={{ width: on ? `${type.bars[i] * 100}%` : 0, background: BAR_COLORS[i] }} />
          </i>
        </div>
      ))}
    </div>
  )
}

/** Mapa: im większa natychmiastowa satysfakcja, tym zwykle mniejsza wartość dla celu. */
function ValueMap() {
  return (
    <svg className="vsl-map" viewBox="0 0 320 220" role="img" aria-label="Wartość strategiczna maleje, gdy rośnie natychmiastowa satysfakcja">
      <line x1="40" y1="20" x2="40" y2="180" />
      <line x1="40" y1="180" x2="300" y2="180" />
      <path d="M56 48 C 130 54, 200 110, 284 164" />
      <text x="40" y="12" className="axis">
        Wartość dla celu ↑
      </text>
      <text x="300" y="204" textAnchor="end" className="axis">
        Natychmiastowa satysfakcja →
      </text>
      <circle cx="74" cy="50" r="9" fill="#5fae84" />
      <text x="90" y="30" fill="#5fae84">
        Strategiczne
      </text>
      <text x="90" y="43" className="sub">
        lejek, kampanie, sprzedaż
      </text>
      <circle cx="184" cy="101" r="9" fill="#c9a968" />
      <text x="200" y="94" fill="#c9a968">
        Użyteczne
      </text>
      <circle cx="262" cy="151" r="9" fill="#c97b5a" />
      <text x="246" y="168" textAnchor="end" fill="#c97b5a">
        Stymulujące
      </text>
    </svg>
  )
}

/** To, co widać nad napisami w danej scenie. `t` to czas od początku sceny. */
function Overlay({ id, t }: { id: Frame['id']; t: number }) {
  const show = (from: number) => (t >= from ? 'is-on' : '')
  switch (id) {
    case 'hook':
      return (
        <div className="vsl-stage vsl-stage--center">
          <p className="vsl-kicker">Metoda North Star</p>
          <h2 className="vsl-big">
            {t < 7.5 ? (
              'Jak planować, żeby osiągać'
            ) : (
              <>
                <s className={t >= 9.4 ? 'is-struck' : ''}>Problem dyscypliny</s>
                <span className={show(9.4)}>Problem metody</span>
              </>
            )}
          </h2>
        </div>
      )
    case 'problem':
      return (
        <div className="vsl-stage vsl-stage--center">
          <div className="vsl-counters">
            <div className={show(6.6)}>
              <b>40</b>
              <span>zadań na liście</span>
            </div>
            <div className={show(9)}>
              <b>15</b>
              <span>odhaczonych</span>
            </div>
            <div className={`is-goal ${show(12.3)}`}>
              <b>0</b>
              <span>kroków w stronę celu</span>
            </div>
          </div>
        </div>
      )
    case 'me':
      return (
        <div className="vsl-stage vsl-stage--center">
          <div className="vsl-chips">
            <span className={show(2.3)}>Pravna</span>
            <span className={show(3.7)}>Risify</span>
            <span className={show(6)}>Budaro</span>
          </div>
          <div className="vsl-versus">
            <p className={show(7.4)}>
              <small>powinienem</small>Lejek sprzedaży i kampanie
            </p>
            <p className={`is-trap ${show(12.6)}`}>
              <small>robiłem</small>Animacje i nowe narzędzia
            </p>
          </div>
        </div>
      )
    case 'types': {
      if (t >= 29.4)
        return (
          <div className="vsl-stage vsl-stage--center">
            <ValueMap />
          </div>
        )
      const current = [...TYPES].reverse().find((x) => t >= x.at)
      return <div className="vsl-stage vsl-stage--center">{current ? <TypeCard key={current.key} type={current} /> : <h2 className="vsl-big">Trzy rodzaje produktywności</h2>}</div>
    }
    case 'research':
      return (
        <div className="vsl-stage vsl-stage--center">
          <div className="vsl-stats">
            <div className={show(2.2)}>
              <b>47 s</b>
              <span>średnio utrzymujemy uwagę na jednym ekranie</span>
              <small>G. Mark, UC Irvine</small>
            </div>
            <div className={show(11.4)}>
              <b>~25 min</b>
              <span>trwa powrót do przerwanego zadania</span>
              <small>G. Mark, UC Irvine</small>
            </div>
            <div className={show(16.2)}>
              <b>Osad uwagi</b>
              <span>po zmianie zadania część uwagi zostaje przy poprzednim</span>
              <small>S. Leroy, 2009</small>
            </div>
            <div className={show(22.6)}>
              <b>Konkretny cel</b>
              <span>daje lepsze wyniki niż „postaram się”</span>
              <small>Locke i Latham, 2002</small>
            </div>
          </div>
        </div>
      )
    case 'companies':
      return (
        <div className="vsl-stage vsl-stage--center">
          {t < 21.3 ? (
            <div className="vsl-rows">
              <p className={show(1.9)}>
                <b>Airbnb</b>
                <span>zarezerwowane noce</span>
              </p>
              <p className={show(4.9)}>
                <b>Spotify</b>
                <span>czas słuchania</span>
              </p>
              <p className={show(10.8)}>
                <b>Instagram</b>
                <span>13 osób → 1 mld $</span>
              </p>
              <p className={show(15.6)}>
                <b>WhatsApp</b>
                <span>55 osób → 19 mld $</span>
              </p>
            </div>
          ) : (
            <h2 className="vsl-big">
              <s className="is-struck">Wielki system</s>
              <span className={show(24.4)}>Właściwa metoda</span>
            </h2>
          )}
        </div>
      )
    case 'method':
      return (
        <div className="vsl-stage">
          <ol className="vsl-steps">
            <li className={show(3)}>
              <b>1</b>
              <span>
                <strong>Jeden główny cel</strong>Co, po czym poznasz i do kiedy
              </span>
            </li>
            <li className={show(10.5)}>
              <b>2</b>
              <span>
                <strong>Najwyżej 3 gwiazdki na tydzień</strong>Kluczowe zadania, które prowadzą do celu
              </span>
            </li>
            <li className={show(18)}>
              <b>3</b>
              <span>
                <strong>Dzień zaczynasz od gwiazdki</strong>Reszta może poczekać
              </span>
            </li>
          </ol>
        </div>
      )
    case 'system':
      return (
        <div className="vsl-stage">
          <div className="vsl-chips vsl-chips--features">
            <span className={show(3.3)}>Cel zawsze na górze</span>
            <span className={show(5.8)}>Droga tydzień po tygodniu</span>
            <span className={show(10)}>Tryb skupienia</span>
            <span className={show(13.3)}>Samo przenosi zaległe</span>
          </div>
        </div>
      )
    case 'cta':
      return (
        <div className="vsl-stage vsl-stage--center">
          <div className="vsl-questions">
            <p className={show(2.4)}>
              <b>1</b>Co chcesz osiągnąć?
            </p>
            <p className={show(4)}>
              <b>2</b>Po czym poznasz, że się udało?
            </p>
            <p className={show(6.2)}>
              <b>3</b>Do kiedy?
            </p>
          </div>
        </div>
      )
  }
}

export default function Vsl() {
  const audio = useRef<HTMLAudioElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const frame = useRef<Frame>({ id: 'hook', local: 0 })
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [ended, setEnded] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [noGl, setNoGl] = useState(false)
  const goal = useStore().settings.mainGoal

  useEffect(() => {
    const title = document.title
    document.title = 'Jak planować, żeby osiągać — metoda North Star | Planline'
    document.documentElement.classList.add('vsl-page')
    return () => {
      document.title = title
      document.documentElement.classList.remove('vsl-page')
    }
  }, [])

  useEffect(() => {
    if (!canvas.current) return
    try {
      return mountScene(canvas.current, () => frame.current)
    } catch {
      setNoGl(true) // bez WebGL zostaje samo tło, napisy i plansze
    }
  }, [])

  // czas filmu: scena 3D czyta go co klatkę, React odświeża plansze kilka razy na sekundę
  useEffect(() => {
    let raf = 0
    let shown = -1
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const a = audio.current
      if (!a) return
      const now = at(a.currentTime)
      frame.current = { id: now.scene.id, local: now.local }
      if (Math.abs(a.currentTime - shown) > 0.12) {
        shown = a.currentTime
        setTime(a.currentTime)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) {
      setStarted(true)
      setEnded(false)
      void a.play().catch(() => {})
    } else a.pause()
  }
  const toForm = () => document.getElementById('start')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const now = at(time)

  return (
    <div className="vsl">
      <header className="vsl-top">
        <a href="/" className="vsl-brand" aria-label="Planline">
          <img src="/logo.svg" alt="" width={28} height={28} />
          Planline
        </a>
        <button className="vsl-link" onClick={toForm}>
          Ustaw swój cel
        </button>
      </header>

      <section className="vsl-hero">
        <p className="vsl-eyebrow">
          <Star filled width={14} height={14} /> Metoda North Star
        </p>
        <h1>Jak planować, żeby naprawdę osiągać cele</h1>
        <p className="vsl-lead">Do dużych rzeczy nie potrzeba wielkich systemów. Potrzeba jednego celu i kilku zadań tygodniowo, które do niego prowadzą. Zobacz, jak to działa — 3,5 minuty.</p>
      </section>

      <section className={`vsl-player ${started ? 'is-started' : ''} ${noGl ? 'is-flat' : ''}`} aria-label="Film: metoda North Star">
        <canvas ref={canvas} className="vsl-canvas" aria-hidden="true" onClick={toggle} />
        {started && (
          <div className="vsl-over" onClick={toggle}>
            <Overlay id={now.scene.id} t={now.local} />
            <p className="vsl-caption" key={now.line}>
              {now.line}
            </p>
          </div>
        )}
        {!started && (
          <button className="vsl-poster" onClick={toggle}>
            <span className="vsl-playbig">
              <Play width={30} height={30} />
            </span>
            <strong>Obejrzyj film</strong>
            <small>3,5 minuty · z lektorem i napisami</small>
          </button>
        )}
        {ended && (
          <div className="vsl-end">
            <strong>Twoja kolej.</strong>
            <button className="vsl-cta" onClick={toForm}>
              Odpowiedz na trzy pytania
            </button>
            <button className="vsl-link" onClick={toggle}>
              Obejrzyj jeszcze raz
            </button>
          </div>
        )}
        <div className="vsl-controls">
          <button onClick={toggle} aria-label={playing ? 'Wstrzymaj' : 'Odtwórz'}>
            {playing ? <Pause width={18} height={18} /> : <Play width={18} height={18} />}
          </button>
          <input
            type="range"
            min={0}
            max={DURATION}
            step={0.1}
            value={Math.min(time, DURATION)}
            aria-label="Pozycja w filmie"
            style={{ '--done': `${(Math.min(time, DURATION) / DURATION) * 100}%` } as React.CSSProperties}
            onChange={(e) => {
              if (!audio.current) return
              audio.current.currentTime = Number(e.target.value)
              setTime(Number(e.target.value))
              setStarted(true)
              setEnded(false)
            }}
          />
          <span>
            {clock(time)} / {clock(DURATION)}
          </span>
        </div>
        <div className="vsl-marks" aria-hidden="true">
          {SCENES.slice(1).map((s) => (
            <i key={s.id} style={{ left: `${(s.at / DURATION) * 100}%` }} />
          ))}
        </div>
        <audio ref={audio} src={AUDIO} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setEnded(true)} />
      </section>

      <section className="vsl-start" id="start">
        <div className="vsl-startcard">
          <p className="vsl-eyebrow vsl-eyebrow--dark">
            <Star filled width={14} height={14} /> Uruchom swój system
          </p>
          <h2>Trzy pytania. Minuta. I masz kierunek.</h2>
          <p>Odpowiedz konkretnie — z tych odpowiedzi Planline składa Twój główny cel i ustawia go na górze planu. Potem co tydzień wybierasz zadania, które do niego prowadzą.</p>
          <GoalForm
            initial={goal?.text ? { text: goal.text, by: goal.by } : null}
            examples={EXAMPLES}
            submitLabel="Uruchom system"
            onDone={() => {
              setLaunching(true)
              audio.current?.pause()
              setTimeout(() => location.assign('/'), 1500)
            }}
          />
          <small className="vsl-fine">Bez karty i bez zakładania konta — cel zapisuje się w tej przeglądarce. Logowanie przez Google jest opcjonalne i służy do synchronizacji między urządzeniami.</small>
        </div>
      </section>

      <section className="vsl-read">
        <h2>Trzy rodzaje produktywności</h2>
        <p>Nie każde odhaczone zadanie przybliża do celu. Warto rozdzielić cztery rzeczy: ile zadanie daje celowi, ile daje przyjemności od razu, jak trudno je zacząć i jak trudno się od niego oderwać.</p>
        <div className="vsl-types">
          {TYPES.map((x) => (
            <TypeCard key={x.key} type={x} />
          ))}
        </div>
        <p className="vsl-note">Wartości poglądowe — pokazują wzorzec, a nie pomiar. Kategorie mogą się nakładać: zadanie bywa jednocześnie strategiczne i satysfakcjonujące.</p>
        <p>
          <strong>Paradoks:</strong> zadania strategiczne najtrudniej <em>zacząć</em>, a stymulujące najtrudniej <em>skończyć</em>. Dlatego sama lista zadań nie wystarcza — potrzebny jest sposób, który codziennie wyciąga na wierzch to, co strategiczne.
        </p>
        <ValueMap />

        <h2>Co mówią badania</h2>
        <ul className="vsl-sources">
          <li>
            <strong>47 sekund</strong> — tyle średnio utrzymujemy uwagę na jednym ekranie, a powrót do przerwanego zadania zajmuje około 25 minut (prof. Gloria Mark, UC Irvine).{' '}
            <a href="https://www.universityofcalifornia.edu/news/how-sharpen-your-attention-and-meet-your-goals-2024" target="_blank" rel="noreferrer">
              Źródło
            </a>
          </li>
          <li>
            <strong>Osad uwagi</strong> — po przejściu do innego zadania część uwagi zostaje przy poprzednim, więc nowe robimy gorzej (Sophie Leroy, 2009).{' '}
            <a href="https://www.uwb.edu/business/faculty/sophie-leroy/attention-residue" target="_blank" rel="noreferrer">
              Źródło
            </a>
          </li>
          <li>
            <strong>Konkretny, trudny cel</strong> daje lepsze wyniki niż ogólne „postaram się” — wniosek z 35 lat badań nad wyznaczaniem celów (Locke i Latham, 2002).{' '}
            <a href="https://doi.org/10.1037/0003-066X.57.9.705" target="_blank" rel="noreferrer">
              Źródło
            </a>
          </li>
          <li>
            <strong>Plan „kiedy i co”</strong> wyraźnie zwiększa szansę, że cel zostanie zrealizowany — metaanaliza 94 testów (Gollwitzer i Sheeran, 2006).{' '}
            <a href="https://doi.org/10.1016/S0065-2601(06)38002-1" target="_blank" rel="noreferrer">
              Źródło
            </a>
          </li>
        </ul>

        <h2>Metoda w trzech krokach</h2>
        <ol className="vsl-steps vsl-steps--read">
          <li className="is-on">
            <b>1</b>
            <span>
              <strong>Jeden główny cel</strong>Co chcesz osiągnąć, po czym poznasz, że się udało, i do kiedy.
            </span>
          </li>
          <li className="is-on">
            <b>2</b>
            <span>
              <strong>Najwyżej trzy gwiazdki na tydzień</strong>Kluczowe zadania, które prowadzą do celu. Jeśli zrobisz tylko je, tydzień był dobry.
            </span>
          </li>
          <li className="is-on">
            <b>3</b>
            <span>
              <strong>Dzień zaczynasz od gwiazdki</strong>Planline trzyma cel na górze, pokazuje drogę tydzień po tygodniu i sam przenosi to, czego nie zdążysz.
            </span>
          </li>
        </ol>
        <button className="vsl-cta" onClick={toForm}>
          Ustaw swój North Star
        </button>
      </section>

      <footer className="vsl-foot">Planline · planuj tak, żeby osiągać</footer>

      {launching && (
        <div className="vsl-launch" role="status">
          <Star filled width={64} height={64} />
          <strong>System uruchomiony</strong>
          <span>Lecimy do Twojego planu…</span>
        </div>
      )}
    </div>
  )
}
