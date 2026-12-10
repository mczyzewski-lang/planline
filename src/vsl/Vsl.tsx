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

/** Napis lektora: słowa zapalają się po kolei, bieżące jest wyróżnione. */
function Caption({ line, local, from, to }: { line: string; local: number; from: number; to: number }) {
  const words = line.split(' ')
  const total = words.reduce((n, w) => n + w.length + 1, 0)
  const done = ((local - from) / Math.max(0.4, to - from - 0.35)) * total
  let seen = 0
  return (
    <p className="vsl-caption">
      <span>
        {words.map((w, i) => {
          const start = seen
          seen += w.length + 1
          return (
            <span key={i} className={done >= seen ? 'is-said' : done >= start ? 'is-now' : ''}>
              {w}{' '}
            </span>
          )
        })}
      </span>
    </p>
  )
}

/** Zadania z planszy: „obok celu” (przyjemne albo porządkowe) i te, które naprawdę do niego prowadzą. */
const ROWS = [
  { title: 'Dopieścić animacje na stronie', kind: 'fun' },
  { title: 'Przetestować nowe narzędzie AI', kind: 'fun' },
  { title: 'Ułożyć lejek sprzedaży', kind: 'star' },
  { title: 'Uporządkować foldery', kind: 'side' },
  { title: 'Odpisać na wszystkie maile', kind: 'side' },
  { title: 'Uruchomić kampanię', kind: 'star' },
  { title: 'Zadzwonić do 10 klientów', kind: 'star', late: true },
] as const
const STAR_DONE = [51.9, 54, 54.5]

/**
 * Plansza pierwszych czterech scen: jedna lista zadań, na której widać całą historię.
 * Zadania się odhaczają, a cel stoi; potem lista znika i zostaje cel z trzema gwiazdkami.
 * Wszystko wynika z czasu filmu `T`, więc przewijanie pokazuje właściwy stan.
 */
function Demo({ T }: { T: number }) {
  const method = T >= 43.35
  let junk = 0
  let star = 0
  const rows = ROWS.map((row, i) => {
    if (row.kind === 'star') {
      const s = star++
      const late = 'late' in row
      return {
        ...row,
        shown: late ? T >= 47.3 : T >= 0.2 + i * 0.18,
        starred: T >= 46.4 + s * 0.4,
        pop: T >= 50.07 + s * 0.18 && T < 50.9 + s * 0.18,
        done: T >= STAR_DONE[s],
        tag: method ? null : T >= 24.84 ? 'najtrudniej zacząć' : T >= 15.55 ? 'odkładam' : T >= 6.48 ? 'prowadzi do celu' : null,
        tone: T >= 15.55 && T < 24.84 ? 'warn' : 'good',
      }
    }
    const k = junk++
    return {
      ...row,
      shown: T >= 0.2 + i * 0.18 && T < 40.6 + k * 0.22,
      starred: false,
      pop: false,
      done: T >= 2.3 + k * 0.5,
      tag: T >= 28.76 && row.kind === 'fun' ? 'najtrudniej skończyć' : T >= 19.23 && T < 23 && i === 0 ? 'bo przyjemne' : T >= 6.48 ? 'obok celu' : null,
      tone: 'bad',
    }
  })
  const starsDone = STAR_DONE.filter((x) => T >= x).length
  const ticked = T < 31.64 ? rows.filter((r) => r.kind !== 'star' && r.done).length : Math.min(15, 4 + Math.round(((T - 31.64) / 1.4) * 11))
  const who = T >= 11.15 && T < 15.4
  const ring = T >= 35.64 && T < 40.5
  const rest = T >= 56.55 ? 'Reszta (37 zadań) może poczekać' : T >= 0.2 + ROWS.length * 0.18 && T < 40.6 ? '+ 34 kolejne zadania' : ''
  return (
    <div className="vsl-stage vsl-stage--center vsl-stage--demo">
      <div className={`vsl-demo ${who || ring ? 'is-dim' : ''}`}>
        <div className={`vsl-demo-goal ${T >= 45.35 ? 'is-hero' : ''} ${T >= 2.2 && !method ? 'is-stuck' : ''}`}>
          <small>
            {method ? 'Mój główny cel' : 'Cel'}
            <i>{method ? (T >= 55.27 ? 'Tydzień 1 · dobry ✓' : 'Tydzień 1') : `Odhaczone: ${ticked}`}</i>
          </small>
          <strong>
            <Star filled width={15} height={15} /> 10 płacących klientów <em>{method ? 'do 31 marca' : ''}</em>
          </strong>
          <div className="vsl-demo-bar">
            <b style={{ width: `${starsDone * 12}%` }} />
            <span>{starsDone ? `${starsDone * 12}%` : T >= 2.2 && !method ? '0% — stoi w miejscu' : '0%'}</span>
          </div>
        </div>
        <ul>
          {rows.map((r) => (
            <li key={r.title} className={`${r.shown ? 'is-shown' : ''} ${r.done ? 'is-done' : ''} ${r.starred ? 'is-star' : ''} ${r.pop ? 'is-pop' : ''}`}>
              <b>{r.starred ? <Star filled width={13} height={13} /> : r.done ? '✓' : ''}</b>
              <span>{r.title}</span>
              {r.tag && (
                <em key={r.tag} className={`is-${r.tone}`}>
                  {r.tag}
                </em>
              )}
            </li>
          ))}
        </ul>
        <p className={`vsl-demo-rest ${rest ? 'is-shown' : ''}`}>{rest || ' '}</p>
      </div>
      {who && (
        <div className="vsl-demo-over">
          <div className="vsl-chips">
            <span className={T >= 11.6 ? 'is-on' : ''}>Pravna</span>
            <span className={T >= 13.3 ? 'is-on' : ''}>Risify</span>
            <span className={T >= 14.4 ? 'is-on' : ''}>Budaro</span>
          </div>
        </div>
      )}
      {ring && (
        <div className="vsl-demo-over">
          <div className="vsl-stats vsl-stats--one">
            <div className="is-on">
              <svg className="vsl-ring" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="44" />
                <circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - Math.min(100, Math.max(0, ((T - 35.7) / 3.6) * 100))} />
              </svg>
              <b>{Math.round(47 * Math.min(1, Math.max(0, (T - 35.7) / 3.6)))} s</b>
              <span>średnio utrzymujemy uwagę na jednym ekranie</span>
              <small>G. Mark, UC Irvine</small>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Plansze ostatniej sceny: trzy pytania, atuty, droga i przycisk. `t` to czas od początku sceny. */
function Outro({ t, onGo }: { t: number; onGo: () => void }) {
  const show = (from: number) => (t >= from ? 'is-on' : '')
  const typed = (text: string, from: number) => text.slice(0, Math.max(0, Math.floor((t - from) * 28)))
  if (t < 7.2)
    return (
      <div className="vsl-stage vsl-stage--center">
        <div className="vsl-questions">
          <p className={show(2.2)}>
            <b>1</b>
            <span>
              Co chcesz osiągnąć?<em>{typed('Uruchomić sprzedaż produktu', 2.7)}</em>
            </span>
          </p>
          <p className={show(3.8)}>
            <b>2</b>
            <span>
              Po czym poznasz, że się udało?<em>{typed('10 płacących klientów', 4.5)}</em>
            </span>
          </p>
          <p className={show(6)}>
            <b>3</b>
            <span>
              Do kiedy?<em>{typed('do 31 marca', 6.4)}</em>
            </span>
          </p>
        </div>
      </div>
    )
  if (t < 10.4)
    return (
      <div className="vsl-stage vsl-stage--center">
        <div className="vsl-yes">
          <p className={show(7.3)}>Minuta</p>
          <p className={show(8.6)}>Bez konta</p>
          <p className={show(9.6)}>Bez karty</p>
        </div>
      </div>
    )
  if (t < 14.6)
    return (
      <div className="vsl-stage">
        <p className="vsl-kicker">Twoja droga do celu</p>
        <div className="vsl-weeks">
          {[1, 2, 3, 4, 5, 6].map((w) => (
            <span key={w} className={show(10.5 + w * 0.45)}>
              <Star filled width={13} height={13} />
              {w < 6 ? `Tydz. ${w}` : 'Cel'}
            </span>
          ))}
        </div>
      </div>
    )
  return (
    <div className="vsl-stage vsl-stage--center">
      <button
        className="vsl-cta vsl-cta--film"
        onClick={(e) => {
          e.stopPropagation()
          onGo()
        }}
      >
        Ustaw swój cel ↓
      </button>
    </div>
  )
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
            {now.scene.id === 'cta' ? <Outro t={now.local} onGo={toForm} /> : <Demo T={time} />}
            <Caption key={now.line} line={now.line} local={now.local} from={now.from} to={now.to} />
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
        {started && !ended && time >= CTA_FROM && time < DURATION - 3 && (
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
        <div className="vsl-story" aria-hidden="true">
          {SCENES.map((x, i) => {
            const end = SCENES[i + 1]?.at ?? DURATION
            return (
              <i key={x.id}>
                <b style={{ width: `${Math.min(1, Math.max(0, (time - x.at) / (end - x.at))) * 100}%` }} />
              </i>
            )
          })}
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
        <p>
          Nie każde odhaczone zadanie przybliża do celu. Warto rozdzielić cztery rzeczy: ile zadanie daje celowi, ile daje przyjemności od razu, jak trudno je zacząć i jak trudno się od niego oderwać.
        </p>
        <div className="vsl-types">
          {TYPES.map((x) => (
            <TypeCard key={x.key} type={x} />
          ))}
        </div>
        <p className="vsl-note">Wartości poglądowe — pokazują wzorzec, a nie pomiar. Kategorie mogą się nakładać: zadanie bywa jednocześnie strategiczne i satysfakcjonujące.</p>
        <p>
          <strong>Paradoks:</strong> zadania strategiczne najtrudniej <em>zacząć</em>, a stymulujące najtrudniej <em>skończyć</em>. Dlatego sama lista zadań nie wystarcza — potrzebny jest sposób,
          który codziennie wyciąga na wierzch to, co strategiczne.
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
          Najlepsze firmy porównują każdą decyzję do jednej liczby: Airbnb patrzy na zarezerwowane noce, Spotify na czas słuchania. Instagram miał 13 osób, kiedy został kupiony za miliard dolarów, a
          WhatsApp 55 pracowników przy 19 miliardach. Do dużych rzeczy nie potrzeba wielkich systemów — potrzeba właściwej metody.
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
