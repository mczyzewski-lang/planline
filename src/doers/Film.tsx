import { useEffect, useRef, useState } from 'react'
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
const GOAL = 'Pierwszych 10 klientów'
const KEYS: [string, string][] = [
  ['Wysłać ofertę do 5 firm', 'Pn'],
  ['Nagrać demo produktu', 'Śr'],
  ['Zadzwonić do 3 poleconych', 'Pt'],
]
const WEEK = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd']

const Tick = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.500 4.500L19 7.500" />
  </svg>
)
const StarMark = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
    <path d="M12 2.500l2.900 6.200 6.600.800-4.900 4.600 1.300 6.700L12 17.500l-5.900 3.300 1.300-6.700L2.500 9.500l6.600-.800z" />
  </svg>
)

/** Karta celu — wraca w kilku ujęciach. */
function GoalCard({ note, bar, className = '' }: { note?: string; bar?: number; className?: string }) {
  return (
    <div className={`fm-goal ${className}`}>
      <small>
        <StarMark /> Cel
      </small>
      <strong>{GOAL}</strong>
      {note && <span>{note}</span>}
      {bar !== undefined && <i style={{ ['--w' as string]: bar }} />}
    </div>
  )
}

/** Jedno ujęcie filmu. `t` to sekundy od wejścia ujęcia — elementy pojawiają się w rytm lektora. */
function Shot({ id, t }: { id: ShotId; t: number }) {
  const on = (s: number) => (t >= s ? 'is-on' : '')
  switch (id) {
    case 'goal':
      return <GoalCard className="fm-goal--big" note={`odkładany od ${Math.min(7, 1 + Math.floor(t * 3.2))} mies.`} bar={0} />
    case 'seven':
      return (
        <div className="fm-big">
          <b>7</b>
          <span>dni</span>
        </div>
      )
    case 'move':
      return <GoalCard className="fm-goal--big" note="rusza z miejsca" bar={t >= 0.3 ? 0.35 : 0} />
    case 'you':
      return (
        <div className="fm-say">
          <s>Lenistwo</s>
          <s className={`fm-fade ${on(1.7)}`}>Brak czasu</s>
        </div>
      )
    case 'gap':
      return (
        <div className="fm-gap">
          <div>
            <GoalCard />
            {[0, 1, 2].map((i) => (
              <em key={i}>brak zadania</em>
            ))}
          </div>
          <div className={`fm-fade ${on(2)}`}>
            <small>Twoja lista</small>
            {JUNK.slice(3, 8).map((x) => (
              <p key={x}>
                <i />
                {x}
              </p>
            ))}
            <b>po co?</b>
          </div>
        </div>
      )
    case 'list':
      return (
        <div className="fm-list">
          <p className="is-on">{t >= 1.6 ? 'Cel: bez zmian' : 'Zrobione dziś'}</p>
          <ul>
            {JUNK.slice(0, 14).map((x, i) => {
              const done = !KEY.has(i) && t >= 0.2 + i * 0.09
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
          <span className={on(0.4)}>Metoda</span>
        </div>
      )
    case 'one':
      return <GoalCard className="fm-goal--big fm-goal--gold" note="jeden" />
    case 'three':
      return (
        <div className="fm-three">
          <GoalCard className="fm-goal--gold" />
          {KEYS.map(([x], i) => (
            <div key={i} className={`${on(0.25 + i * 0.4)} ${t >= 2 ? 'is-key' : ''}`}>
              <i />
              <span>{t >= 0.25 + i * 0.4 ? x : `Zadanie ${i + 1}`}</span>
            </div>
          ))}
        </div>
      )
    case 'sheet':
      return (
        <div className="fm-sheet">
          <header>
            <strong>Arkusz</strong>
            <b className={`fm-fade ${on(3)}`}>5 minut</b>
          </header>
          {[
            ['Co chcesz osiągnąć?', GOAL, 4.6],
            ['Co ma być gotowe za 7 dni?', '5 ofert u klientów', 5.2],
            ['Jakie 3 zadania do tego prowadzą?', KEYS.map(([x]) => x.split(' ')[0]).join(' · '), 6.8],
          ].map(([q, a, at], i) => (
            <div key={i} className={`fm-fade ${on(2 + i * 0.25)} ${t >= (at as number) ? 'is-filled' : ''}`}>
              <b>{i + 1}</b>
              <p>
                <span>{q}</span>
                <strong>{t >= (at as number) ? a : ' '}</strong>
              </p>
            </div>
          ))}
        </div>
      )
    case 'app':
    case 'done': {
      const fin = id === 'done'
      const placed = (i: number) => fin || t >= 2.5 + i * 0.6
      const ticked = (i: number) => fin && t >= 0.4 + i * 0.5
      const count = [0, 1, 2].filter(ticked).length
      return (
        <div className="fm-app">
          <header>
            <strong>Planline</strong>
            <span className="is-on">Ten tydzień</span>
            <b className="is-on">{count}/3</b>
          </header>
          <p className="fm-app-goal">
            <StarMark /> {GOAL}
          </p>
          <div className="fm-days">
            {WEEK.map((d, i) => {
              const k = KEYS.findIndex(([, day]) => day === d)
              return (
                <i key={i} className={k >= 0 && placed(k) ? 'is-full' : ''}>
                  {k >= 0 && ticked(k) ? <Tick /> : d}
                </i>
              )
            })}
          </div>
          <ul className="is-on">
            {KEYS.map(([x, d], i) => (
              <li key={i} className={`fm-fade ${fin || t >= 0.9 + i * 0.25 ? 'is-on' : ''} ${ticked(i) ? 'is-done' : ''}`}>
                <i>{ticked(i) && <Tick />}</i>
                {x}
                <em className={placed(i) ? 'is-on' : ''}>{d}</em>
              </li>
            ))}
          </ul>
        </div>
      )
    }
    case 'price':
      return (
        <div className="fm-price">
          <b className={on(1.2)}>0 zł</b>
          <div>
            <span className={on(2)}>bez karty</span>
            <span className={on(3)}>bez konta</span>
          </div>
        </div>
      )
    case 'why':
      return (
        <div className="fm-why">
          <p>Dlaczego za darmo?</p>
          <div className={on(1.3)}>
            <span>Twój cel po tym tygodniu</span>
            <i style={{ ['--w' as string]: t >= 2.6 ? 1 : 0 }} />
          </div>
          <div className={`is-dim ${on(1.3)}`}>
            <span>przez ostatnie miesiące</span>
            <i style={{ ['--w' as string]: t >= 1.6 ? 0.12 : 0 }} />
          </div>
        </div>
      )
    case 'cta':
      return (
        <div className="fm-cta">
          <b className="is-on">Pytanie 1 z 3</b>
          <div className={on(0.4)}>
            {t >= 2.4 ? 'Co chcesz osiągnąć?' : ' '}
            <u />
          </div>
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
            <strong>{state === 'error' ? 'Nie udało się wczytać dźwięku' : 'Zobacz metodę w 53 sekundy'}</strong>
            <small>{state === 'error' ? 'Wszystko, co mówi film, jest opisane niżej.' : 'jeden cel · trzy kluczowe zadania · z lektorem i napisami'}</small>
          </span>
        ) : state === 'ended' ? (
          <span className="fm-poster">
            <strong>Twoja kolej.</strong>
            <small>Pierwsze pytanie: co chcesz osiągnąć?</small>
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
          Zaczynam arkusz
        </button>
      )}
    </div>
  )
}
