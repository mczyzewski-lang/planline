import { useEffect, useState } from 'react'
import { toggleDone } from './actions'
import { addDays, dayMonth, today, weekDays, weekStart, weekdayShort, type ISODate } from './dates'
import { Check, Close, Star } from './icons'
import { setMainGoal, sortTasks, useStore, type Task } from './store'

interface Props {
  onClose: () => void
  onOpenTask: (id: string) => void
  /** otwiera wybór kluczowych zadań dla wskazanego tygodnia */
  onPlan: (week: ISODate) => void
}

const fmtBy = (d: ISODate) => new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${d}T12:00:00`))

/** Trzy pytania, z których Planline składa nazwę celu. */
function GoalForm({ initial, onDone, onCancel }: { initial: { text: string; by: ISODate | null } | null; onDone: () => void; onCancel?: () => void }) {
  const [result, setResult] = useState(initial?.text ?? '')
  const [measure, setMeasure] = useState('')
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
      <label>
        <span>1. Co chcesz osiągnąć?</span>
        <small>Wynik, nie czynność — „Uruchomić sprzedaż DUO”, nie „pracować nad DUO”.</small>
        <input className="input" value={result} onChange={(e) => setResult(e.target.value)} maxLength={140} placeholder="np. Uruchomić sprzedaż DUO" autoFocus />
      </label>
      <label>
        <span>2. Po czym poznasz, że się udało?</span>
        <small>Liczba albo fakt, który da się sprawdzić. Możesz pominąć.</small>
        <input className="input" value={measure} onChange={(e) => setMeasure(e.target.value)} maxLength={90} placeholder="np. 10 płacących klientów" />
      </label>
      <label>
        <span>3. Do kiedy?</span>
        <small>Termin trzyma cel w ryzach. Możesz pominąć.</small>
        <input className="input" type="date" value={by} min={today()} onChange={(e) => setBy(e.target.value)} />
      </label>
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
          {initial?.text ? 'Zapisz cel' : 'Ustaw North Star'}
        </button>
      </div>
    </form>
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
export function StarsSheet({ onClose, onOpenTask, onPlan }: Props) {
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
  for (let w = thisWeek; weeks.length < 4 || (w <= last && weeks.length < 12); w = addDays(w, 7)) weeks.push(w)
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
              <small>Mój główny cel</small>
              <strong>{goal.text}</strong>
              <span>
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
                <button key={w} role="row" className={`matrix-row ${w === picked ? 'is-picked' : ''}`} onClick={() => setPicked(w)} aria-pressed={w === picked}>
                  <span className="matrix-week">{w === thisWeek ? 'Ten tydz.' : dayMonth(w)}</span>
                  {weekDays(w).map((d) => {
                    const list = byDay.get(d) ?? []
                    const done = list.length > 0 && list.every((t) => t.done)
                    return (
                      <span key={d} role="gridcell" className={`matrix-cell ${list.length ? (done ? 'is-done' : 'is-on') : ''} ${d === now ? 'is-today' : ''} ${goal?.by === d ? 'is-goal' : ''}`} title={list.map((t) => t.title).join(', ')}>
                        {goal?.by === d ? <Star filled width={12} height={12} /> : done ? <Check width={12} height={12} /> : list.length > 1 ? list.length : ''}
                      </span>
                    )
                  })}
                </button>
              ))}
            </div>
            <p className="matrix-legend">
              <i className="matrix-cell is-on" /> do zrobienia <i className="matrix-cell is-done" /> zrobione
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

            <h3 className="starsheet-weekhead">
              {picked === thisWeek ? 'Ten tydzień' : `Tydzień od ${dayMonth(picked)}`}
              <small>limit {settings.maxNorthStars}</small>
            </h3>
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
              <p className="sheet-text">W tym tygodniu nie ma jeszcze zadań, które prowadzą do celu.</p>
            )}
            <button className="btn btn--ghost" onClick={() => onPlan(picked)}>
              {pickedTasks.length ? 'Zmień kluczowe zadania' : 'Wybierz kluczowe zadania'}
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
