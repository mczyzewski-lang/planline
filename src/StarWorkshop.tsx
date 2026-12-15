import { useEffect, useMemo, useState } from 'react'
import { t as tr } from './i18n'
import { addDays, today, weekStart, weekdayShort, type ISODate } from './dates'
import { Check, ChevLeft, ChevRight, Close, Plus, Star } from './icons'
import { addTask, setWeekGoal, setWeekStars, useStore, type Task } from './store'

interface Props {
  week: ISODate
  onClose: () => void
  toast: (msg: string) => void
}

/** Trzy pytania, które odróżniają zadanie kluczowe od zwykłego. */
const QUESTIONS = [
  { key: 'goal', label: tr('Przybliża do celu') },
  { key: 'impact', label: tr('Duży efekt') },
  { key: 'now', label: tr('Nie może czekać') },
] as const
type QKey = (typeof QUESTIONS)[number]['key']
type Marks = Record<string, Partial<Record<QKey, boolean>>>

const STEPS = [tr('Cel tygodnia'), tr('Ocena zadań'), tr('Wybór')]
const score = (m: Marks, id: string) => QUESTIONS.filter((q) => m[id]?.[q.key]).length

/** Warsztat: od celu tygodnia, przez ocenę zadań, do wyboru North Star. */
export function StarWorkshop({ week, onClose, toast }: Props) {
  const { tasks, settings } = useStore()
  const max = settings.maxNorthStars
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState(settings.weekGoals[week] ?? '')
  const [marks, setMarks] = useState<Marks>({})
  const [chosen, setChosen] = useState<Set<string> | null>(null)
  const [draft, setDraft] = useState('')

  const end = addDays(week, 7)
  const candidates = useMemo(
    () =>
      tasks
        .filter((t) => t.date && t.date >= week && t.date < end && (!t.done || t.northStar))
        .sort((a, b) => a.date!.localeCompare(b.date!) || a.order - b.order),
    [tasks, week, end],
  )
  const ranked = useMemo(
    () => [...candidates].sort((a, b) => score(marks, b.id) - score(marks, a.id) || Number(b.northStar) - Number(a.northStar)),
    [candidates, marks],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const go = (next: number) => {
    if (next === 2) {
      // propozycja: najwyżej ocenione; bez żadnych ocen zostają dotychczasowe North Star
      const rated = ranked.filter((t) => score(marks, t.id) > 0)
      const base = rated.length ? rated : ranked.filter((t) => t.northStar)
      setChosen(new Set(base.slice(0, max).map((t) => t.id)))
    }
    setStep(next)
  }

  const toggleMark = (id: string, key: QKey) => setMarks((m) => ({ ...m, [id]: { ...m[id], [key]: !m[id]?.[key] } }))

  const toggleChosen = (id: string) => {
    const next = new Set(chosen)
    if (next.has(id)) next.delete(id)
    else if (next.size >= max) return toast(tr('Limit to {max} - odznacz coś, żeby wybrać inne.', { max }))
    else next.add(id)
    setChosen(next)
  }

  const addCandidate = () => {
    if (!draft.trim()) return
    const now = today()
    addTask(draft, weekStart(now) === week ? now : week)
    setDraft('')
  }

  const finish = () => {
    setWeekGoal(week, goal)
    setWeekStars(week, chosen ?? new Set())
    toast(chosen?.size ? tr('North Star tygodnia ustawione ({n}).', { n: chosen.size }) : tr('Ten tydzień nie ma North Star.'))
    onClose()
  }

  const row = (t: Task) => (
    <>
      <small>{weekdayShort(t.date!)}</small>
      <span className="ws-title">{t.title}</span>
    </>
  )

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet ws" role="dialog" aria-modal="true" aria-label={tr('Warsztat North Star')} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>
            <Star filled width={18} height={18} className="ws-star" /> {tr('Ustal North Star')}
          </h2>
          <button className="iconbtn" onClick={onClose} aria-label={tr('Zamknij')}>
            <Close />
          </button>
        </header>

        <ol className="ws-steps" aria-label={tr('Kroki')}>
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
              <b>{i < step ? <Check width={12} height={12} /> : i + 1}</b> {s}
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section className="ws-body">
            <h3>{tr('Co ma się udać w tym tygodniu?')}</h3>
            <p className="sheet-text">
              {tr('Wyobraź sobie piątek po południu. Co musi być zrobione, żeby ten tydzień był udany - nawet jeśli reszta się posypie?')}
            </p>
            <textarea
              className="input ws-goal"
              autoFocus
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={tr('np. Oferta dla klienta wysłana i zaakceptowany plan wdrożenia')}
              aria-label={tr('Cel tygodnia')}
            />
            <ul className="ws-hints">
              <li>{tr('Co najbardziej przesunie do przodu Twój główny projekt?')}</li>
              <li>{tr('Na co ktoś czeka i bez Ciebie nie ruszy?')}</li>
              <li>{tr('Czego odkładanie najdrożej Cię kosztuje?')}</li>
            </ul>
          </section>
        )}

        {step === 1 && (
          <section className="ws-body">
            <h3>{tr('Które zadania naprawdę do tego prowadzą?')}</h3>
            {goal.trim() && <p className="ws-goalline">{tr('Cel:')} {goal.trim()}</p>}
            <p className="sheet-text">{tr('Zaznacz przy zadaniach to, co jest prawdą. Im więcej zaznaczeń, tym mocniejszy kandydat.')}</p>
            {candidates.length ? (
              <ul className="ws-list">
                {candidates.map((t) => (
                  <li key={t.id}>
                    <div className="ws-row">{row(t)}</div>
                    <div className="ws-marks">
                      {QUESTIONS.map((q) => (
                        <button key={q.key} aria-pressed={!!marks[t.id]?.[q.key]} onClick={() => toggleMark(t.id, q.key)}>
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ws-empty">{tr('W tym tygodniu nie ma jeszcze zadań - dopisz poniżej to, co prowadzi do celu.')}</p>
            )}
            <form
              className="ws-add"
              onSubmit={(e) => {
                e.preventDefault()
                addCandidate()
              }}
            >
              <Plus width={16} height={16} />
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={tr('Brakuje czegoś? Dopisz zadanie')} aria-label={tr('Nowe zadanie')} />
              <button type="submit" className="btn btn--ghost" disabled={!draft.trim()}>
                {tr('Dodaj')}
              </button>
            </form>
          </section>
        )}

        {step === 2 && chosen && (
          <section className="ws-body">
            <h3>
              {tr('Twoje North Star')} <span className="ws-count">{chosen.size}/{max}</span>
            </h3>
            <p className="sheet-text">
              {tr('Zadania są ułożone od najmocniejszego. Zostaw tylko te, bez których tydzień się nie uda - maksymalnie {max}.', { max })}
            </p>
            {ranked.length ? (
              <ul className="ws-list ws-list--pick">
                {ranked.map((t) => (
                  <li key={t.id}>
                    <button className="ws-pick" role="checkbox" aria-checked={chosen.has(t.id)} onClick={() => toggleChosen(t.id)}>
                      <span className="ws-box">{chosen.has(t.id) && <Star filled width={14} height={14} />}</span>
                      {row(t)}
                      <span className="ws-score" aria-label={tr('Ocena {n} z 3', { n: score(marks, t.id) })}>
                        {QUESTIONS.map((q, i) => (
                          <i key={q.key} className={i < score(marks, t.id) ? 'is-on' : ''} />
                        ))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ws-empty">{tr('Brak zadań do wyboru - wróć i dopisz kandydatów.')}</p>
            )}
          </section>
        )}

        <footer className="ws-foot">
          {step > 0 && (
            <button className="btn btn--ghost" onClick={() => setStep(step - 1)}>
              <ChevLeft width={16} height={16} /> {tr('Wstecz')}
            </button>
          )}
          {step < 2 ? (
            <button className="btn" onClick={() => go(step + 1)}>
              {tr('Dalej')} <ChevRight width={16} height={16} />
            </button>
          ) : (
            <button className="btn" onClick={finish}>
              <Star filled width={16} height={16} /> {tr('Ustaw North Star')}
            </button>
          )}
        </footer>
      </div>
    </div>
  )
}
