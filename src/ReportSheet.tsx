import { useEffect, useMemo, useState } from 'react'
import { plural, t as tr } from './i18n'
import { addDays, dayMonth, fromISO, monthLabel, today, weekdayShort } from './dates'
import { ChevLeft, ChevRight, Close, Flame, Star } from './icons'
import { buildReport, periodOf, shiftPeriod, type Period, type Report } from './report'
import { useStore } from './store'

const tasksWord = (n: number) => plural(n, ['zadanie', 'zadania', 'zadań'], ['task', 'tasks'])

/** Werdykt jednym zdaniem - bez zawyżania: pusty okres to pusty okres. */
function verdict(r: Report, current: boolean): string {
  const week = r.kind === 'week'
  if (r.done === 0) return current ? (week ? tr('Tydzień czeka na pierwszy ruch') : tr('Miesiąc czeka na pierwszy ruch')) : week ? tr('Spokojny tydzień') : tr('Spokojny miesiąc')
  if (r.starsAll > 0 && r.starsDone === r.starsAll) return tr('Komplet gwiazdek!')
  if (r.record > 0 && r.done > r.record) return tr('Nowy rekord!')
  if (r.before > 0 && r.done > r.before) return tr('Idziesz w górę!')
  if (current) return week ? tr('Dobry tydzień w toku') : tr('Dobry miesiąc w toku')
  return tr('Dobra robota!')
}

/** Porównanie pełnym zdaniem. Trwającego okresu nie zestawiamy z zakończonym, dopóki nie jest lepszy. */
function compare(r: Report, current: boolean): string | null {
  const week = r.kind === 'week'
  const diff = r.done - r.before
  if (!r.before || !r.done) return null
  if (diff > 0) return week ? tr('O {n} więcej niż tydzień wcześniej', { n: diff }) : tr('O {n} więcej niż miesiąc wcześniej', { n: diff })
  if (current) return null
  if (diff === 0) return week ? tr('Tyle samo co tydzień wcześniej') : tr('Tyle samo co miesiąc wcześniej')
  return week ? tr('O {n} mniej niż tydzień wcześniej', { n: -diff }) : tr('O {n} mniej niż miesiąc wcześniej', { n: -diff })
}

/** Co dalej: jeden konkretny, prawdziwy cel. */
function nextStep(r: Report, current: boolean): string | null {
  const week = r.kind === 'week'
  const left = r.starsAll - r.starsDone
  if (!current) return r.record > 0 && r.done > r.record ? tr('To był Twój najlepszy wynik do tamtej pory. Wcześniejszy rekord: {n}.', { n: r.record }) : null
  if (left > 0)
    return week
      ? tr('Do kompletu gwiazdek: {left} z {all}. Zrób je do niedzieli, a tydzień wejdzie do serii.', { left, all: r.starsAll })
      : tr('Do kompletu gwiazdek w tym miesiącu: {left} z {all}.', { left, all: r.starsAll })
  if (week && r.starsAll === 0) return tr('Oznacz gwiazdką kluczowe zadania tygodnia. Zrobione wszystkie budują serię.')
  if (r.record > 0 && r.done > r.record) return tr('Pobiłeś swój rekord ({n}). Każde kolejne zadanie go podnosi.', { n: r.record })
  if (r.record > 0 && r.done > 0) return tr('Do Twojego rekordu ({record}) brakuje: {n}.', { record: r.record, n: r.record - r.done + 1 })
  return null
}

/** Liczba, która dolicza się od zera - mała nagroda przy każdym otwarciu. */
function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(to)
  useEffect(() => {
    if (to < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(to)
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 700)
      setN(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    setN(0)
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <>{n}</>
}

export function ReportSheet({ initial, at, onClose }: { initial: Period; at?: string; onClose: () => void }) {
  const { tasks } = useStore()
  const [kind, setKind] = useState<Period>(initial)
  const [from, setFrom] = useState(() => periodOf(initial, at ?? today())[0])
  const r = useMemo(() => buildReport(tasks, kind, from), [tasks, kind, from])
  const now = today()
  const current = periodOf(kind, now)[0] === r.from
  const week = kind === 'week'
  const complete = r.starsAll > 0 && r.starsDone === r.starsAll
  const cmp = compare(r, current)
  const next = nextStep(r, current)
  const peak = Math.max(1, ...r.cells.map((c) => c.done))
  // poniedziałek = 0: o tyle pól przesuwamy pierwszy dzień miesiąca w siatce
  const offset = (fromISO(r.from).getDay() + 6) % 7

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const pick = (k: Period) => {
    setKind(k)
    setFrom(periodOf(k, today())[0])
  }
  const label = week ? `${dayMonth(r.from)} - ${dayMonth(addDays(r.to, -1))}` : monthLabel(r.from)

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet report" role="dialog" aria-modal="true" aria-label={tr('Podsumowanie')} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>{tr('Podsumowanie')}</h2>
          <button className="iconbtn" onClick={onClose} aria-label={tr('Zamknij')}>
            <Close />
          </button>
        </header>
        <div className="report-seg" role="group" aria-label={tr('Okres')}>
          <button aria-pressed={week} onClick={() => pick('week')}>
            {tr('Tydzień')}
          </button>
          <button aria-pressed={!week} onClick={() => pick('month')}>
            {tr('Miesiąc')}
          </button>
        </div>
        <div className="report-nav">
          <button className="iconbtn" onClick={() => setFrom(shiftPeriod(kind, r.from, -1))} aria-label={tr('Wcześniejszy okres')}>
            <ChevLeft />
          </button>
          <strong>{current ? (week ? tr('Ten tydzień') : tr('Ten miesiąc')) : label}</strong>
          <button className="iconbtn" disabled={current} onClick={() => setFrom(shiftPeriod(kind, r.from, 1))} aria-label={tr('Późniejszy okres')}>
            <ChevRight />
          </button>
        </div>

        <div className="report-body" key={`${kind}${r.from}`}>
          <section className={`report-hero ${complete ? 'is-gold' : ''} ${r.done ? '' : 'is-empty'}`}>
            <strong className="report-verdict">{verdict(r, current)}</strong>
            <div className="report-big">
              <span className="report-count">
                <CountUp to={r.done} />
              </span>
              <span className="report-unit">
                {plural(r.done, ['zrobione', 'zrobione', 'zrobionych'], ['done', 'done'])}
                <br />
                {tasksWord(r.done)}
              </span>
            </div>
            {r.done === 0 ? <small>{current ? tr('Odhacz pierwsze zadanie, a licznik ruszy.') : tr('Nic tu nie odhaczono. Następny będzie Twój.')}</small> : cmp && <span className="report-diff">{cmp}</span>}
          </section>

          <div className="report-cards">
            <div className={`report-card report-card--star ${complete ? 'is-full' : ''}`}>
              <span className="report-card-label">{tr('Kluczowe zadania')}</span>
              <span className="report-card-value">
                <Star filled width={22} height={22} />
                {r.starsAll ? `${r.starsDone}/${r.starsAll}` : '0'}
              </span>
              {r.starsAll > 0 && r.starsAll <= 12 ? (
                <span className="report-pips" aria-hidden="true">
                  {Array.from({ length: r.starsAll }, (_, i) => (
                    <i key={i} className={i < r.starsDone ? 'is-on' : ''} />
                  ))}
                </span>
              ) : (
                r.starsAll > 0 && (
                  <span className="report-pips" aria-hidden="true">
                    <i className="is-on" style={{ flex: r.starsDone }} />
                    {r.starsDone < r.starsAll && <i style={{ flex: r.starsAll - r.starsDone }} />}
                  </span>
                )
              )}
              <small>{!r.starsAll ? tr('Brak gwiazdek w tym okresie') : complete ? tr('Komplet!') : tr('Zostało: {n}', { n: r.starsAll - r.starsDone })}</small>
            </div>
            <div className={`report-card report-card--streak ${r.streak ? 'is-full' : ''}`}>
              <span className="report-card-label">{tr('Seria')}</span>
              <span className="report-card-value">
                <Flame width={22} height={22} />
                {r.streak}
              </span>
              <small>
                {r.streak
                  ? plural(r.streak, ['tydzień z rzędu z kompletem gwiazdek', 'tygodnie z rzędu z kompletem gwiazdek', 'tygodni z rzędu z kompletem gwiazdek'], ['week in a row with every star done', 'weeks in a row with every star done'])
                  : tr('Zrób wszystkie gwiazdki tygodnia, żeby ją zacząć')}
              </small>
            </div>
          </div>

          <section className="report-days">
            <h3>
              {tr('Dzień po dniu')}
              <span>
                {r.activeDays} {plural(r.activeDays, ['aktywny dzień', 'aktywne dni', 'aktywnych dni'], ['active day', 'active days'])}
              </span>
            </h3>
            {week ? (
              <ol className="report-week">
                {r.cells.map((c) => (
                  <li key={c.date} className={`${c.done ? 'is-on' : ''} ${c.date === now ? 'is-today' : ''} ${c.date > now ? 'is-future' : ''} ${r.bestDay?.date === c.date && r.activeDays > 1 ? 'is-best' : ''}`}>
                    <span>{weekdayShort(c.date).slice(0, 2)}</span>
                    <b>
                      {c.done > 0 ? c.done : c.date > now ? '' : '·'}
                      {c.star && <Star filled width={13} height={13} />}
                    </b>
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="report-month" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <li key={i} className="report-month-head">
                    {weekdayShort(addDays('2026-12-14', i)).slice(0, 2)}
                  </li>
                ))}
                {r.cells.map((c, i) => (
                  <li key={c.date} style={i === 0 ? { gridColumnStart: offset + 1 } : undefined} className={`${c.done ? `is-on is-l${Math.min(3, Math.ceil((c.done / peak) * 3))}` : ''} ${c.date === now ? 'is-today' : ''} ${c.date > now ? 'is-future' : ''}`}>
                    {c.star ? <Star filled width={12} height={12} /> : Number(c.date.slice(8))}
                  </li>
                ))}
              </ol>
            )}
            {r.bestDay && r.activeDays > 1 && (
              <p className="report-best">{tr('Najmocniejszy dzień: {day} ({n})', { day: `${weekdayShort(r.bestDay.date)} ${dayMonth(r.bestDay.date)}`, n: `${r.bestDay.done} ${tasksWord(r.bestDay.done)}` })}</p>
            )}
          </section>

          {next && (
            <p className="report-next">
              <b>{current ? tr('Co dalej') : tr('Rekord')}</b>
              {next}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
