import { useEffect, useRef, useState } from 'react'
import { t as tr } from './i18n'
import { createPortal } from 'react-dom'
import { longDate, type ISODate } from './dates'
import { Close, Mic, Trash } from './icons'
import { addVoiceTasks } from './store'
import { startCapture, VOICE_MAX_SECONDS, type Capture, type VoiceResult, type VoiceTask } from './voice'

type Phase = 'starting' | 'recording' | 'working' | 'review' | 'error'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** Notatka głosowa: nagranie, a potem lista rozpoznanych zadań do poprawienia i zatwierdzenia. */
export function VoiceSheet({ day, onClose, onAdded }: { day: ISODate | null; onClose: () => void; onAdded?: (count: number) => void }) {
  const [phase, setPhase] = useState<Phase>('starting')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const [result, setResult] = useState<VoiceResult | null>(null)
  const [tasks, setTasks] = useState<VoiceTask[]>([])
  const rec = useRef<Capture | null>(null)
  const [heard, setHeard] = useState('')
  const [live, setLive] = useState(false)
  const alive = useRef(true)

  const begin = () => {
    setPhase('starting')
    setSeconds(0)
    setHeard('')
    startCapture((text) => alive.current && setHeard(text))
      .then((r) => {
        if (!alive.current) return r.cancel()
        rec.current = r
        setLive(r.live)
        setPhase('recording')
      })
      .catch(() => {
        if (!alive.current) return
        setError(tr('Brak dostępu do mikrofonu. Zezwól na niego w ustawieniach przeglądarki i spróbuj ponownie.'))
        setPhase('error')
      })
  }

  useEffect(() => {
    alive.current = true
    begin()
    return () => {
      alive.current = false
      rec.current?.cancel()
      rec.current = null
    }
    // nagrywanie rusza raz, przy otwarciu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const finish = async () => {
    const r = rec.current
    if (!r) return
    rec.current = null
    setPhase('working')
    try {
      const out = await r.finish(day)
      if (!alive.current) return
      setResult(out)
      setTasks(out.tasks)
      setPhase('review')
    } catch (e) {
      if (!alive.current) return
      setError(e instanceof Error ? e.message : tr('Nie udało się przetworzyć nagrania.'))
      setPhase('error')
    }
  }

  useEffect(() => {
    if (phase !== 'recording') return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [phase])
  useEffect(() => {
    if (phase === 'recording' && seconds >= VOICE_MAX_SECONDS) void finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, phase])

  const patch = (i: number, p: Partial<VoiceTask>) => setTasks((list) => list.map((t, k) => (k === i ? { ...t, ...p } : t)))
  const ready = tasks.filter((t) => t.title.trim())

  const add = () => {
    const added = addVoiceTasks(ready)
    if (added.length) onAdded?.(added.length)
    onClose()
  }

  return createPortal(
    <div className="sheet-backdrop" onClick={phase === 'review' ? undefined : onClose}>
      <div className="sheet voice" role="dialog" aria-modal="true" aria-label={tr('Notatka głosowa')} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>{phase === 'review' ? tr('Zadania z notatki') : tr('Notatka głosowa')}</h2>
          <button className="iconbtn" onClick={onClose} aria-label={tr('Zamknij')}>
            <Close />
          </button>
        </header>

        {(phase === 'starting' || phase === 'recording') && (
          <div className="voice-rec">
            <div className={`voice-pulse${phase === 'recording' ? ' is-on' : ''}`}>
              <Mic width={34} height={34} />
            </div>
            <p className="voice-time" aria-live="off">
              {clock(seconds)} <span>/ {clock(VOICE_MAX_SECONDS)}</span>
            </p>
            {heard && (
              <p className="voice-live" aria-live="polite">
                {heard}
              </p>
            )}
            <p className="sheet-text voice-hint" hidden={!!heard}>
              {tr('Powiedz, co masz do zrobienia - możesz podać kilka zadań naraz, z dniem, godziną i czasem trwania. Np. „Jutro o dziesiątej godzinny call z Anią o ofercie, a w piątek wysłać fakturę”.')}
            </p>
            <button className="btn voice-stop" onClick={() => void finish()} disabled={phase !== 'recording' || seconds < 1}>
              {tr('Gotowe')}
            </button>
          </div>
        )}

        {phase === 'working' && (
          <div className="voice-rec">
            <div className="voice-pulse is-busy">
              <Mic width={34} height={34} />
            </div>
            <p className="sheet-text voice-hint" role="status">
              {live ? tr('Układam zadania…') : tr('Przepisuję nagranie i układam zadania…')}
            </p>
          </div>
        )}

        {phase === 'error' && (
          <div className="voice-rec">
            <p className="sheet-text voice-hint" role="alert">
              {error}
            </p>
            <button className="btn voice-stop" onClick={begin}>
              {tr('Nagraj ponownie')}
            </button>
          </div>
        )}

        {phase === 'review' && result && (
          <>
            <details className="voice-transcript">
              <summary>{tr('Co usłyszałem')}</summary>
              <p>{result.transcript}</p>
            </details>
            {!result.smart && <p className="sheet-text voice-note">{tr('Notatka trafiła do jednego zadania - podziel ją lub popraw przed dodaniem.')}</p>}
            {result.problem && <p className="sheet-text voice-note">{result.problem}</p>}
            {tasks.length === 0 && <p className="sheet-text voice-note">{tr('W nagraniu nie znalazłem żadnego zadania.')}</p>}
            <ul className="voice-list">
              {tasks.map((t, i) => (
                <li key={i} className="voice-task">
                  <div className="voice-task-top">
                    <input className="voice-title" value={t.title} onChange={(e) => patch(i, { title: e.target.value })} placeholder={tr('Nazwa zadania')} aria-label={tr('Nazwa zadania')} />
                    <button className="iconbtn" onClick={() => setTasks((list) => list.filter((_, k) => k !== i))} aria-label={tr('Usuń to zadanie')}>
                      <Trash width={18} height={18} />
                    </button>
                  </div>
                  <div className="voice-fields">
                    <label>
                      <span>{tr('Dzień')}</span>
                      <input type="date" value={t.date ?? ''} onChange={(e) => patch(i, { date: e.target.value || null, time: e.target.value ? t.time : null })} />
                    </label>
                    <label>
                      <span>{tr('Godzina')}</span>
                      <input type="time" value={t.time ?? ''} disabled={!t.date} onChange={(e) => patch(i, { time: e.target.value || null })} />
                    </label>
                    <label>
                      <span>{tr('Minuty')}</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={1440}
                        step={5}
                        value={t.duration ?? ''}
                        placeholder="-"
                        onChange={(e) => {
                          const n = Math.round(Number(e.target.value))
                          patch(i, { duration: n > 0 && n <= 1440 ? n : null })
                        }}
                      />
                    </label>
                  </div>
                  <p className="voice-when">{t.date ? longDate(t.date) : tr('Później (bez terminu)')}</p>
                  <textarea className="voice-notes" value={t.notes} onChange={(e) => patch(i, { notes: e.target.value })} placeholder={tr('Opis (opcjonalnie)')} aria-label={tr('Opis zadania')} rows={t.notes ? 3 : 1} />
                </li>
              ))}
            </ul>
            <div className="voice-actions">
              <button className="btn btn--ghost" onClick={begin}>
                {tr('Nagraj ponownie')}
              </button>
              <button className="btn" onClick={add} disabled={!ready.length}>
                {ready.length === 1 ? tr('Dodaj zadanie') : tr('Dodaj zadania ({n})', { n: ready.length })}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
