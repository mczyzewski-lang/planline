import { t } from './i18n'
import { useEffect, useRef, useState } from 'react'
import { addDays, dayMonth, dayNum, formatDuration, longDate, today, weekdayShort, type ISODate } from './dates'
import { toggleDone } from './actions'
import { flyStar, mountStar } from './star3d'
import { TaskIcon, taskIconOf } from './taskIcons'
import { Check, Clock, MeetLogo, Repeat, Rollover, Star, Video, Spaces } from './icons'
import { QuickAdd } from './QuickAdd'
import { holidayOn, isDayOff, moveTasks, nextWorkday, openTasksOn, plannedMinutes, tasksFor, toggleDayOff, useStore, type Task } from './store'

interface ItemProps {
  task: Task
  /** otwarte w panelu szczegółów */
  selected: boolean
  /** zaznaczone do akcji masowej */
  picked: boolean
  /** trwa zaznaczanie - kliknięcia zaznaczają zamiast otwierać */
  selecting: boolean
  /** identyfikatory przeciągane razem z tym zadaniem */
  dragIds: string[]
  onOpen: (id: string) => void
  onPick: (id: string) => void
  showDate?: boolean
}

export function Star3D() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => (ref.current ? mountStar(ref.current) : undefined), [])
  return <canvas ref={ref} className="star3d" aria-hidden="true" />
}

const finePointer = matchMedia('(pointer: fine)').matches

export function TaskItem({ task, selected, picked, selecting, dragIds, onOpen, onPick, showDate }: ItemProps) {
  const cls = [
    'task',
    task.northStar && 'task--star',
    task.done && 'task--done',
    task.kind === 'meet' && 'task--meet',
    selected && 'task--selected',
    picked && 'task--picked',
    selecting && 'task--selecting',
  ]
    .filter(Boolean)
    .join(' ')
  const checklistDone = task.checklist.filter((c) => c.done).length
  const icon = taskIconOf(task, useStore().settings)

  // Telefon: przytrzymanie zaczyna zaznaczanie (odpowiednik Ctrl+klik).
  const press = useRef<{ timer: number; x: number; y: number } | null>(null)
  const longPressed = useRef(false)
  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }

  const activate = (e: { ctrlKey: boolean; metaKey: boolean }) => {
    if (longPressed.current) {
      longPressed.current = false
      return
    }
    if (selecting || e.ctrlKey || e.metaKey) onPick(task.id)
    else onOpen(task.id)
  }

  return (
    <li
      className={cls}
      data-task-id={task.id}
      draggable={finePointer && !task.gSynced}
      onDragStart={(e) => {
        const ids = picked ? dragIds : [task.id]
        e.dataTransfer.setData('text/plain', ids.join(','))
        e.dataTransfer.effectAllowed = 'move'
        // pod kursorem leci zaokrąglona karta zadania, a nie surowy wycinek listy
        const el = e.currentTarget
        const box = el.getBoundingClientRect()
        const card = document.createElement('div')
        card.className = 'drag-card'
        card.style.width = `${Math.min(box.width, 320)}px`
        const title = document.createElement('span')
        title.textContent = task.title
        card.append(title)
        if (task.northStar) card.classList.add('drag-card--star')
        if (ids.length > 1) {
          const more = document.createElement('b')
          more.textContent = String(ids.length)
          card.append(more)
        }
        document.body.append(card)
        e.dataTransfer.setDragImage(card, 24, 24)
        // przeglądarka robi zdjęcie karty od razu po tym zdarzeniu - potem karta nie jest potrzebna
        setTimeout(() => card.remove(), 0)
        const marked = ids.map((id) => document.querySelector(`[data-task-id="${id}"]`)).filter((n): n is Element => !!n)
        requestAnimationFrame(() => {
          marked.forEach((n) => n.classList.add('task--dragging'))
          document.documentElement.classList.add('is-dragging')
        })
        el.addEventListener(
          'dragend',
          () => {
            marked.forEach((n) => n.classList.remove('task--dragging'))
            document.documentElement.classList.remove('is-dragging')
          },
          { once: true },
        )
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== 'touch' || selecting) return
        longPressed.current = false
        press.current = {
          x: e.clientX,
          y: e.clientY,
          timer: window.setTimeout(() => {
            longPressed.current = true
            press.current = null
            navigator.vibrate?.(10)
            onPick(task.id)
          }, 480),
        }
      }}
      onPointerMove={(e) => {
        const p = press.current
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) cancelPress()
      }}
      onPointerUp={cancelPress}
      onPointerCancel={cancelPress}
      // macOS: Ctrl+klik to „prawy przycisk” - traktujemy go jak zaznaczenie
      onContextMenu={(e) => {
        if (e.ctrlKey || longPressed.current) {
          e.preventDefault()
          if (e.ctrlKey) onPick(task.id)
        }
      }}
    >
      {selecting ? (
        <button
          className="task-check task-check--pick"
          role="checkbox"
          aria-checked={picked}
          aria-label={t('Zaznacz: {title}', { title: task.title })}
          onClick={() => onPick(task.id)}
        >
          <span>{picked && <Check width={14} height={14} />}</span>
        </button>
      ) : (
        <button
          className="task-check"
          role="checkbox"
          aria-checked={task.done}
          aria-label={task.done ? t('Oznacz jako nieukończone') : t('Oznacz jako ukończone')}
          onClick={(e) => (e.ctrlKey || e.metaKey ? onPick(task.id) : toggleDone(task, e.currentTarget))}
        >
          <span>{task.done && <Check width={14} height={14} />}</span>
        </button>
      )}
      {/* div zamiast button: w środku siedzi link „Meet”, a przycisk nie może zawierać linku */}
      <div
        className="task-main"
        role="button"
        tabIndex={0}
        aria-label={t('Otwórz: {title}', { title: task.title })}
        onClick={activate}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            activate(e)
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
          {task.northStar ? <span>{task.title}</span> : task.title}
        </span>
        {task.checklist.length > 0 && (
          <span className="task-sub">
            {checklistDone}/{task.checklist.length}
          </span>
        )}
        {task.repeat && (
          <span className="task-repeat" title={t('Zadanie powtarzane')}>
            <Repeat width={13} height={13} />
          </span>
        )}
        {task.rolledFrom && !task.done && (
          <span className="task-rolled" title={t('Przeniesione z: {date}', { date: longDate(task.rolledFrom) })}>
            <Rollover width={13} height={13} />
          </span>
        )}
        {task.spaceTaskId ? (
          <span className="task-icon task-icon--space" title={t('Zadanie z przestrzeni')}>
            <Spaces width={18} height={18} />
          </span>
        ) : (
          icon && (
            <span className="task-icon" title={icon.label}>
              <TaskIcon icon={icon} />
            </span>
          )
        )}
        {task.kind === 'meet' &&
          (task.meetLink ? (
            <a
              className="meetlink"
              href={task.meetLink}
              target="_blank"
              rel="noreferrer"
              aria-label={t('Dołącz do spotkania')}
              title={t('Dołącz do spotkania')}
              onClick={(e) => (selecting || e.ctrlKey || e.metaKey ? e.preventDefault() : e.stopPropagation())}
            >
              {/meet\.google\.com/.test(task.meetLink) ? <MeetLogo size={13} /> : <Video width={18} height={18} />}
            </a>
          ) : (
            <span className="meetlink meetlink--off" title={t('Spotkanie bez linku')}>
              <Video width={18} height={18} />
            </span>
          ))}
      </div>
      {task.northStar && (
        <span className="task-starmark" title={t('North Star tygodnia')}>
          <Star filled width={15} height={15} />
          <Star3D />
        </span>
      )}
    </li>
  )
}

interface ColumnProps {
  date: ISODate | null
  tasks: Task[]
  selectedId: string | null
  picked: Set<string>
  /** przytrzymany Ctrl/⌘ - pokazujemy pola zaznaczania, zanim cokolwiek wybrano */
  picking?: boolean
  active: boolean
  onOpen: (id: string) => void
  onPick: (id: string) => void
}

export function DayColumn({ date, tasks, selectedId, picked, picking, active, onOpen, onPick }: ColumnProps) {
  const dragIds = [...picked]
  const [over, setOver] = useState(false)
  const items = tasksFor(tasks, date)
  const minutes = plannedMinutes(items)
  const left = items.filter((t) => !t.done).length
  const isToday = date === today()
  const { settings } = useStore()
  const off = !!date && isDayOff(date, settings)
  const holiday = date ? holidayOn(date, settings) : null
  // sąsiednie wolne dni łączą się w jeden szary blok
  const offPrev = off && isDayOff(addDays(date, -1), settings)
  const offNext = off && isDayOff(addDays(date, 1), settings)
  // dzień właśnie oznaczony jako wolny, a ma zadania: pytamy, co z nimi zrobić
  const [ask, setAsk] = useState(false)
  const open = date ? openTasksOn(date, tasks) : []
  const moveTo = off && date ? nextWorkday(addDays(date, 1), settings) : null
  const moveOpen = (to: ISODate) => {
    moveTasks(open.map((t) => t.id), to)
    setAsk(false)
  }

  // telefon: po wejściu w dzień gwiazdy kluczowych zadań wlatują jedna po drugiej
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!active || !matchMedia('(max-width: 959px)').matches) return
    let stop: (() => void)[] = []
    const frame = requestAnimationFrame(() => {
      // otwarte zadanie, rozmowy albo okno zasłaniają dzień: gwiazdy nie latają po wierzchu
      if (document.querySelector('.panel, .social, .sheet-backdrop, .shop-backdrop, .composer-backdrop, [role="dialog"]')) return
      const marks = root.current?.querySelectorAll<HTMLElement>('.task--star:not(.task--done) .task-starmark') ?? []
      stop = [...marks].map((el, n) => flyStar(el, 120 + n * 180))
    })
    return () => {
      cancelAnimationFrame(frame)
      stop.forEach((s) => s())
    }
  }, [active])

  return (
    <section
      ref={root}
      className={`col ${active ? 'col--active' : ''} ${isToday ? 'col--today' : ''} ${over ? 'col--over' : ''} ${off ? 'col--off' : ''} ${offPrev ? 'col--off-prev' : ''} ${offNext ? 'col--off-next' : ''}`}
      aria-label={date ? longDate(date) : t('Później')}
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
        const ids = e.dataTransfer.getData('text/plain')
        if (ids) moveTasks(ids.split(','), date)
      }}
    >
      <header className="col-head">
        {date ? (
          <button
            className="col-day"
            onClick={() => setAsk(toggleDayOff(date) && open.length > 0)}
            aria-pressed={off}
            title={off ? t('Dzień wolny - kliknij, żeby przywrócić') : t('Kliknij, żeby oznaczyć dzień jako wolny')}
          >
            <span className="col-num">{dayNum(date)}</span>
            <span className="col-long">{longDate(date)}</span>
            <span className="col-wd">{isToday ? t('dziś') : weekdayShort(date)}</span>
            {off && <span className="chip chip--off" title={holiday ?? undefined}>{holiday ? `${t('wolne')} · ${holiday}` : t('wolne')}</span>}
          </button>
        ) : (
          <span className="col-long col-later">{t('Później')}</span>
        )}
        <span className="col-stats">
          {left > 0 && <span className="col-left">{t('{n} do zrobienia', { n: left })}</span>}
          {minutes > 0 && <span className="chip chip--total">{formatDuration(minutes)}</span>}
        </span>
      </header>
      {off && ask && open.length > 0 && moveTo && (
        <div className="col-ask" role="group" aria-label={t('Zadania w wolnym dniu')}>
          <p>
            {open.length === 1 ? t('W tym dniu jest 1 zadanie.') : t('W tym dniu są zadania: {n}.', { n: open.length })} {t('Przenieść na najbliższy dzień roboczy?')}
          </p>
          <div className="col-ask-row">
            <button className="btn" onClick={() => moveOpen(moveTo)}>
              {t('Przenieś na {day}', { day: `${weekdayShort(moveTo)} ${dayMonth(moveTo)}` })}
            </button>
            <label className="btn btn--ghost col-ask-date">
              {t('Inny dzień')}
              <input type="date" min={today()} onChange={(e) => e.target.value && moveOpen(e.target.value)} aria-label={t('Wybierz dzień dla zadań')} />
            </label>
            <button className="btn btn--ghost" onClick={() => setAsk(false)}>
              {t('Zostaw')}
            </button>
          </div>
        </div>
      )}
      <ul className="col-list">
        {items.map((t) => (
          <TaskItem
            key={t.id}
            task={t}
            selected={t.id === selectedId}
            picked={picked.has(t.id)}
            selecting={picked.size > 0 || !!picking}
            dragIds={dragIds}
            onOpen={onOpen}
            onPick={onPick}
          />
        ))}
      </ul>
      {items.length === 0 && (
        <p className="col-empty">
          {off
            ? t('Dzień wolny. Zaległe zadania omijają go i przechodzą na następny dzień roboczy. Stuknij datę, żeby go przywrócić.')
            : date
            ? t('Nic nie zaplanowano. Dodaj zadanie poniżej, np. „13:00 60m Call”.')
            : t('Tu trafiają zadania bez daty - pomysły i rzeczy „kiedyś”.')}
        </p>
      )}
      <QuickAdd date={date} variant="inline" />
      <div className="col-ghost" aria-hidden="true" />
    </section>
  )
}
