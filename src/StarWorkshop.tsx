import { useEffect, useMemo, useState } from 'react'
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
  { key: 'goal', label: 'Przybliża do celu' },
  { key: 'impact', label: 'Duży efekt' },
  { key: 'now', label: 'Nie może czekać' },
] as const
type QKey = (typeof QUESTIONS)[number]['key']
type Marks = Record<string, Partial<Record<QKey, boolean>>>

const STEPS = ['Cel tygodnia', 'Ocena zadań', 'Wybór']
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
    else if (next.size >= max) return toast(`Limit to ${max} — odznacz coś, żeby wybrać inne.`)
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
    toast(chosen?.size ? `North Star tygodnia ustawione (${chosen.size}).` : 'Ten tydzień nie ma North Star.')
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
      <div className="sheet ws" role="dialog" aria-modal="true" aria-label="Warsztat North Star" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>
            <Star filled width={18} height={18} className="ws-star" /> Ustal North Star
          </h2>
          <button className="iconbtn" onClick={onClose} aria-label="Zamknij">
            <Close />
          </button>
        </header>

        <ol className="ws-steps" aria-label="Kroki">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
              <b>{i < step ? <Check width={12} height={12} /> : i + 1}</b> {s}
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section className="ws-body">
            <h3>Co ma się udać w tym tygodniu?</h3>
            <p className="sheet-text">
              Wyobraź sobie piątek po południu. Co musi być zrobione, żeby ten tydzień był udany — nawet jeśli reszta się posypie?
            </p>
            <textarea
              className="input ws-goal"
              autoFocus
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="np. Oferta dla klienta wysłana i zaakceptowany plan wdrożenia"
              aria-label="Cel tygodnia"
            />
            <ul className="ws-hints">
              <li>Co najbardziej przesunie do przodu Twój główny projekt?</li>
              <li>Na co ktoś czeka i bez Ciebie nie ruszy?</li>
              <li>Czego odkładanie najdrożej Cię kosztuje?</li>
            </ul>
          </section>
        )}

        {step === 1 && (
          <section className="ws-body">
            <h3>Które zadania naprawdę do tego prowadzą?</h3>
            {goal.trim() && <p className="ws-goalline">Cel: {goal.trim()}</p>}
            <p className="sheet-text">Zaznacz przy zadaniach to, co jest prawdą. Im więcej zaznaczeń, tym mocniejszy kandydat.</p>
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
              <p className="ws-empty">W tym tygodniu nie ma jeszcze zadań — dopisz poniżej to, co prowadzi do celu.</p>
            )}
            <form
              className="ws-add"
              onSubmit={(e) => {
                e.preventDefault()
                addCandidate()
              }}
            >
              <Plus width={16} height={16} />
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Brakuje czegoś? Dopisz zadanie" aria-label="Nowe zadanie" />
              <button type="submit" className="btn btn--ghost" disabled={!draft.trim()}>
                Dodaj
              </button>
            </form>
          </section>
        )}

        {step === 2 && chosen && (
          <section className="ws-body">
            <h3>
              Twoje North Star <span className="ws-count">{chosen.size}/{max}</span>
            </h3>
            <p className="sheet-text">
              Zadania są ułożone od najmocniejszego. Zostaw tylko te, bez których tydzień się nie uda — maksymalnie {max}.
            </p>
            {ranked.length ? (
              <ul className="ws-list ws-list--pick">
                {ranked.map((t) => (
                  <li key={t.id}>
                    <button className="ws-pick" role="checkbox" aria-checked={chosen.has(t.id)} onClick={() => toggleChosen(t.id)}>
                      <span className="ws-box">{chosen.has(t.id) && <Star filled width={14} height={14} />}</span>
                      {row(t)}
                      <span className="ws-score" aria-label={`Ocena ${score(marks, t.id)} z 3`}>
                        {QUESTIONS.map((q, i) => (
                          <i key={q.key} className={i < score(marks, t.id) ? 'is-on' : ''} />
                        ))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ws-empty">Brak zadań do wyboru — wróć i dopisz kandydatów.</p>
            )}
          </section>
        )}

        <footer className="ws-foot">
          {step > 0 && (
            <button className="btn btn--ghost" onClick={() => setStep(step - 1)}>
              <ChevLeft width={16} height={16} /> Wstecz
            </button>
          )}
          {step < 2 ? (
            <button className="btn" onClick={() => go(step + 1)}>
              Dalej <ChevRight width={16} height={16} />
            </button>
          ) : (
            <button className="btn" onClick={finish}>
              <Star filled width={16} height={16} /> Ustaw North Star
            </button>
          )}
        </footer>
      </div>
    </div>
  )
}
