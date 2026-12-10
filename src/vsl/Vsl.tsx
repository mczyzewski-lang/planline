import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Star } from '../icons'
import { GoalForm } from '../StarsSheet'
import { useStore } from '../store'
import { mountScene, type Frame } from './scene3d'
import { at, CTA_FROM, DURATION, PARAMS, SCENES, TYPES } from './script'
import './vsl.css'

const AUDIO = '/vsl-media/north-star-v2.mp3'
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
          {t < 4.5 ? (
            <div className="vsl-counters">
              <div className={show(0.3)}>
                <b>40</b>
                <span>zadań na liście</span>
              </div>
              <div className={`is-goal ${show(2.2)}`}>
                <b>0</b>
                <span>kroków w stronę celu</span>
              </div>
            </div>
          ) : (
            <h2 className="vsl-big">
              <s className={t >= 6.4 ? 'is-struck' : ''}>Brak dyscypliny</s>
              <span className={show(6.4)}>Złe zadania</span>
            </h2>
          )}
        </div>
      )
    case 'me':
      return (
        <div className="vsl-stage vsl-stage--center">
          <div className="vsl-chips">
            <span className={show(0.5)}>Pravna</span>
            <span className={show(2.2)}>Risify</span>
            <span className={show(3.3)}>Budaro</span>
          </div>
          <div className="vsl-versus">
            <p className={show(6.2)}>
              <small>powinienem</small>Układać sprzedaż
            </p>
            <p className={`is-trap ${show(8)}`}>
              <small>robiłem</small>Dopieszczałem animacje
            </p>
          </div>
        </div>
      )
    case 'trap':
      if (t < 8.6)
        return (
          <div className="vsl-stage vsl-stage--center">
            <div className="vsl-versus">
              <p className={show(1.8)}>
                <small>najbliżej celu</small>Najtrudniej zacząć
              </p>
              <p className={`is-trap ${show(5.7)}`}>
                <small>najdalej od celu</small>Najtrudniej skończyć
              </p>
            </div>
          </div>
        )
      if (t < 12.6)
        return (
          <div className="vsl-stage vsl-stage--center">
            <div className="vsl-counters">
              <div className="is-on">
                <b>15</b>
                <span>odhaczonych dziennie</span>
              </div>
              <div className={`is-goal ${show(11.2)}`}>
                <b>0</b>
                <span>kroków w stronę celu</span>
              </div>
            </div>
          </div>
        )
      return (
        <div className="vsl-stage vsl-stage--center">
          <div className="vsl-stats vsl-stats--one">
            <div className="is-on">
              <b>47 s</b>
              <span>średnio utrzymujemy uwagę na jednym ekranie</span>
              <small>G. Mark, UC Irvine</small>
            </div>
          </div>
        </div>
      )
    case 'method':
      return (
        <div className="vsl-stage">
          <ol className="vsl-steps">
            <li className={show(2)}>
              <b>1</b>
              <span>
                <strong>Jeden cel</strong>Co, po czym poznasz i do kiedy
              </span>
            </li>
            <li className={show(3)}>
              <b>2</b>
              <span>
                <strong>Najwyżej 3 gwiazdki w tygodniu</strong>Zadania, które do niego prowadzą
              </span>
            </li>
            <li className={show(8.4)}>
              <b>3</b>
              <span>
                <strong>Dzień zaczynasz od gwiazdki</strong>Reszta może poczekać
              </span>
            </li>
          </ol>
        </div>
      )
    case 'cta':
      return (
        <div className="vsl-stage vsl-stage--center">
          <div className="vsl-questions">
            <p className={show(2.2)}>
              <b>1</b>Co chcesz osiągnąć?
            </p>
            <p className={show(3.8)}>
              <b>2</b>Po czym poznasz, że się udało?
            </p>
            <p className={show(6)}>
              <b>3</b>Do kiedy?
            </p>
          </div>
          <div className="vsl-chips">
            <span className={show(7.3)}>Minuta</span>
            <span className={show(8.6)}>Bez konta</span>
            <span className={show(9.6)}>Bez karty</span>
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
        <h1>Jeden cel. Trzy zadania w tygodniu. Reszta może poczekać.</h1>
        <p className="vsl-lead">Masz długą listę, a cel stoi w miejscu? Zobacz w 76 sekund, jak planuję, żeby robić to, co naprawdę do niego prowadzi — i ustaw swój cel w minutę.</p>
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
            <small>1 min 16 s · z lektorem i napisami</small>
          </button>
        )}
        {started && !ended && time >= CTA_FROM && (
          <button className="vsl-jump" onClick={toForm}>
            Ustaw swój cel <span aria-hidden="true">↓</span>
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
          <ul className="vsl-ticks">
            <li>Minuta</li>
            <li>Bez konta</li>
            <li>Bez karty</li>
          </ul>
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
          <small className="vsl-fine">Cel zapisuje się w tej przeglądarce. Logowanie przez Google jest opcjonalne i służy do synchronizacji między urządzeniami.</small>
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

        <h2>Duże rzeczy, małe zespoły</h2>
        <p>
          Najlepsze firmy porównują każdą decyzję do jednej liczby: Airbnb patrzy na zarezerwowane noce, Spotify na czas słuchania. Instagram miał 13 osób, kiedy został kupiony za miliard dolarów, a WhatsApp 55 pracowników przy 19 miliardach. Do dużych rzeczy nie
          potrzeba wielkich systemów — potrzeba właściwej metody.
        </p>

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
