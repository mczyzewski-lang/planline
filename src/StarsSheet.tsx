import { useEffect, useState } from 'react'
import { toggleDone } from './actions'
import { addDays, dayMonth, weekStart, weekdayShort, type ISODate } from './dates'
import { Check, Close, Star } from './icons'
import { setWeekGoal, sortTasks, useStore, type Task } from './store'

/** Wszystkie North Star od wskazanego tygodnia: X = ten tydzień, Y = razem z kolejnymi. */
export function starsFrom(tasks: Task[], week: ISODate) {
  const end = addDays(week, 7)
  const all = sortTasks(tasks.filter((t) => t.northStar && t.date && t.date >= week)).sort((a, b) => a.date!.localeCompare(b.date!))
  return { week: all.filter((t) => t.date! < end), later: all.filter((t) => t.date! >= end), all }
}

interface Props {
  week: ISODate
  onClose: () => void
  onOpenTask: (id: string) => void
  onPlan: () => void
}

/** Punkty skupienia: cel tygodnia, North Star tego tygodnia i kolejnych — z datą po prawej. */
export function StarsSheet({ week, onClose, onOpenTask, onPlan }: Props) {
  const { tasks, settings } = useStore()
  const stars = starsFrom(tasks, week)
  const [goal, setGoal] = useState(settings.weekGoals[week] ?? '')

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const row = (t: Task) => (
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
          {t.time ? ` · ${t.time}` : ''}
        </small>
      </button>
    </li>
  )

  // kolejne tygodnie grupujemy po poniedziałku
  const groups = new Map<ISODate, Task[]>()
  for (const t of stars.later) groups.set(weekStart(t.date!), [...(groups.get(weekStart(t.date!)) ?? []), t])
  const done = stars.week.filter((t) => t.done).length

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

        <section className="sheet-section">
          <h3>Mój cel na ten tydzień</h3>
          <textarea
            className="input starsheet-goal"
            rows={2}
            maxLength={200}
            value={goal}
            placeholder="Opcjonalnie: jedno zdanie, po czym poznasz dobry tydzień"
            onChange={(e) => setGoal(e.target.value.replace(/\n/g, ' '))}
            onBlur={() => goal.trim() !== (settings.weekGoals[week] ?? '') && setWeekGoal(week, goal)}
          />
        </section>

        <section className="sheet-section">
          <h3>
            Ten tydzień
            <small>
              {stars.week.length ? `${done}/${stars.week.length} zrobione · ` : ''}limit {settings.maxNorthStars}
            </small>
          </h3>
          {stars.week.length ? <ul className="starsheet-list">{stars.week.map(row)}</ul> : <p className="sheet-text">Nie masz jeszcze kluczowych zadań na ten tydzień.</p>}
          <button className="btn btn--ghost" onClick={onPlan}>
            {stars.week.length ? 'Zmień wybór' : 'Ustal North Star'}
          </button>
        </section>

        {[...groups].map(([start, list]) => (
          <section className="sheet-section" key={start}>
            <h3>
              Tydzień od {dayMonth(start)}
              <small>{list.length}</small>
            </h3>
            <ul className="starsheet-list">{list.map(row)}</ul>
          </section>
        ))}
      </div>
    </div>
  )
}
