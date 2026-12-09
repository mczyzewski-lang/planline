import { useState } from 'react'
import { addDays, today, weekStart } from './dates'
import { Calendar, Check, Close, Trash } from './icons'
import { deleteTasks, moveTasks, restoreTasks, setTasksDone, type Task } from './store'

interface Props {
  tasks: Task[]
  onClear: () => void
  toast: (msg: string, undo?: () => void) => void
}

const plural = (n: number) => (n === 1 ? 'zadanie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'zadania' : 'zadań')

/** Pasek akcji dla zaznaczonych zadań (Ctrl/⌘+klik, na telefonie przytrzymanie). */
export function BulkBar({ tasks, onClear, toast }: Props) {
  const [menu, setMenu] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const ids = tasks.map((t) => t.id)
  const n = tasks.length
  const allDone = n > 0 && tasks.every((t) => t.done)
  const locked = tasks.filter((t) => t.gSynced).length
  const now = today()

  const move = (date: string | null, label: string) => {
    const moved = moveTasks(ids, date)
    toast(
      moved
        ? `Przeniesiono ${moved} ${plural(moved)}: ${label}.${locked ? ` Pominięto wydarzenia z Kalendarza (${locked}).` : ''}`
        : 'Wydarzeń z Kalendarza Google nie da się tu przenieść.',
    )
    onClear()
  }

  const moves: [string, string | null][] = [
    ['Dziś', now],
    ['Jutro', addDays(now, 1)],
    ['Za tydzień', addDays(weekStart(now), 7)],
    ['Później', null],
  ]

  return (
    <>
      <div className={`bulk ${n ? '' : 'bulk--idle'}`} role="toolbar" aria-label="Akcje dla zaznaczonych zadań">
        {menu && (
          <div className="bulk-menu" role="menu">
            {moves.map(([label, d]) => (
              <button key={label} role="menuitem" className="pill" onClick={() => move(d, label.toLowerCase())}>
                {label}
              </button>
            ))}
            <label className="pill">
              <Calendar width={16} height={16} />
              <input type="date" aria-label="Wybierz dzień" onChange={(e) => e.target.value && move(e.target.value, e.target.value)} />
            </label>
          </div>
        )}
        <span className="bulk-count">
          {n ? (
            <>
              <strong>{n}</strong> {plural(n)}
            </>
          ) : (
            'Kliknij zadania, aby je zaznaczyć'
          )}
        </span>
        <button
          disabled={!n}
          onClick={() => {
            setTasksDone(ids, !allDone)
            onClear()
          }}
        >
          <Check width={18} height={18} /> <span>{allDone ? 'Cofnij ukończenie' : 'Ukończ'}</span>
        </button>
        <button disabled={!n} aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu(!menu)}>
          <Calendar width={18} height={18} /> <span>Przenieś</span>
        </button>
        <button className="bulk-danger" disabled={!n} onClick={() => setConfirming(true)}>
          <Trash width={18} height={18} /> <span>Usuń</span>
        </button>
        {n > 0 && (
          <button className="bulk-close" onClick={onClear} aria-label="Anuluj zaznaczenie">
            <Close width={18} height={18} />
          </button>
        )}
      </div>

      {confirming && (
        <div className="sheet-backdrop confirm-backdrop" onClick={() => setConfirming(false)}>
          <div className="confirm" role="alertdialog" aria-modal="true" aria-labelledby="bulk-confirm" onClick={(e) => e.stopPropagation()}>
            <h2 id="bulk-confirm">
              Usunąć {n} {plural(n)}?
            </h2>
            <p>
              Zaznaczone pozycje zostaną usunięte razem z notatkami i podzadaniami.
              {locked > 0 && ' Wydarzenia z Kalendarza Google znikną tylko z Planline — w Kalendarzu zostaną.'}
            </p>
            <div className="confirm-actions">
              <button className="btn btn--ghost" autoFocus onClick={() => setConfirming(false)}>
                Anuluj
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  const removed = deleteTasks(ids)
                  toast(`Usunięto ${removed.length} ${plural(removed.length)}.`, () => restoreTasks(removed))
                  onClear()
                }}
              >
                Usuń
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
