import { useEffect, useRef, useState } from 'react'
import { track } from '../doers/track'
import { Check, Play, Star } from '../icons'

/** Kwestie lektora i moment (w sekundach), w którym każda się zaczyna w nagraniu. */
export const WELCOME_LINES: { at: number; text: string }[] = [
  { at: 0, text: 'Twój plan jest już w kalendarzu. Zadanie po zadaniu, tydzień po tygodniu.' },
  { at: 5.2, text: 'W każdym tygodniu jedno zadanie ma gwiazdkę. To North Star. Zrób je najpierw.' },
  { at: 10.9, text: 'Pozostałe zadania je przygotowują. Odhaczaj je po kolei. A jeśli coś wypadnie, po prostu przesuń.' },
  { at: 17.5, text: 'AI wykona za ciebie wiele zadań. Ale tylko ty wiesz, do czego zmierzasz. Gwiazdka pilnuje, żeby cel nie zginął w natłoku spraw.' },
  { at: 26.8, text: 'Zacznij w poniedziałek. Jeden tydzień, jedna gwiazdka.' },
]
export const WELCOME_LENGTH = 30.9
const SRC = './plan-media/welcome.mp3'

/**
 * Film powitalny po zakupie: pięć krótkich scen rysowanych na stronie, z lektorem i napisami.
 * Bez dźwięku sceny przełącza zegar, więc działa także przy wyciszonym telefonie.
 */
export function Welcome({ weeks }: { weeks: number }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [silent, setSilent] = useState(false)
  const started = useRef(false)

  // dźwięk prowadzi czas; gdy go nie ma (błąd pliku, blokada), liczymy sami
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const a = audio.current
      if (a && !silent && !a.paused) setTime(a.currentTime)
      else if (silent) setTime((t) => Math.min(WELCOME_LENGTH, t + (now - last) / 1000))
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, silent])
  useEffect(() => {
    if (time >= WELCOME_LENGTH) setPlaying(false)
  }, [time])

  const play = () => {
    if (!started.current) {
      started.current = true
      track('PlanWelcomePlayed')
    }
    if (time >= WELCOME_LENGTH - 0.2) {
      setTime(0)
      if (audio.current) audio.current.currentTime = 0
    }
    setPlaying(true)
    audio.current?.play().catch(() => setSilent(true))
  }
  const pause = () => {
    setPlaying(false)
    audio.current?.pause()
  }

  const scene = WELCOME_LINES.reduce((n, l, i) => (time >= l.at ? i : n), 0)
  const idle = !playing && time === 0
  return (
    <figure className={`welcome ${playing ? 'is-playing' : ''}`}>
      <div className="welcome-stage" onClick={playing ? pause : play} role="button" tabIndex={0} aria-label={playing ? 'Wstrzymaj film powitalny' : 'Odtwórz film powitalny'} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (playing ? pause() : play())}>
        <audio ref={audio} src={SRC} preload="metadata" onEnded={() => setPlaying(false)} onError={() => setSilent(true)} />
        <div className="welcome-scene" key={scene} data-scene={scene}>
          {scene === 0 && (
            <div className="wl-weeks">
              {Array.from({ length: Math.min(weeks, 6) }, (_, w) => (
                <div key={w} style={{ animationDelay: `${w * 0.18}s` }}>
                  <small>Tydz. {w + 1}</small>
                  <i className="is-star" />
                  <i />
                  <i />
                  {w % 2 === 0 && <i />}
                </div>
              ))}
            </div>
          )}
          {scene === 1 && (
            <ul className="wl-tasks">
              <li className="is-star">
                <b />
                <span>Zadanie North Star</span>
                <Star filled width={22} height={22} />
              </li>
              <li>
                <b />
                <span />
              </li>
              <li>
                <b />
                <span />
              </li>
            </ul>
          )}
          {scene === 2 && (
            <ul className="wl-tasks wl-tasks--tick">
              {[0, 1, 2].map((i) => (
                <li key={i} style={{ animationDelay: `${2.4 + i * 0.6}s` }} className={i === 2 ? 'is-move' : ''}>
                  <b>
                    <Check width={14} height={14} />
                  </b>
                  <span />
                  {i === 2 && <em>na jutro</em>}
                </li>
              ))}
            </ul>
          )}
          {scene === 3 && (
            <div className="wl-ai">
              <p className="wl-bubble">AI: gotowe. Mail, oferta i prezentacja.</p>
              <p className="wl-you">
                <Star filled width={20} height={20} /> Co jest ważne w tym tygodniu, wiesz tylko ty.
              </p>
            </div>
          )}
          {scene === 4 && (
            <div className="wl-end">
              <Star filled width={54} height={54} />
              <strong>Tydzień 1</strong>
              <span>Jedna gwiazdka. Zacznij od niej.</span>
            </div>
          )}
        </div>
        {!playing && (
          <span className="welcome-play">
            <Play width={26} height={26} />
            {idle ? 'Obejrzyj, jak działa plan (30 s)' : time >= WELCOME_LENGTH - 0.2 ? 'Obejrzyj jeszcze raz' : 'Wznów'}
          </span>
        )}
        <p className="welcome-caption">{idle ? 'Witaj w planie' : WELCOME_LINES[scene].text}</p>
        <span className="welcome-bar">
          <i style={{ width: `${Math.min(100, (time / WELCOME_LENGTH) * 100)}%` }} />
        </span>
      </div>
      <figcaption>Głos lektora jest wygenerowany przez AI.</figcaption>
    </figure>
  )
}
