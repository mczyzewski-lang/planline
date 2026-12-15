import { useEffect, useMemo, useState } from 'react'
import { plural, t as tr } from './i18n'
import { addDays, dayMonth, monthLabel, today, weekdayShort } from './dates'
import { ChevLeft, ChevRight, Close, Star } from './icons'
import { buildReport, periodOf, shiftPeriod, type Period, type Report } from './report'
import { useStore } from './store'

/** Nagłówek dobrany do wyniku - bez zawyżania: pusty okres to pusty okres. */
function headline(r: Report, current: boolean): [string, string] {
  const week = r.kind === 'week'
  if (r.done === 0) return current ? [week ? tr('Tydzień dopiero się rozkręca') : tr('Miesiąc dopiero się rozkręca'), tr('Odhacz pierwsze zadanie, a pojawi się tutaj.')] : [week ? tr('Spokojny tydzień') : tr('Spokojny miesiąc'), tr('Nic tu nie odhaczono. Następny będzie Twój.')]
  if (r.starsAll > 0 && r.starsDone === r.starsAll) return [tr('Komplet gwiazdek!'), week ? tr('Wszystkie kluczowe zadania tygodnia zrobione.') : tr('Wszystkie kluczowe zadania miesiąca zrobione.')]
  if (r.before > 0 && r.done > r.before) return [tr('Lepiej niż poprzednio'), week ? tr('Zrobiłeś więcej niż tydzień wcześniej.') : tr('Zrobiłeś więcej niż miesiąc wcześniej.')]
  return [tr('Dobra robota'), week ? tr('Tak wyglądał Twój tydzień.') : tr('Tak wyglądał Twój miesiąc.')]
}

export function ReportSheet({ initial, at, onClose }: { initial: Period; at?: string; onClose: () => void }) {
  const { tasks } = useStore()
  const [kind, setKind] = useState<Period>(initial)
  const [from, setFrom] = useState(() => periodOf(initial, at ?? today())[0])
  const r = useMemo(() => buildReport(tasks, kind, from), [tasks, kind, from])
  const current = periodOf(kind, today())[0] === r.from
  const [title, sub] = headline(r, current)
  const max = Math.max(1, ...r.bars.map((b) => b.done))
  const diff = r.done - r.before

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const pick = (k: Period) => {
    setKind(k)
    setFrom(periodOf(k, today())[0])
  }
  const label = kind === 'week' ? `${dayMonth(r.from)} - ${dayMonth(addDays(r.to, -1))}` : monthLabel(r.from)

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet report" role="dialog" aria-modal="true" aria-label={tr('Podsumowanie')} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>{tr('Podsumowanie')}</h2>
          <button className="iconbtn" onClick={onClose} aria-label={tr('Zamknij')}>
            <Close />
          </button>
        </header>
        <div className="btn-row report-tabs" role="group" aria-label={tr('Okres')}>
          <button className={kind === 'week' ? 'btn' : 'btn btn--ghost'} aria-pressed={kind === 'week'} onClick={() => pick('week')}>
            {tr('Tydzień')}
          </button>
          <button className={kind === 'month' ? 'btn' : 'btn btn--ghost'} aria-pressed={kind === 'month'} onClick={() => pick('month')}>
            {tr('Miesiąc')}
          </button>
        </div>
        <div className="report-nav">
          <button className="iconbtn" onClick={() => setFrom(shiftPeriod(kind, r.from, -1))} aria-label={tr('Wcześniejszy okres')}>
            <ChevLeft />
          </button>
          <strong>{current ? (kind === 'week' ? tr('Ten tydzień') : tr('Ten miesiąc')) : label}</strong>
          <button className="iconbtn" disabled={current} onClick={() => setFrom(shiftPeriod(kind, r.from, 1))} aria-label={tr('Późniejszy okres')}>
            <ChevRight />
          </button>
        </div>

        <section className="report-hero" key={`${kind}${r.from}`}>
          <span className="report-count">{r.done}</span>
          <span className="report-unit">{plural(r.done, ['zrobione zadanie', 'zrobione zadania', 'zrobionych zadań'], ['task done', 'tasks done'])}</span>
          <strong>{title}</strong>
          <small>{sub}</small>
          {r.before > 0 && diff !== 0 && (
            <span className={`report-diff ${diff > 0 ? 'is-up' : ''}`}>
              {diff > 0 ? '▲' : '▼'} {Math.abs(diff)} {kind === 'week' ? tr('wobec tygodnia wcześniej') : tr('wobec miesiąca wcześniej')}
            </span>
          )}
        </section>

        <div className="report-bars" aria-hidden="true">
          {r.bars.map((b) => (
            <div key={b.from} className={`report-bar ${r.bestDay && kind === 'week' && b.from === r.bestDay.date ? 'is-best' : ''}`}>
              <i style={{ height: `${Math.round((b.done / max) * 100)}%` }}>{b.done > 0 && <em>{b.done}</em>}</i>
              <span>{kind === 'week' ? weekdayShort(b.from).slice(0, 2) : dayMonth(b.from)}</span>
            </div>
          ))}
        </div>

        <ul className="report-stats">
          <li>
            <Star filled width={18} height={18} className="report-star" />
            <b>{r.starsAll ? `${r.starsDone}/${r.starsAll}` : '0'}</b>
            <span>North Star</span>
          </li>
          <li>
            <b>
              {r.activeDays}/{r.days}
            </b>
            <span>{tr('aktywne dni')}</span>
          </li>
          <li>
            <b>{r.streak}</b>
            <span>{plural(r.streak, ['tydzień z rzędu z gwiazdką', 'tygodnie z rzędu z gwiazdką', 'tygodni z rzędu z gwiazdką'], ['week in a row with a star', 'weeks in a row with a star'])}</span>
          </li>
        </ul>
        {r.bestDay && kind === 'week' && (
          <p className="report-best">
            {tr('Najmocniejszy dzień: {day} ({n})', { day: `${weekdayShort(r.bestDay.date)} ${dayMonth(r.bestDay.date)}`, n: r.bestDay.done })}
          </p>
        )}
      </div>
    </div>
  )
}
