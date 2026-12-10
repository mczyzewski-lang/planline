import type { CSSProperties, ReactNode } from 'react'
import { Star } from '../icons'
import type { ShotId } from './script'

/**
 * Ujęcia filmu /vsl: każde zdanie lektora ma własny obraz, a zmiana ujęcia co 2–3 sekundy
 * trzyma uwagę. `t` to czas od początku ujęcia — z niego wynikają liczniki i kolejne kroki,
 * więc przewijanie filmu pokazuje właściwy stan. Wejścia elementów to animacje CSS z opóźnieniem `--d`.
 */

const JUNK = [
  'Dopieścić animacje',
  'Przetestować narzędzie AI',
  'Uporządkować foldery',
  'Odpisać na maile',
  'Zmienić kolory w logo',
  'Poprawić stopkę',
  'Nowy szablon notatek',
  'Przejrzeć newslettery',
]
const STARS = ['Ułożyć lejek sprzedaży', 'Uruchomić kampanię', 'Zadzwonić do 10 klientów']
const PICKED = [12, 25, 37]

const d = (s: number) => ({ '--d': `${s}s` }) as CSSProperties
const clamp = (x: number) => Math.min(1, Math.max(0, x))

function Row({ title, done, star, dim, style, className = '' }: { title: string; done?: boolean; star?: boolean; dim?: boolean; style?: CSSProperties; className?: string }) {
  return (
    <p className={`sh-row ${done ? 'is-done' : ''} ${star ? 'is-star' : ''} ${dim ? 'is-dim' : ''} ${className}`} style={style}>
      <b>{star ? <Star filled width="0.9em" height="0.9em" /> : done ? '✓' : ''}</b>
      <span>{title}</span>
    </p>
  )
}

function Goal({ small, children }: { small?: boolean; children?: ReactNode }) {
  return (
    <div className={`sh-goal ${small ? 'is-small' : ''}`}>
      <small>Mój główny cel</small>
      <strong>
        <Star filled width="1em" height="1em" /> 10 płacących klientów
      </strong>
      {children}
    </div>
  )
}

function Meter({ label, value, tone, delay = 0 }: { label: string; value: number; tone: 'good' | 'bad' | 'warn'; delay?: number }) {
  return (
    <div className="sh-meter">
      <span>{label}</span>
      <i>
        <b className={`is-${tone}`} style={{ ...d(delay), width: `${value * 100}%` }} />
      </i>
    </div>
  )
}

export function Shot({ id, t }: { id: ShotId; t: number }) {
  const count = (to: number, from: number, dur: number) => Math.round(to * clamp((t - from) / dur))
  switch (id) {
    // ——— hak ———
    case 'list40':
      return (
        <div className="sh sh--zoom">
          <div className="sh-scroll" aria-hidden="true">
            <div>
              {[...JUNK, ...STARS, ...JUNK, ...STARS].map((x, i) => (
                <Row key={i} title={x} />
              ))}
            </div>
          </div>
          <b className="sh-huge">{count(40, 0, 1.7)}</b>
          <span className="sh-sub">zadań na liście</span>
        </div>
      )
    case 'stuck':
      return (
        <div className="sh sh--up">
          <Goal>
            <div className="sh-bar">
              <b style={{ width: 0 }} />
            </div>
          </Goal>
          <b className="sh-huge is-red sh-shake">0%</b>
          <div className="sh-months">
            {['sty', 'lut', 'mar', 'kwi', 'maj', 'cze'].map((m, i) => (
              <span key={m} className={t >= 0.2 + i * 0.32 ? 'is-on' : ''}>
                {m}
              </span>
            ))}
          </div>
        </div>
      )
    case 'notDiscipline':
      return (
        <div className="sh sh--left">
          <b className={`sh-big sh-strike ${t >= 0.9 ? 'is-struck' : ''}`}>Brak dyscypliny?</b>
          <span className="sh-stamp" style={d(1)}>
            Nie
          </span>
        </div>
      )
    case 'wrong':
      return (
        <div className="sh sh--right">
          <div className="sh-card">
            {JUNK.slice(0, 4).map((x, i) => (
              <Row key={x} title={x} done={t >= 0.1 + i * 0.14} />
            ))}
          </div>
          <span className="sh-stamp sh-stamp--over" style={d(0.75)}>
            Złe zadania
          </span>
        </div>
      )
    case 'minute':
      return (
        <div className="sh sh--zoom">
          <div className="sh-ring">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="45" />
              <circle cx="50" cy="50" r="45" pathLength="100" />
            </svg>
            <b>1 min</b>
          </div>
          <span className="sh-sub">i wiesz, co robić</span>
        </div>
      )

    // ——— ja ———
    case 'firms':
      return (
        <div className="sh sh--up">
          {(
            [
              ['Pravna', 'zbudowałem', 0],
              ['Risify', 'nowy etap', 1.68],
              ['Budaro', 'buduję', 4.24],
            ] as const
          ).map(
            ([name, label, from], i) =>
              t >= from && (
                <p key={name} className={`sh-firm ${i % 2 ? 'sh-firm--right' : ''}`}>
                  <small>{label}</small>
                  <strong>{name}</strong>
                </p>
              ),
          )}
        </div>
      )
    case 'revenue':
      return (
        <div className="sh sh--zoom">
          <div className="sh-chart" aria-hidden="true">
            {[0.2, 0.32, 0.47, 0.7, 1].map((h, i) => (
              <i key={i} style={{ ...d(0.1 + i * 0.14), height: `${h * 100}%` }} />
            ))}
          </div>
          <b className="sh-huge sh-huge--mid is-gold">{count(35, 1.4, 1.5)} mln+</b>
          <span className="sh-sub">przychodu rocznie</span>
          <div className="sh-pills">
            {['Pravna', 'Risify', 'Budaro'].map((x, i) => (
              <span key={x} style={d(3 + i * 0.15)}>
                {x}
              </span>
            ))}
          </div>
        </div>
      )
    case 'much':
      return (
        <div className="sh sh--left">
          <div className="sh-wall" aria-hidden="true">
            {Array.from({ length: 48 }, (_, i) => (
              <i key={i} style={d(i * 0.018)} />
            ))}
          </div>
          <b className={`sh-huge sh-strike ${t >= 0.95 ? 'is-struck' : ''}`}>DUŻO</b>
          <span className="sh-sub">to nie dlatego</span>
        </div>
      )
    case 'little':
      return (
        <div className="sh sh--zoom">
          <b className="sh-huge is-gold">MAŁO</b>
          <div className="sh-stars">
            {[0, 1, 2].map((i) => (
              <span key={i} style={d(0.3 + i * 0.2)}>
                <Star filled width="1em" height="1em" />
              </span>
            ))}
          </div>
        </div>
      )
    case 'pick': {
      const chosen = t >= 2.88
      return (
        <div className="sh sh--up">
          <b className="sh-big">{chosen ? <span className="is-gold">To, co trzeba</span> : <span className={`sh-strike ${t >= 1.9 ? 'is-struck' : ''}`}>Wszystko</span>}</b>
          <div className="sh-dots">
            {Array.from({ length: 40 }, (_, i) => {
              const star = PICKED.includes(i)
              return (
                <i key={i} className={chosen ? (star ? 'is-star' : 'is-out') : t >= 0.15 + i * 0.04 ? 'is-done' : ''}>
                  {chosen && star ? <Star filled width="1em" height="1em" /> : '✓'}
                </i>
              )
            })}
          </div>
        </div>
      )
    }

    // ——— pułapka ———
    case 'trapTitle':
      return (
        <div className="sh sh--zoom">
          <span className="sh-warn">!</span>
          <b className="sh-huge sh-huge--mid is-red sh-shake">Pułapka</b>
        </div>
      )
    case 'hardStart':
      return (
        <div className="sh sh--right">
          <div className="sh-card">
            <Row title={STARS[0]} />
            <Meter label="Przybliża do celu" value={0.95} tone="good" delay={0.2} />
            <Meter label="Łatwo zacząć" value={0.12} tone="bad" delay={0.9} />
          </div>
          <span className="sh-tag is-warn" style={d(2.3)}>
            „zrobię jutro”
          </span>
        </div>
      )
    case 'hardStop':
      return (
        <div className="sh sh--left">
          <div className="sh-card">
            <Row title={JUNK[0]} done />
            <Meter label="Przybliża do celu" value={0.1} tone="bad" delay={0.2} />
            <Meter label="Wciąga" value={0.96} tone="warn" delay={0.7} />
          </div>
          <span className="sh-tag is-bad" style={d(1.2)}>
            {1 + Math.min(3, Math.floor(Math.max(0, t - 1.2) / 0.45))} h później…
          </span>
        </div>
      )
    case 'tick15': {
      const n = Math.min(15, Math.floor(t / 0.14))
      return (
        <div className="sh sh--up">
          <b className="sh-huge sh-huge--mid">{n}</b>
          <span className="sh-sub">odhaczonych dziś</span>
          <div className="sh-boxes">
            {Array.from({ length: 15 }, (_, i) => (
              <i key={i} className={i < n ? 'is-done' : ''}>
                ✓
              </i>
            ))}
          </div>
        </div>
      )
    }
    case 'zero':
      return (
        <div className="sh sh--zoom">
          <Goal small>
            <div className="sh-bar">
              <b style={{ width: 0 }} />
            </div>
          </Goal>
          <b className="sh-huge is-red sh-shake">0%</b>
        </div>
      )
    case 'collapse':
      return (
        <div className="sh sh--none">
          <b className={`sh-big sh-strike ${t >= 0.5 ? 'is-struck' : ''}`}>Długa lista</b>
          <div className="sh-fall">
            {JUNK.slice(0, 6).map((x, i) => (
              <Row key={x} title={x} done style={d(0.35 + i * 0.09)} className={i % 2 ? 'is-odd' : ''} />
            ))}
          </div>
        </div>
      )

    // ——— metoda ———
    case 'different':
      return (
        <div className="sh sh--flip">
          <i className="sh-wipe" aria-hidden="true" />
          <b className="sh-huge sh-huge--mid">Inaczej.</b>
        </div>
      )
    case 'oneGoal':
      return (
        <div className="sh sh--zoom">
          <span className="sh-herostar">
            <Star filled width="1em" height="1em" />
          </span>
          <Goal>
            <em>do 31 marca</em>
          </Goal>
        </div>
      )
    case 'three':
      return (
        <div className="sh sh--none">
          <Goal small />
          {STARS.map((x, i) => (
            <Row key={x} title={x} star={t >= 3.68 + i * 0.22} className="sh-row--card" style={d(0.15 + i * 0.42)} />
          ))}
        </div>
      )
    case 'day':
      return (
        <div className="sh sh--left">
          <div className="sh-card">
            <small className="sh-dayhead">
              Poniedziałek <i>8:00</i>
            </small>
            <Row title={STARS[0]} star done={t >= 1.1} className="is-hot" />
            <Row title={JUNK[3]} dim />
            <Row title={JUNK[0]} dim />
            <Row title={JUNK[2]} dim />
          </div>
          <span className="sh-tag is-gold" style={d(0.35)}>
            najpierw gwiazdka
          </span>
        </div>
      )
    case 'week': {
      const n = [0.15, 0.55, 0.95].filter((x) => t >= x).length
      return (
        <div className="sh sh--up">
          <div className="sh-card">
            {STARS.map((x, i) => (
              <Row key={x} title={x} star done={i < n} />
            ))}
            <div className="sh-bar">
              <b style={{ width: `${n * 12}%` }} />
              <span>cel: {n * 12}%</span>
            </div>
          </div>
          {t >= 1.52 && <span className="sh-stamp sh-stamp--good sh-stamp--over">Dobry tydzień ✓</span>}
        </div>
      )
    }
    case 'rest':
      return (
        <div className="sh sh--zoom sh-split">
          <div className="sh-now">
            <b className="sh-huge is-gold">3</b>
            <span>
              gwiazdki
              <br />
              teraz
            </span>
          </div>
          <div className="sh-later">
            <b className="sh-huge">37</b>
            <span>
              zadań
              <br />
              później
            </span>
          </div>
        </div>
      )
    case 'outro':
      return null
  }
}
