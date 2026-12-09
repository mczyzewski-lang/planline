import { useState } from 'react'
import { dayMonth, dayNum, formatDuration, longDate, today, weekdayShort, type ISODate } from './dates'
import { toggleDone, toggleStar } from './actions'
import { Check, Clock, MeetLogo, Rollover, Star, Video } from './icons'
import { QuickAdd } from './QuickAdd'
import { moveTask, plannedMinutes, tasksFor, type Task } from './store'

interface ItemProps {
  task: Task
  selected: boolean
  onOpen: (id: string) => void
  showDate?: boolean
}

export function TaskItem({ task, selected, onOpen, showDate }: ItemProps) {
  const cls = [
    'task',
    task.northStar && 'task--star',
    task.done && 'task--done',
    task.kind === 'meet' && 'task--meet',
    selected && 'task--selected',
  ]
    .filter(Boolean)
    .join(' ')
  const checklistDone = task.checklist.filter((c) => c.done).length

  return (
    <li
      className={cls}
      draggable={!task.gSynced}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
    >
      <button
        className="task-check"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? 'Oznacz jako nieukończone' : 'Oznacz jako ukończone'}
        onClick={(e) => toggleDone(task, e.currentTarget)}
      >
        <span>{task.done && <Check width={14} height={14} />}</span>
      </button>
      {/* div zamiast button: w środku siedzi link „Meet”, a przycisk nie może zawierać linku */}
      <div
        className="task-main"
        role="button"
        tabIndex={0}
        aria-label={`Otwórz: ${task.title}`}
        onClick={() => onOpen(task.id)}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            onOpen(task.id)
          }
        }}
      >
        {showDate && task.date && <span className="chip">{dayMonth(task.date)}</span>}
        {(task.time || task.duration) && (
          <span className={`timechip ${task.time ? '' : 'timechip--est'}`}>
            <Clock className="timechip-icon" width={11} height={11} strokeWidth={2.4} />
            {task.time && <b>{task.time}</b>}
            {task.duration && <i>{formatDuration(task.duration)}</i>}
          </span>
        )}
        <span className="task-title" title={task.title}>
          {task.title}
        </span>
        {task.checklist.length > 0 && (
          <span className="task-sub">
            {checklistDone}/{task.checklist.length}
          </span>
        )}
        {task.rolledFrom && !task.done && (
          <span className="task-rolled" title={`Przeniesione z: ${longDate(task.rolledFrom)}`}>
            <Rollover width={13} height={13} />
          </span>
        )}
        {task.kind === 'meet' &&
          (task.meetLink ? (
            <a
              className="meetlink"
              href={task.meetLink}
              target="_blank"
              rel="noreferrer"
              aria-label="Dołącz do spotkania"
              title="Dołącz do spotkania"
              onClick={(e) => e.stopPropagation()}
            >
              {/meet\.google\.com/.test(task.meetLink) ? <MeetLogo /> : <Video width={18} height={18} />}
            </a>
          ) : (
            <span className="meetlink meetlink--off" title="Spotkanie bez linku">
              <Video width={18} height={18} />
            </span>
          ))}
      </div>
      <button
        className="task-action task-starbtn"
        aria-pressed={task.northStar}
        aria-label={task.northStar ? 'Usuń z North Star' : 'Oznacz jako North Star'}
        title="North Star tygodnia"
        onClick={(e) => toggleStar(task, e.currentTarget)}
      >
        <Star filled={task.northStar} width={18} height={18} />
      </button>
    </li>
  )
}

interface ColumnProps {
  date: ISODate | null
  tasks: Task[]
  selectedId: string | null
  active: boolean
  onOpen: (id: string) => void
}

export function DayColumn({ date, tasks, selectedId, active, onOpen }: ColumnProps) {
  const [over, setOver] = useState(false)
  const items = tasksFor(tasks, date)
  const minutes = plannedMinutes(items)
  const left = items.filter((t) => !t.done).length
  const isToday = date === today()

  return (
    <section
      className={`col ${active ? 'col--active' : ''} ${isToday ? 'col--today' : ''} ${over ? 'col--over' : ''}`}
      aria-label={date ? longDate(date) : 'Później'}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const id = e.dataTransfer.getData('text/plain')
        if (id) moveTask(id, date)
      }}
    >
      <header className="col-head">
        {date ? (
          <>
            <span className="col-num">{dayNum(date)}</span>
            <span className="col-long">{longDate(date)}</span>
            <span className="col-wd">{isToday ? 'dziś' : weekdayShort(date)}</span>
          </>
        ) : (
          <span className="col-long col-later">Później</span>
        )}
        <span className="col-stats">
          {left > 0 && <span className="col-left">{left} do zrobienia</span>}
          {minutes > 0 && <span className="chip chip--total">{formatDuration(minutes)}</span>}
        </span>
      </header>
      <ul className="col-list">
        {items.map((t) => (
          <TaskItem key={t.id} task={t} selected={t.id === selectedId} onOpen={onOpen} />
        ))}
      </ul>
      {items.length === 0 && (
        <p className="col-empty">
          {date
            ? 'Nic nie zaplanowano. Dodaj zadanie poniżej, np. „13:00 60m Call”.'
            : 'Tu trafiają zadania bez daty — pomysły i rzeczy „kiedyś”.'}
        </p>
      )}
      <QuickAdd date={date} variant="inline" />
    </section>
  )
}
