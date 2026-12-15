import { Fragment, useEffect, useRef, useState } from 'react'
import { plural, locale, t as tr } from './i18n'
import { toggleDone } from './actions'
import { Star3D } from './Board'
import { addDays, dayMonth, today, weekDays, weekStart, weekdayShort, type ISODate } from './dates'
import { Check, Close, Flame, Star } from './icons'
import { starStreak } from './report'
import { clearable } from './clearable'
import { addTask, moveTask, setMainGoal, sortTasks, starLimitReached, useStore, type Task } from './store'

interface Props {
  onClose: () => void
  onOpenTask: (id: string) => void
  onReport: (kind: 'week' | 'month') => void
}

const fmtBy = (d: ISODate) =>
  new Intl.DateTimeFormat(locale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${d}T12:00:00`))

/** Trzy pytania, z których Planline składa nazwę celu. */
export function GoalForm({ initial, onDone, onCancel, submitLabel, examples }: { initial: { text: string; by: ISODate | null } | null; onDone: () => void; onCancel?: () => void; submitLabel?: string; examples?: [string, string][] }) {
  // zapisany cel to „wynik - miara”; przy edycji rozdzielamy go z powrotem na dwa pola
  const [savedResult, ...savedMeasure] = (initial?.text ?? '').split(' - ')
  const [result, setResult] = useState(savedResult)
  const [measure, setMeasure] = useState(savedMeasure.join(' - '))
  const [by, setBy] = useState<ISODate | ''>(initial?.by ?? '')
  // „Uruchomić sprzedaż DUO - 10 płacących klientów”
  const text = [result.trim().replace(/[.\s]+$/, ''), measure.trim().replace(/[.\s]+$/, '')].filter(Boolean).join(' - ')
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
          <span>{tr('Przykłady:')}</span>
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
            <b>1</b> {tr('Co chcesz osiągnąć?')}
          </span>
          <input value={result} onChange={(e) => setResult(e.target.value)} maxLength={140} placeholder={tr('np. Uruchomić sprzedaż DUO')} enterKeyHint="next" />
        </label>
        <label>
          <span>
            <b>2</b> {tr('Po czym poznasz, że się udało?')} <i>{tr('opcjonalnie')}</i>
          </span>
          <input value={measure} onChange={(e) => setMeasure(e.target.value)} maxLength={90} placeholder={tr('np. 10 płacących klientów')} enterKeyHint="done" />
        </label>
        <label>
          <span>
            <b>3</b> {tr('Do kiedy?')} <i>{tr('opcjonalnie')}</i>
          </span>
          <input type="date" ref={clearable} className={by ? '' : 'is-empty'} value={by} min={today()} onChange={(e) => setBy(e.target.value)} />
        </label>
      </div>
      {text && (
        <p className="goalform-preview">
          <Star filled width={14} height={14} /> {text}
          {by ? ` · ${tr('do {date}', { date: fmtBy(by) })}` : ''}
        </p>
      )}
      <div className="btn-row">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            {tr('Anuluj')}
          </button>
        )}
        <button className="btn" disabled={!text}>
          {submitLabel ?? (initial?.text ? tr('Zapisz cel') : tr('Ustaw North Star'))}
        </button>
      </div>
    </form>
  )
}

/** Gwiazda przy celu: zostaje na miejscu i co kilka sekund lekko się potrząsa. */
function GoalStar() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let anim: Animation | undefined
    const shake = () => {
      anim = el.animate([0, -16, 14, -12, 10, -6, 0].map((r) => ({ transform: `rotate(${r}deg) scale(${r ? 1.12 : 1})` })), { duration: 650, easing: 'ease-in-out' })
    }
    const first = setTimeout(shake, 1400)
    const loop = setInterval(shake, 5000)
    return () => {
      clearTimeout(first)
      clearInterval(loop)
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

/** Dopisanie kluczowego zadania do tygodnia: ląduje w poniedziałek (w bieżącym tygodniu - dziś), dzień zmienia się kliknięciem w datę. */
function WeekAdd({ week, limit }: { week: ISODate; limit: number }) {
  const [title, setTitle] = useState('')
  const [full, setFull] = useState(false)
  const date = week < today() ? today() : week
  return (
    <form
      className="starsheet-add"
      onSubmit={(e) => {
        e.preventDefault()
        const text = title.trim().replace(/^\*+\s*/, '')
        if (!text) return
        if (starLimitReached(date)) return setFull(true)
        addTask(`* ${text}`, date)
        setTitle('')
      }}
    >
      <Star filled width={16} height={16} />
      <input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value)
          setFull(false)
        }}
        onFocus={(e) => {
          // klawiatura wysuwa się chwilę po dotknięciu pola - pilnujemy, żeby pole zostało nad nią
          const el = e.currentTarget
          const show = () => document.activeElement === el && el.scrollIntoView({ block: 'center', behavior: 'smooth' })
          const vv = window.visualViewport
          vv?.addEventListener('resize', show)
          el.addEventListener('blur', () => vv?.removeEventListener('resize', show), { once: true })
          setTimeout(show, 350)
        }}
        placeholder={tr('Dodaj kluczowe zadanie na ten tydzień')}
        aria-label={tr('Nowe kluczowe zadanie')}
        enterKeyHint="done"
        maxLength={200}
      />
      {title.trim() && <button className="starsheet-add-go">{tr('Dodaj')}</button>}
      {full && <small role="alert">{tr('Ten tydzień ma już {limit} kluczowe zadania. Zdejmij gwiazdkę z innego albo zmień limit w Ustawieniach.', { limit })}</small>}
    </form>
  )
}

const ABOUT = (
  <>
    <p>
      <strong>{tr('North Star to jeden główny cel')}</strong>
      {tr(', który nadaje kierunek całemu planowi. Lista zadań zawsze będzie dłuższa niż tydzień - North Star mówi, które z nich naprawdę się liczą.')}
    </p>
    <p>
      {tr('Co tydzień wybierasz kilka')} <strong>{tr('kluczowych zadań')}</strong>
      {tr(', które przybliżają Cię do celu, i oznaczasz je gwiazdką. Jeśli zrobisz tylko je, tydzień był dobry. Reszta może poczekać.')}
    </p>
  </>
)

/** North Star: główny cel, wyjaśnienie idei i matryca kluczowych zadań, które do niego prowadzą. */
export function StarsSheet({ onClose, onOpenTask, onReport }: Props) {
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
  // droga do celu zaczyna się od pierwszego tygodnia z kluczowym zadaniem - widać, co już za nami
  const stars = tasks.filter((t) => t.northStar && t.date)
  const first = [thisWeek, ...stars.map((t) => weekStart(t.date!))].sort()[0]
  const past: ISODate[] = []
  for (let w = first; w < thisWeek && past.length < 104; w = addDays(w, 7)) past.push(w)
  const [allPast, setAllPast] = useState(false)
  const streak = starStreak(tasks, now)
  const shownPast = allPast ? past : past.slice(-3)
  const last = [thisWeek, ...stars.map((t) => weekStart(t.date!)), ...(goal?.by && goal.by >= thisWeek ? [weekStart(goal.by)] : [])].sort().pop()!
  const weeks: ISODate[] = []
  for (let w = thisWeek; weeks.length < 4 || (w <= last && weeks.length < 160); w = addDays(w, 7)) weeks.push(w)
  const rows = [...shownPast, ...weeks]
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
          <button className="iconbtn" onClick={onClose} aria-label={tr('Zamknij')}>
            <Close />
          </button>
        </header>

        {!goal || editing ? (
          <section className="sheet-section">
            {!goal && <div className="starsheet-about">{ABOUT}</div>}
            <h3>{goal ? tr('Zmień główny cel') : tr('Nazwij swój główny cel')}</h3>
            <GoalForm initial={goal} onDone={() => setEditing(false)} onCancel={goal ? () => setEditing(false) : undefined} />
            {goal && (
              <button
                className="proposal-link starsheet-clear"
                onClick={() => {
                  setMainGoal('', null)
                  setEditing(false)
                }}
              >
                {tr('Usuń cel')}
              </button>
            )}
          </section>
        ) : (
          <section className="sheet-section">
            <div className="starsheet-goal">
              <GoalStar />
              <small>{tr('Mój główny cel')}</small>
              <strong>{goal.text}</strong>
              <span className="starsheet-goal-by">
                {goal.by ? tr('do {date}', { date: fmtBy(goal.by) }) : tr('bez terminu')}
                <button className="proposal-link" onClick={() => setEditing(true)}>
                  {tr('Zmień')}
                </button>
              </span>
            </div>
            <details className="starsheet-about">
              <summary>{tr('Czym jest North Star?')}</summary>
              {ABOUT}
            </details>
          </section>
        )}

        {!editing && (
          <section className="sheet-section">
            <h3>
              {tr('Droga do celu')}
              <small>{stars.length ? tr('{done}/{all} kluczowych zadań zrobione', { done: doneAll, all: stars.length }) : tr('kluczowe zadania tydzień po tygodniu')}</small>
            </h3>
            <section className={`streak ${streak.current ? 'is-on' : ''}`}>
              <span className="streak-label">{tr('Seria')}</span>
              <div className="streak-big">
                <Flame width={40} height={40} />
                <b>{streak.current}</b>
                <span>
                  {plural(streak.current, ['tydzień', 'tygodnie', 'tygodni'], ['week', 'weeks'])}
                  <br />
                  {tr('z rzędu')}
                </span>
              </div>
              <p>
                {streak.thisWeek === 'done'
                  ? tr('Ten tydzień jest domknięty. Tak trzymaj!')
                  : streak.thisWeek === 'pending'
                    ? tr('Zostało {left} z {all} kluczowych zadań, żeby domknąć ten tydzień.', { left: streak.left, all: streak.all })
                    : tr('Dodaj kluczowe zadania na ten tydzień i zrób je wszystkie.')}
              </p>
              <ol className="streak-weeks">
                {streak.weeks.map((w, i) => (
                  <li key={w.from} className={`is-${w.state} ${i === streak.weeks.length - 1 ? 'is-now' : ''}`}>
                    <b>{w.state === 'done' ? <Check width={14} height={14} /> : w.state === 'missed' ? '×' : ''}</b>
                    <span>{i === streak.weeks.length - 1 ? tr('teraz') : `${Number(w.from.slice(8))}.${w.from.slice(5, 7)}`}</span>
                  </li>
                ))}
              </ol>
              {streak.best > streak.current && <small className="streak-best">{tr('Rekord: {n} tyg.', { n: streak.best })}</small>}
            </section>
            {/* wklęsły cień dla zielonej (zrobionej) gwiazdki */}
            <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
              <filter id="star-inset" x="-20%" y="-20%" width="140%" height="140%">
                <feOffset in="SourceAlpha" dy="1.2" />
                <feGaussianBlur stdDeviation="0.7" result="blur" />
                <feComposite in="SourceAlpha" in2="blur" operator="out" result="edge" />
                <feFlood floodColor="#064e2b" floodOpacity="0.75" />
                <feComposite in2="edge" operator="in" result="shade" />
                <feMerge>
                  <feMergeNode in="SourceGraphic" />
                  <feMergeNode in="shade" />
                </feMerge>
              </filter>
            </svg>
            <div className="matrix" role="grid" aria-label={tr('Kluczowe zadania w kolejnych tygodniach')}>
              <div className="matrix-row matrix-head" role="row">
                <span />
                {weekDays(thisWeek).map((d) => (
                  <span key={d} role="columnheader">
                    {weekdayShort(d).slice(0, 2)}
                  </span>
                ))}
              </div>
              {past.length > shownPast.length && (
                <button className="matrix-more" onClick={() => setAllPast(true)}>
                  {tr('Pokaż wcześniejsze tygodnie ({n})', { n: past.length - shownPast.length })}
                </button>
              )}
              {rows.map((w) => (
                <Fragment key={w}>
                  <button role="row" className={`matrix-row ${w === picked ? 'is-picked' : ''} ${w < thisWeek ? 'is-past' : ''}`} onClick={() => setPicked(w)} aria-pressed={w === picked}>
                    <span className="matrix-week">{w === thisWeek ? tr('Ten tydz.') : dayMonth(w)}</span>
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
                              <button className="task-check" role="checkbox" aria-checked={t.done} aria-label={tr('Ukończone: {title}', { title: t.title })} onClick={(e) => toggleDone(t, e.currentTarget)}>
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
                              </button>
                              <label className="starsheet-date" title={tr('Zmień dzień')}>
                                {weekdayShort(t.date!)} {dayMonth(t.date!)}
                                <input type="date" value={t.date!} min={now} onChange={(e) => e.target.value && moveTask(t.id, e.target.value)} aria-label={tr('Dzień zadania: {title}', { title: t.title })} />
                              </label>
                              <Star filled width={18} height={18} className="starsheet-star" aria-hidden="true" />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>{w < thisWeek ? tr('W tym tygodniu nie było kluczowych zadań.') : tr('Brak kluczowych zadań w tym tygodniu. Dopisz je poniżej.')}</p>
                      )}
                      {w >= thisWeek && <WeekAdd key={w} week={w} limit={settings.maxNorthStars} />}
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
            <div className="btn-row report-entry">
              <button className="btn btn--ghost" onClick={() => onReport('week')}>
                {tr('Podsumowanie tygodnia')}
              </button>
              <button className="btn btn--ghost" onClick={() => onReport('month')}>
                {tr('Podsumowanie miesiąca')}
              </button>
            </div>
            <p className="matrix-legend">
              <Star filled width={12} height={12} /> {tr('do zrobienia')} <Star filled width={12} height={12} className="is-done" /> {tr('zrobione')}
              {goal?.by && (
                <>
                  {' '}
                  <i className="matrix-cell is-goal">
                    <Star filled width={10} height={10} />
                  </i>{' '}
                  {tr('termin celu')}
                </>
              )}
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
