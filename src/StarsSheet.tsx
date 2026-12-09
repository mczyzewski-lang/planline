import { Fragment, useEffect, useRef, useState } from 'react'
import { toggleDone } from './actions'
import { Star3D } from './Board'
import { addDays, dayMonth, today, weekDays, weekStart, weekdayShort, type ISODate } from './dates'
import { Check, Close, Star } from './icons'
import { clearable } from './clearable'
import { setMainGoal, sortTasks, useStore, type Task } from './store'

interface Props {
  onClose: () => void
  onOpenTask: (id: string) => void
}

const fmtBy = (d: ISODate) =>
  new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${d}T12:00:00`))

/** Trzy pytania, z których Planline składa nazwę celu. */
export function GoalForm({ initial, onDone, onCancel, submitLabel, examples }: { initial: { text: string; by: ISODate | null } | null; onDone: () => void; onCancel?: () => void; submitLabel?: string; examples?: [string, string][] }) {
  // zapisany cel to „wynik — miara”; przy edycji rozdzielamy go z powrotem na dwa pola
  const [savedResult, ...savedMeasure] = (initial?.text ?? '').split(' — ')
  const [result, setResult] = useState(savedResult)
  const [measure, setMeasure] = useState(savedMeasure.join(' — '))
  const [by, setBy] = useState<ISODate | ''>(initial?.by ?? '')
  // „Uruchomić sprzedaż DUO — 10 płacących klientów”
  const text = [result.trim().replace(/[.\s]+$/, ''), measure.trim().replace(/[.\s]+$/, '')].filter(Boolean).join(' — ')
  return (
    <form
      className="goalform"
      onSubmit={(e) => {
        e.preventDefault()
        if (!text) return
        setMainGoal(text, by || null)
        onDone()
      }}
    >
      {examples && (
        <div className="goalform-examples">
          <span>Przykłady:</span>
          {examples.map(([r, m]) => (
            <button
              key={r}
              type="button"
              className="pill"
              onClick={() => {
                setResult(r)
                setMeasure(m)
              }}
            >
              {r}
            </button>
          ))}
        </div>
      )}
      <div className="goalform-card">
        <label>
          <span>
            <b>1</b> Co chcesz osiągnąć?
          </span>
          <input value={result} onChange={(e) => setResult(e.target.value)} maxLength={140} placeholder="np. Uruchomić sprzedaż DUO" enterKeyHint="next" />
        </label>
        <label>
          <span>
            <b>2</b> Po czym poznasz, że się udało? <i>opcjonalnie</i>
          </span>
          <input value={measure} onChange={(e) => setMeasure(e.target.value)} maxLength={90} placeholder="np. 10 płacących klientów" enterKeyHint="done" />
        </label>
        <label>
          <span>
            <b>3</b> Do kiedy? <i>opcjonalnie</i>
          </span>
          <input type="date" ref={clearable} className={by ? '' : 'is-empty'} value={by} min={today()} onChange={(e) => setBy(e.target.value)} />
        </label>
      </div>
      {text && (
        <p className="goalform-preview">
          <Star filled width={14} height={14} /> {text}
          {by ? ` · do ${fmtBy(by)}` : ''}
        </p>
      )}
      <div className="btn-row">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Anuluj
          </button>
        )}
        <button className="btn" disabled={!text}>
          {submitLabel ?? (initial?.text ? 'Zapisz cel' : 'Ustaw North Star')}
        </button>
      </div>
    </form>
  )
}

/** Gwiazda przy celu: co kilka sekund potrząsa się, odlatuje i wraca z innej strony. */
function GoalStar() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer: ReturnType<typeof setTimeout>
    let anim: Animation | undefined
    let alive = true
    const away = () => {
      const a = Math.random() * Math.PI * 2
      return `translate(${Math.cos(a) * 260}px, ${Math.sin(a) * 200}px)`
    }
    const run = async () => {
      try {
        anim = el.animate([0, -16, 14, -12, 10, -6, 0].map((r) => ({ transform: `rotate(${r}deg) scale(${r ? 1.12 : 1})` })), { duration: 650, easing: 'ease-in-out' })
        await anim.finished
        anim = el.animate([{ transform: 'none', opacity: 1 }, { transform: `${away()} scale(0.25) rotate(200deg)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.9, 0.4)', fill: 'forwards' })
        await anim.finished
        anim = el.animate(
          [
            { transform: `${away()} scale(3.2) rotate(-240deg)`, opacity: 0 },
            { opacity: 1, offset: 0.15 },
            { transform: 'scale(0.8)', opacity: 1, offset: 0.86 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 900, easing: 'cubic-bezier(0.25, 0.7, 0.3, 1)', fill: 'forwards' },
        )
        await anim.finished
        anim.cancel()
      } catch {
        return // przerwane przy zamknięciu arkusza
      }
      if (alive) timer = setTimeout(run, 4200)
    }
    timer = setTimeout(run, 1400)
    return () => {
      alive = false
      clearTimeout(timer)
      anim?.cancel()
    }
  }, [])
  return (
    <span ref={ref} className="starsheet-goal-star task-starmark" aria-hidden="true">
      <Star filled width={30} height={30} />
      <Star3D />
    </span>
  )
}

const ABOUT = (
  <>
    <p>
      <strong>North Star to jeden główny cel</strong>, który nadaje kierunek całemu planowi. Lista zadań zawsze będzie dłuższa niż tydzień — North Star mówi, które z nich naprawdę się liczą.
    </p>
    <p>
      Co tydzień wybierasz kilka <strong>kluczowych zadań</strong>, które przybliżają Cię do celu, i oznaczasz je gwiazdką. Jeśli zrobisz tylko je, tydzień był dobry. Reszta może poczekać.
    </p>
  </>
)

/** North Star: główny cel, wyjaśnienie idei i matryca kluczowych zadań, które do niego prowadzą. */
export function StarsSheet({ onClose, onOpenTask }: Props) {
  const { tasks, settings } = useStore()
  const goal = settings.mainGoal?.text ? settings.mainGoal : null
  const [editing, setEditing] = useState(false)
  const now = today()
  const thisWeek = weekStart(now)

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  // matryca: tygodnie (wiersze) × dni (kolumny); od bieżącego tygodnia do ostatniego z gwiazdką lub terminu celu
  const stars = tasks.filter((t) => t.northStar && t.date && t.date >= thisWeek)
  const last = [thisWeek, ...stars.map((t) => weekStart(t.date!)), ...(goal?.by && goal.by >= thisWeek ? [weekStart(goal.by)] : [])].sort().pop()!
  const weeks: ISODate[] = []
  for (let w = thisWeek; weeks.length < 4 || (w <= last && weeks.length < 160); w = addDays(w, 7)) weeks.push(w)
  const byDay = new Map<ISODate, Task[]>()
  for (const t of stars) byDay.set(t.date!, [...(byDay.get(t.date!) ?? []), t])
  const [picked, setPicked] = useState<ISODate>(thisWeek)
  const pickedTasks = sortTasks(stars.filter((t) => weekStart(t.date!) === picked)).sort((a, b) => a.date!.localeCompare(b.date!))
  const doneAll = stars.filter((t) => t.done).length

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet starsheet" role="dialog" aria-modal="true" aria-label="North Star" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>
            <Star filled width={20} height={20} /> North Star
          </h2>
          <button className="iconbtn" onClick={onClose} aria-label="Zamknij">
            <Close />
          </button>
        </header>

        {!goal || editing ? (
          <section className="sheet-section">
            {!goal && <div className="starsheet-about">{ABOUT}</div>}
            <h3>{goal ? 'Zmień główny cel' : 'Nazwij swój główny cel'}</h3>
            <GoalForm initial={goal} onDone={() => setEditing(false)} onCancel={goal ? () => setEditing(false) : undefined} />
            {goal && (
              <button
                className="proposal-link starsheet-clear"
                onClick={() => {
                  setMainGoal('', null)
                  setEditing(false)
                }}
              >
                Usuń cel
              </button>
            )}
          </section>
        ) : (
          <section className="sheet-section">
            <div className="starsheet-goal">
              <GoalStar />
              <small>Mój główny cel</small>
              <strong>{goal.text}</strong>
              <span className="starsheet-goal-by">
                {goal.by ? `do ${fmtBy(goal.by)}` : 'bez terminu'}
                <button className="proposal-link" onClick={() => setEditing(true)}>
                  Zmień
                </button>
              </span>
            </div>
            <details className="starsheet-about">
              <summary>Czym jest North Star?</summary>
              {ABOUT}
            </details>
          </section>
        )}

        {!editing && (
          <section className="sheet-section">
            <h3>
              Droga do celu
              <small>{stars.length ? `${doneAll}/${stars.length} kluczowych zadań zrobione` : 'kluczowe zadania tydzień po tygodniu'}</small>
            </h3>
            <div className="matrix" role="grid" aria-label="Kluczowe zadania w kolejnych tygodniach">
              <div className="matrix-row matrix-head" role="row">
                <span />
                {weekDays(thisWeek).map((d) => (
                  <span key={d} role="columnheader">
                    {weekdayShort(d).slice(0, 2)}
                  </span>
                ))}
              </div>
              {weeks.map((w) => (
                <Fragment key={w}>
                  <button role="row" className={`matrix-row ${w === picked ? 'is-picked' : ''}`} onClick={() => setPicked(w)} aria-pressed={w === picked}>
                    <span className="matrix-week">{w === thisWeek ? 'Ten tydz.' : dayMonth(w)}</span>
                    {weekDays(w).map((d) => {
                      const list = byDay.get(d) ?? []
                      const done = list.length > 0 && list.every((t) => t.done)
                      return (
                        <span
                          key={d}
                          role="gridcell"
                          className={`matrix-cell ${list.length ? 'has-stars' : ''} ${d === now ? 'is-today' : ''} ${goal?.by === d ? 'is-goal' : ''}`}
                          title={list.map((t) => t.title).join(', ')}
                        >
                          {goal?.by === d ? (
                            <Star filled width={12} height={12} />
                          ) : list.length > 3 ? (
                            <>
                              <Star filled width={11} height={11} className={done ? 'is-done' : ''} />
                              {list.length}
                            </>
                          ) : (
                            list.map((t) => <Star key={t.id} filled width={list.length > 2 ? 9 : 11} height={list.length > 2 ? 9 : 11} className={t.done ? 'is-done' : ''} />)
                          )}
                        </span>
                      )
                    })}
                  </button>
                  {w === picked && (
                    <div
                      className="matrix-open"
                      ref={(el) =>
                        el?.scrollIntoView({
                          block: 'nearest',
                          behavior: 'smooth',
                        })
                      }
                    >
                      {pickedTasks.length ? (
                        <ul className="starsheet-list">
                          {pickedTasks.map((t) => (
                            <li key={t.id} className={t.done ? 'is-done' : ''}>
                              <button className="task-check" role="checkbox" aria-checked={t.done} aria-label={`Ukończone: ${t.title}`} onClick={(e) => toggleDone(t, e.currentTarget)}>
                                <span>{t.done && <Check width={14} height={14} />}</span>
                              </button>
                              <button
                                className="starsheet-task"
                                onClick={() => {
                                  onClose()
                                  onOpenTask(t.id)
                                }}
                              >
                                <span>{t.title}</span>
                                <small>
                                  {weekdayShort(t.date!)} {dayMonth(t.date!)}
                                </small>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>Brak kluczowych zadań w tym tygodniu. Otwórz zadanie i oznacz je jako North Star.</p>
                      )}
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
            <p className="matrix-legend">
              <Star filled width={12} height={12} /> do zrobienia <Star filled width={12} height={12} className="is-done" /> zrobione
              {goal?.by && (
                <>
                  {' '}
                  <i className="matrix-cell is-goal">
                    <Star filled width={10} height={10} />
                  </i>{' '}
                  termin celu
                </>
              )}
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
