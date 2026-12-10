import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { FILM_LENGTH, FILM_SRC, LINES, frame, type ShotId } from './film'
import { track } from './track'

const JUNK = [
  'Odpisać na maile',
  'Zrobić porządek w plikach',
  'Oferta dla klienta',
  'Zaktualizować CRM',
  'Przejrzeć newsletter',
  'Umówić przegląd auta',
  'Rozmowa o podwyżce',
  'Poprawić stopkę',
  'Zamówić tonery',
  'Plan na Q1',
  'Wysłać faktury',
  'Sprawdzić statystyki',
  'Zapisać się na badania',
  'Nowa strona',
  'Odświeżyć LinkedIn',
  'Posprzątać pulpit',
]
/** pozycje, które naprawdę coś zmieniają — zostają nietknięte, gdy odhaczamy łatwe */
const KEY = new Set([2, 6, 9, 13])
const BIG3 = ['Wysłać ofertę do klienta', 'Rozmowa o podwyżce', 'Godzina nad nową stroną']

const Tick = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.500 4.500L19 7.500" />
  </svg>
)

/** Jedno ujęcie filmu. `t` to sekundy od wejścia ujęcia — elementy pojawiają się w rytm lektora. */
function Shot({ id, t }: { id: ShotId; t: number }) {
  const on = (s: number) => (t >= s ? 'is-on' : '')
  const d = (i: number): CSSProperties => ({ ['--i' as string]: i })
  switch (id) {
    case 'pile':
      return (
        <ul className="fm-pile">
          {[...JUNK, ...JUNK].map((x, i) => (
            <li key={i} style={d(i)}>
              <i />
              {x}
            </li>
          ))}
        </ul>
      )
    case 'seven':
      return (
        <div className="fm-big">
          <b>7</b>
          <span>dni</span>
        </div>
      )
    case 'count':
      return (
        <div className="fm-big fm-big--gold">
          <b>{Math.min(21, Math.round((t / 1.3) * 21))}</b>
          <span>rzeczy zrobionych</span>
        </div>
      )
    case 'you':
      return (
        <div className="fm-say">
          <s>Lenistwo</s>
          <s>Brak dyscypliny</s>
          <s>Zła aplikacja</s>
        </div>
      )
    case 'list':
    case 'wait':
      return (
        <div className={`fm-list ${id === 'wait' ? 'is-wait' : ''}`}>
          <p className={id === 'list' && t >= 1.4 ? 'is-on' : id === 'wait' ? 'is-on' : ''}>40 pozycji</p>
          <ul>
            {JUNK.slice(0, 14).map((x, i) => {
              const easy = !KEY.has(i)
              const done = easy && (id === 'wait' || t >= 3.3 + i * 0.12)
              return (
                <li key={i} className={`${KEY.has(i) ? 'is-key' : ''} ${done ? 'is-done' : ''}`}>
                  <i>{done && <Tick />}</i>
                  {x}
                </li>
              )
            })}
          </ul>
        </div>
      )
    case 'rule':
      return (
        <div className="fm-rule">
          <strong>DOERS.</strong>
          <span className={on(1.7)}>Jedna zasada.</span>
        </div>
      )
    case 'three':
      return (
        <div className="fm-three">
          <p>Dziś</p>
          {BIG3.map((x, i) => {
            const shown = t >= 0.9 + i * 0.75
            const done = t >= 5.5 + i * 0.3
            return (
              <div key={i} className={`${shown ? 'is-on' : ''} ${t >= 3.2 ? 'is-key' : ''} ${done ? 'is-done' : ''}`}>
                <i>{done && <Tick />}</i>
                <span>{shown ? x : `Zadanie ${i + 1}`}</span>
              </div>
            )
          })}
        </div>
      )
    case 'math':
      return (
        <div className="fm-math">
          <div>
            <b className="is-on">3</b>
            <b className={on(1.1)}>× 7</b>
            <b className={`fm-gold ${on(2.1)}`}>= 21</b>
          </div>
          <p>
            <s className={on(4.3)}>zaplanowanych</s>
            <strong className={on(5.7)}>ZROBIONYCH</strong>
          </p>
        </div>
      )
    case 'app':
    case 'miss': {
      const miss = id === 'miss'
      const days = miss ? [3, 3, 0, 3, t >= 2.3 ? 3 : 1, 0, 0] : [3, 3, 3, 1, 0, 0, 0]
      const total = days.reduce((a, b) => a + b, 0)
      return (
        <div className="fm-app">
          <header>
            <strong>DOERS.</strong>
            <span className={on(miss ? 0 : 2.3)}>Dzień {miss ? 5 : 4} z 7</span>
            <b className={on(miss ? 0 : 3.3)}>{total}/21</b>
          </header>
          <div className="fm-days">
            {days.map((n, i) => (
              <i key={i} className={`${n >= 3 ? 'is-full' : ''} ${miss && i === 2 ? 'is-miss' : ''} ${i === (miss ? 4 : 3) ? 'is-today' : ''}`}>
                {n >= 3 ? <Tick /> : i + 1}
              </i>
            ))}
          </div>
          {miss ? (
            <p className={`fm-keep ${on(1.1)}`}>Dzień 3 opuszczony. Wynik zostaje.</p>
          ) : (
            <ul className={on(4.6)}>
              {BIG3.map((x, i) => (
                <li key={i} className={i === 0 ? 'is-done' : ''}>
                  <i>{i === 0 && <Tick />}</i>
                  {x}
                </li>
              ))}
            </ul>
          )}
        </div>
      )
    }
    case 'price':
      return (
        <div className="fm-price">
          <b className={on(1.2)}>0 zł</b>
          <div>
            <span className={on(1.9)}>bez karty</span>
            <span className={on(2.9)}>bez konta</span>
          </div>
        </div>
      )
    case 'why':
      return (
        <div className="fm-why">
          <p>Dlaczego za darmo?</p>
          <div className={on(1.3)}>
            <span>tydzień z DOERS</span>
            <i style={{ ['--w' as string]: t >= 2 ? 1 : 0 }} />
          </div>
          <div className={`is-dim ${on(3.2)}`}>
            <span>ostatni miesiąc</span>
            <i style={{ ['--w' as string]: t >= 3.4 ? 0.45 : 0 }} />
          </div>
        </div>
      )
    case 'cta':
      return (
        <div className="fm-cta">
          {[0, 1, 2].map((i) => (
            <div key={i} className={on(0.3 + i * 0.5)}>
              Zadanie {i + 1}
            </div>
          ))}
          <b className={on(2.7)}>1 minuta</b>
        </div>
      )
  }
}

/** Film: animowane ujęcia zsynchronizowane z lektorem. Startuje dopiero po kliknięciu. */
export function Film({ attr, onCta }: { attr: Record<string, string>; onCta: () => void }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [t, setT] = useState(0)
  const [state, setState] = useState<'idle' | 'playing' | 'paused' | 'ended' | 'error'>('idle')
  const sent = useRef(new Set<number>())

  useEffect(() => {
    if (state !== 'playing') return
    let id = 0
    const tick = () => {
      const a = audio.current
      if (a) {
        setT(a.currentTime)
        const pct = (a.currentTime / FILM_LENGTH) * 100
        for (const mark of [25, 50, 75]) {
          if (pct < mark || sent.current.has(mark)) continue
          sent.current.add(mark)
          track('VSLProgress', { pct: mark }, attr)
        }
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [state, attr])

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (state === 'playing') return a.pause()
    if (state === 'ended') a.currentTime = 0
    a.play().catch(() => setState('error'))
    if (!sent.current.has(0)) {
      sent.current.add(0)
      track('VSLStarted', {}, attr)
    }
  }

  const f = frame(t)
  const [, words] = LINES[f.line]
  return (
    <div className={`fm ${state === 'playing' ? '' : 'is-paused'}`}>
      <audio
        ref={audio}
        src={FILM_SRC}
        preload="none"
        onPlay={() => setState('playing')}
        onPause={() => setState((s) => (s === 'ended' ? s : 'paused'))}
        onError={() => setState('error')}
        onEnded={() => {
          setState('ended')
          if (!sent.current.has(100)) {
            sent.current.add(100)
            track('VSLProgress', { pct: 100 }, attr)
          }
        }}
      />
      <button className="fm-stage" onClick={toggle} aria-label={state === 'playing' ? 'Wstrzymaj film' : 'Odtwórz film'}>
        {state === 'idle' || state === 'error' ? (
          <span className="fm-poster">
            <span className="fm-playbtn" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor">
                <path d="M8 5.500v13l11-6.500z" />
              </svg>
            </span>
            <strong>{state === 'error' ? 'Nie udało się wczytać dźwięku' : 'Zobacz, o co chodzi'}</strong>
            <small>{state === 'error' ? 'Wszystko, co mówi film, jest opisane niżej.' : '59 sekund · z lektorem i napisami'}</small>
          </span>
        ) : state === 'ended' ? (
          <span className="fm-poster">
            <strong>Twoja kolej.</strong>
            <small>Trzy zadania. Minuta.</small>
          </span>
        ) : (
          <>
            <span className="fm-shot" key={f.shot}>
              <Shot id={f.shot} t={f.local} />
            </span>
            <span className="fm-caption" key={f.line}>
              {words.map(([w, at], i) => (
                <span key={i} className={at <= t ? 'is-said' : ''}>
                  {w}{' '}
                </span>
              ))}
            </span>
            {state === 'paused' && <span className="fm-paused">Wstrzymano — kliknij, żeby wznowić</span>}
          </>
        )}
      </button>
      <div
        className="fm-bar"
        role="slider"
        aria-label="Postęp filmu"
        aria-valuemin={0}
        aria-valuemax={Math.round(FILM_LENGTH)}
        aria-valuenow={Math.round(t)}
        tabIndex={0}
        onClick={(e) => {
          const a = audio.current
          if (!a || state === 'idle') return
          const r = e.currentTarget.getBoundingClientRect()
          a.currentTime = ((e.clientX - r.left) / r.width) * FILM_LENGTH
          setT(a.currentTime)
        }}
        onKeyDown={(e) => {
          const a = audio.current
          if (!a || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
          a.currentTime = Math.max(0, Math.min(FILM_LENGTH, a.currentTime + (e.key === 'ArrowRight' ? 5 : -5)))
          setT(a.currentTime)
        }}
      >
        <i style={{ transform: `scaleX(${Math.min(1, t / FILM_LENGTH)})` }} />
      </div>
      {state === 'ended' && (
        <button className="dz-btn fm-end" onClick={onCta}>
          Wpisz swoje 3 zadania
        </button>
      )}
    </div>
  )
}
