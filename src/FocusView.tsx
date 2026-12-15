import { useEffect, useMemo, useRef, useState } from 'react'
import { t as tr } from './i18n'
import { toggleDone } from './actions'
import { formatDuration, today } from './dates'
import {
  addCustomStation,
  embedUrl,
  focusedToday,
  formatClock,
  isRunning,
  minimizeFocus,
  pauseTimer,
  playStation,
  removeCustomStation,
  resetTimer,
  secondsLeft,
  setFocusTask,
  setMinutes,
  setMode,
  setPlaying,
  setPlayStartsTimer,
  setScene,
  setVolume,
  startTimer,
  STATIONS,
  stopFocus,
  keepPeek,
  setPeek,
  thumbUrl,
  totalSeconds,
  useFocus,
} from './focus'
import { Check, ChevDown, Close, Music, Pause, Play, Plus, Reset, Star, Stop } from './icons'
import { mountRing, type RingState } from './focusRing'
import { mountSky, THEMES, type SkyState } from './focusSky'
import { tasksFor, useStore } from './store'

const PRESETS = { focus: [25, 50, 90], break: [5, 10, 15] }
const R = 150
const C = 2 * Math.PI * R

/** Pełnoekranowy tryb skupienia. Zwinięty zostaje w drzewie (ukryty), żeby muzyka grała dalej. */
export function FocusView() {
  const f = useFocus()
  const { tasks } = useStore()
  const frame = useRef<HTMLIFrameElement>(null)
  const sky = useRef<HTMLCanvasElement>(null)
  const ring = useRef<HTMLCanvasElement>(null)
  const ringState = useRef<RingState>({ elapsed: 0, running: false, mode: 'focus', text: '' })
  const [ring3d, setRing3d] = useState(false)
  const skyState = useRef<SkyState>({ running: false, mode: 'focus', theme: 'sky' })
  // zwijanie: widok składa się do środka i odsłania plan pod spodem
  // rozsuwanie rusza dopiero po narysowaniu sceny, żeby jej start nie zjadł animacji
  const [closing, setClosing] = useState(false)
  const [shown, setShown] = useState(false)
  const fold = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? minimizeFocus() : setClosing(true))
  useEffect(() => {
    if (!f.open) return setShown(false)
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setShown(true))))
    return () => cancelAnimationFrame(id)
  }, [f.open])
  // telefon: muzyka to pasek przyklejony do dołu, rozwijany po stuknięciu
  const [musicOpen, setMusicOpen] = useState(false)
  const [link, setLink] = useState('')
  const [adding, setAdding] = useState(false)
  const [linkError, setLinkError] = useState(false)

  const left = secondsLeft(f)
  const total = totalSeconds(f)
  const running = isRunning(f)
  const task = tasks.find((t) => t.id === f.taskId) ?? null
  const options = tasksFor(tasks, today()).filter((t) => !t.done || t.id === f.taskId)
  const stations = [...STATIONS, ...f.custom]
  const current = stations.find((s) => s.key === f.station) ?? null
  const miniThumb = current ? thumbUrl(current.key) : null
  const presets = PRESETS[f.mode]
  const minutes = f.mode === 'focus' ? f.focusMin : f.breakMin

  skyState.current = { running, mode: f.mode, theme: f.scene }
  ringState.current = { elapsed: total ? 1 - left / total : 0, running, mode: f.mode, text: formatClock(left) }
  // Tarcza 3D - tylko przy otwartym widoku; bez WebGL albo przy ograniczonym ruchu zostaje płaski pierścień.
  useEffect(() => {
    if (!f.open || !ring.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let dispose: (() => void) | undefined
    let gone = false
    mountRing(ring.current, () => ringState.current)
      .then((d) => {
        if (gone) return d()
        dispose = d
        setRing3d(true)
      })
      .catch(() => {})
    return () => {
      gone = true
      dispose?.()
      setRing3d(false)
    }
  }, [f.open])

  // Tło renderuje się tylko, gdy widok jest otwarty.
  useEffect(() => {
    if (!f.open || !sky.current) return
    let dispose: (() => void) | undefined
    let gone = false
    mountSky(sky.current, () => skyState.current)
      .then((d) => (gone ? d() : (dispose = d)))
      .catch(() => {})
    return () => {
      gone = true
      dispose?.()
    }
  }, [f.open])

  // Sterowanie odtwarzaczem YouTube przez postMessage (bez dociągania ich biblioteki).
  const command = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*')
  useEffect(() => {
    command(f.playing ? 'playVideo' : 'pauseVideo')
  }, [f.playing])
  // Adres liczony raz na stację: po odświeżeniu strony muzyka jest wstrzymana i odtwarzacz nie może ruszyć sam.
  const src = useMemo(() => (f.station ? embedUrl(f.station, f.playing) : ''), [f.station])
  useEffect(() => {
    command('setVolume', [f.volume])
  }, [f.volume, f.station])

  // Escape zwija widok do paska, zamiast zamykać cokolwiek pod spodem.
  useEffect(() => {
    if (!f.open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      fold()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [f.open])

  const submitLink = () => {
    if (addCustomStation(link, '')) {
      setLink('')
      setAdding(false)
      setLinkError(false)
    } else {
      setLinkError(true)
    }
  }

  return (
    <div
      className={`focus ${f.open ? '' : 'focus--hidden'} ${shown && !closing ? 'focus--in' : ''} focus--${f.mode}`}
      role="dialog"
      aria-label={tr('Tryb skupienia')}
      aria-hidden={!f.open}
      onTransitionEnd={(e) => {
        if (!closing || e.target !== e.currentTarget || e.propertyName !== 'clip-path') return
        setClosing(false)
        minimizeFocus()
      }}
    >
      <canvas ref={sky} className="focus-sky" aria-hidden="true" />
      <header className="focus-bar">
        <span className="focus-today">{tr('Dziś w skupieniu:')} {formatDuration(focusedToday(f))}</span>
        <div className="focus-scenes" role="radiogroup" aria-label={tr('Tło')}>
          {THEMES.map((t) => (
            <button
              key={t.key}
              role="radio"
              aria-checked={f.scene === t.key}
              aria-label={t.label}
              title={t.label}
              className={`focus-scene focus-scene--${t.key}`}
              onClick={() => setScene(t.key)}
            />
          ))}
        </div>
        <button className="focus-chip" onClick={fold} title={tr('Zwiń - minutnik i muzyka działają dalej')}>
          <ChevDown width={18} height={18} /> {tr('Zwiń')}
        </button>
      </header>

      <div className="focus-body">
        <section className="focus-timer">
          <div className="focus-tabs" role="tablist">
            {(['focus', 'break'] as const).map((m) => (
              <button key={m} role="tab" aria-selected={f.mode === m} onClick={() => setMode(m)}>
                {m === 'focus' ? tr('Skupienie') : tr('Przerwa')}
              </button>
            ))}
          </div>

          <div className={`focus-ring ${ring3d ? 'focus-ring--3d' : ''}`}>
            <canvas ref={ring} className="focus-ring-gl" aria-hidden="true" />
            <svg viewBox="0 0 320 320" aria-hidden="true">
              <circle cx="160" cy="160" r={R} className="focus-ring-track" />
              <circle
                cx="160"
                cy="160"
                r={R}
                className="focus-ring-progress"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - left / total)}
              />
              <circle
                className="focus-ring-dot"
                cx={160 + R * Math.cos((2 * Math.PI * left) / total)}
                cy={160 + R * Math.sin((2 * Math.PI * left) / total)}
                r="6"
              />
            </svg>
            <div className="focus-clock" role="timer" aria-label={tr('Pozostało {time}', { time: formatClock(left) })}>
              <span>{formatClock(left)}</span>
              <small>{task ? task.title : f.mode === 'focus' ? tr('Skupienie') : tr('Przerwa')}</small>
            </div>
          </div>

          <div className="focus-controls">
            <button className="focus-round focus-round--sm" onClick={resetTimer} aria-label={tr('Zacznij od nowa')}>
              <Reset />
            </button>
            <button
              className="focus-round"
              onClick={running ? pauseTimer : startTimer}
              aria-label={running ? tr('Wstrzymaj') : tr('Start')}
            >
              {running ? <Pause width={30} height={30} /> : <Play width={30} height={30} />}
            </button>
            <button className="focus-round focus-round--sm" onClick={stopFocus} aria-label={tr('Zakończ sesję')} title={tr('Zakończ sesję - zatrzymuje minutnik i wyłącza muzykę')}>
              <Stop />
            </button>
          </div>

          <div className="focus-pills" role="group" aria-label={tr('Długość')}>
            {presets.map((m) => (
              <button key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
                {m} min
              </button>
            ))}
            <label className={presets.includes(minutes) ? '' : 'is-on'}>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={180}
                placeholder={tr('inne')}
                value={presets.includes(minutes) ? '' : minutes}
                onChange={(e) => Number(e.target.value) > 0 && setMinutes(Number(e.target.value))}
                aria-label={tr('Inna długość w minutach')}
              />
              min
            </label>
          </div>

          <label className="focus-link">
            <input type="checkbox" checked={f.playStartsTimer} onChange={(e) => setPlayStartsTimer(e.target.checked)} />
            {tr('Przycisk ▶ na górnym pasku włącza muzykę razem z minutnikiem')}
          </label>

          <div className="focus-task">
            {task && (
              <button
                className="task-check"
                role="checkbox"
                aria-checked={task.done}
                aria-label={tr('Oznacz zadanie jako ukończone')}
                onClick={(e) => toggleDone(task, e.currentTarget)}
              >
                <span>{task.done && <Check width={14} height={14} />}</span>
              </button>
            )}
            {task?.northStar && <Star filled width={16} height={16} className="focus-task-star" />}
            <select value={f.taskId ?? ''} onChange={(e) => setFocusTask(e.target.value || null)} aria-label={tr('Zadanie, na którym się skupiasz')}>
              <option value="">{tr('Na czym się skupiasz?')}</option>
              {task && !options.includes(task) && <option value={task.id}>{task.title}</option>}
              {options.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.time ? `${t.time} · ` : ''}
                  {t.title}
                </option>
              ))}
            </select>
          </div>

        </section>

        <section className={`focus-music ${musicOpen ? 'focus-music--open' : ''}`} aria-label={tr('Muzyka do koncentracji')}>
          <header>
            <button
              className="focus-music-toggle"
              onClick={() => setMusicOpen(!musicOpen)}
              aria-expanded={musicOpen}
              aria-label={musicOpen ? tr('Zwiń muzykę') : tr('Rozwiń muzykę')}
            >
              <span className="focus-thumb focus-mini-thumb">
                <Music width={18} height={18} />
                {miniThumb && <img key={miniThumb} src={miniThumb} alt="" onError={(e) => (e.currentTarget.hidden = true)} />}
              </span>
              <span className="focus-music-title">
                <strong>{current ? current.label : tr('Muzyka')}</strong>
                <small>{current ? tr('Muzyka do skupienia') : tr('Wybierz, co ma grać w tle')}</small>
              </span>
            </button>
            {current && (
              <>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={f.volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label={tr('Głośność')}
                />
                <button className="focus-chip focus-music-play" onClick={() => setPlaying(!f.playing)} aria-label={f.playing ? tr('Pauza') : tr('Graj')}>
                  {f.playing ? <Pause width={18} height={18} /> : <Play width={18} height={18} />}
                  <span>{f.playing ? tr('Pauza') : tr('Graj')}</span>
                </button>
              </>
            )}
            <button className="focus-music-chev" onClick={() => setMusicOpen(!musicOpen)} aria-hidden="true" tabIndex={-1}>
              <ChevDown width={20} height={20} />
            </button>
          </header>

          <ul className="focus-stations">
            {stations.map((s) => {
              const thumb = thumbUrl(s.key)
              const custom = f.custom.some((c) => c.key === s.key)
              return (
                <li key={s.key} className={s.key === f.station ? 'is-on' : ''}>
                  <button onClick={() => playStation(s.key)} aria-pressed={s.key === f.station}>
                    <span className="focus-thumb">
                      <Music />
                      {thumb && <img src={thumb} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />}
                      {s.key === f.station && f.playing && <i className="focus-eq" aria-hidden="true" />}
                    </span>
                    <span className="focus-station-label">{s.label}</span>
                  </button>
                  {custom && (
                    <button className="focus-station-remove" onClick={() => removeCustomStation(s.key)} aria-label={tr('Usuń: {name}', { name: s.label })}>
                      <Close width={14} height={14} />
                    </button>
                  )}
                </li>
              )
            })}
            <li>
              <button onClick={() => setAdding(true)} aria-label={tr('Dodaj własną muzykę z YouTube')}>
                <span className="focus-thumb focus-thumb--add">
                  <Plus />
                </span>
                <span className="focus-station-label">{tr('Własny link')}</span>
              </button>
            </li>
          </ul>

          {adding && (
            <form
              className="focus-add"
              onSubmit={(e) => {
                e.preventDefault()
                submitLink()
              }}
            >
              <input
                autoFocus
                value={link}
                onChange={(e) => {
                  setLink(e.target.value)
                  setLinkError(false)
                }}
                placeholder={tr('Wklej link do filmu lub playlisty YouTube')}
                aria-label={tr('Link YouTube')}
                aria-invalid={linkError}
              />
              <button type="submit" className="focus-chip">
                {tr('Dodaj')}
              </button>
              {linkError && <small role="alert">{tr('To nie wygląda na link YouTube.')}</small>}
            </form>
          )}

          {f.station && (
            <div
              className={`focus-player ${!f.open && f.peek ? 'focus-player--peek' : ''}`}
              style={!f.open && f.peek ? { top: f.peek.top, right: f.peek.right } : undefined}
              onMouseEnter={keepPeek}
              onMouseLeave={() => setPeek(null)}
            >
              <iframe
                ref={frame}
                key={f.station}
                src={src}
                title={tr('Odtwarzacz YouTube')}
                allow="autoplay; encrypted-media"
                onLoad={() => {
                  command('setVolume', [f.volume])
                  command(f.playing ? 'playVideo' : 'pauseVideo')
                }}
              />
              <div className="focus-player-cap">
                <Music width={14} height={14} /> {current?.label ?? tr('Muzyka')}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
