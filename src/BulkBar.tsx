import { useState } from 'react'
import { addDays, today, weekStart } from './dates'
import { Calendar, Check, Close, Trash } from './icons'
import { deleteTasks, moveTasks, restoreTasks, setTasksDone, type Task } from './store'
import { plural, t } from './i18n'

interface Props {
  tasks: Task[]
  onClear: () => void
  toast: (msg: string, undo?: () => void) => void
}

const tasksWord = (n: number) => plural(n, ['zadanie', 'zadania', 'zadań'], ['task', 'tasks'])

/** Pasek akcji dla zaznaczonych zadań (Ctrl/⌘+klik, na telefonie przytrzymanie). */
export function BulkBar({ tasks, onClear, toast }: Props) {
  const [menu, setMenu] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const ids = tasks.map((task) => task.id)
  const n = tasks.length
  const allDone = n > 0 && tasks.every((task) => task.done)
  const locked = tasks.filter((task) => task.gSynced).length
  const now = today()

  const move = (date: string | null, label: string) => {
    const moved = moveTasks(ids, date)
    toast(
      moved
        ? t('Przeniesiono {n} {tasks}: {label}.', { n: moved, tasks: tasksWord(moved), label }) + (locked ? ' ' + t('Pominięto wydarzenia z Kalendarza ({n}).', { n: locked }) : '')
        : t('Wydarzeń z Kalendarza Google nie da się tu przenieść.'),
    )
    onClear()
  }

  const moves: [string, string | null][] = [
    [t('Dziś'), now],
    [t('Jutro'), addDays(now, 1)],
    [t('Za tydzień'), addDays(weekStart(now), 7)],
    [t('Później'), null],
  ]

  return (
    <>
      <div className={`bulk ${n ? '' : 'bulk--idle'}`} role="toolbar" aria-label={t('Akcje dla zaznaczonych zadań')}>
        {menu && (
          <div className="bulk-menu" role="menu">
            {moves.map(([label, d]) => (
              <button key={label} role="menuitem" className="pill" onClick={() => move(d, label.toLowerCase())}>
                {label}
              </button>
            ))}
            <label className="pill">
              <Calendar width={16} height={16} />
              <input type="date" aria-label={t('Wybierz dzień')} onChange={(e) => e.target.value && move(e.target.value, e.target.value)} />
            </label>
          </div>
        )}
        <span className="bulk-count">
          {n ? (
            <>
              <strong>{n}</strong> {tasksWord(n)}
            </>
          ) : (
            t('Kliknij zadania, aby je zaznaczyć')
          )}
        </span>
        <button
          disabled={!n}
          onClick={() => {
            setTasksDone(ids, !allDone)
            onClear()
          }}
        >
          <Check width={18} height={18} /> <span>{allDone ? t('Cofnij ukończenie') : t('Ukończ')}</span>
        </button>
        <button disabled={!n} aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu(!menu)}>
          <Calendar width={18} height={18} /> <span>{t('Przenieś')}</span>
        </button>
        <button className="bulk-danger" disabled={!n} onClick={() => setConfirming(true)}>
          <Trash width={18} height={18} /> <span>{t('Usuń')}</span>
        </button>
        {n > 0 && (
          <button className="bulk-close" onClick={onClear} aria-label={t('Anuluj zaznaczenie')}>
            <Close width={18} height={18} />
          </button>
        )}
      </div>

      {confirming && (
        <div className="sheet-backdrop confirm-backdrop" onClick={() => setConfirming(false)}>
          <div className="confirm" role="alertdialog" aria-modal="true" aria-labelledby="bulk-confirm" onClick={(e) => e.stopPropagation()}>
            <h2 id="bulk-confirm">
              {t('Usunąć {n} {tasks}?', { n, tasks: tasksWord(n) })}
            </h2>
            <p>
              {t('Zaznaczone pozycje zostaną usunięte razem z notatkami i podzadaniami.')}
              {locked > 0 && ' ' + t('Wydarzenia z Kalendarza Google znikną tylko z Planline - w Kalendarzu zostaną.')}
            </p>
            <div className="confirm-actions">
              <button className="btn btn--ghost" autoFocus onClick={() => setConfirming(false)}>
                {t('Anuluj')}
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  const removed = deleteTasks(ids)
                  toast(t('Usunięto {n} {tasks}.', { n: removed.length, tasks: tasksWord(removed.length) }), () => restoreTasks(removed))
                  onClear()
                }}
              >
                {t('Usuń')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
