import { Avatar } from './Avatar'
import { googleContactsOn, googleContactsStale, rememberGuest, suggestGuests } from './contacts'
import { enableGoogleContacts, refreshGoogleContacts } from './auth'
import { GoogleG } from './Login'
import { notify } from './notify'
import { t } from './i18n'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { pushStatus, type PushStatus } from './push'
import { socialState, subscribeSocial } from './social'
import { clearable } from './clearable'
import { addDays, endTime, formatDuration, longDate, today, weekStart } from './dates'
import { toggleDone, toggleStar } from './actions'
import { openFocus } from './focus'
import * as g from './google'
import {
  Bell,
  Calendar,
  Check,
  ChevLeft,
  Clip,
  Clock,
  Close,
  Copy,
  External,
  More,
  Pin,
  Plus,
  Repeat,
  Rollover,
  Star,
  Timer,
  Trash,
  Video,
  ChevDown,
  Smile,
} from './icons'
import { addFiles, removeFile } from './files'
import { FilePreview } from './FilePreview'
import { FileRow } from './FileRow'
import { TASK_ICONS, TaskIcon, matchTaskIcon, taskIconOf } from './taskIcons'
import { RichNotes } from './RichNotes'
import { SpaceOrigin } from './SocialPanel'
import { deleteTask, moveTask, REPEATS, updateSettings, updateTask, useStore, type Repeat as RepeatKind, type Task, type TaskFile } from './store'

const DURATIONS = [5, 10, 15, 30, 45, 60, 90, 120]
/** Ile minut przed godziną zadania przypomnieć (0 = o czasie). */
const REMINDERS = [0, 5, 10, 15, 30, 60, 120]
const remindPassed = (date: string, time: string, lead: number) => new Date(`${date}T${time}:00`).getTime() - lead * 60_000 <= Date.now()
/** Godzina, o której przyjdzie przypomnienie (HH:MM), także gdy wypada poprzedniego dnia. */
const remindClock = (time: string, lead: number) => {
  const [h, m] = time.split(':').map(Number)
  const at = (((h * 60 + m - lead) % 1440) + 1440) % 1440
  return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`
}

interface Props {
  task: Task
  onClose: () => void
  onDeleted: (task: Task) => void
  onOpenSettings: () => void
  toast: (msg: string) => void
}

export function DetailPanel({ task, onClose, onDeleted, onOpenSettings, toast }: Props) {
  const { settings } = useStore()
  const [creating, setCreating] = useState(false)
  const [guest, setGuest] = useState('')
  const [preview, setPreview] = useState<TaskFile | null>(null)
  const [inviting, setInviting] = useState(false)
  const [newItem, setNewItem] = useState('')
  // świeżo dodane podzadanie dostaje krótkie podświetlenie, jak nowe zadanie na liście
  const [freshItem, setFreshItem] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLTextAreaElement>(null)
  const locked = !!task.gSynced
  // oznaczanie zadań wyzwania ma sens tylko w trakcie udziału i w jego siedmiu dniach
  const patch = (p: Partial<Task>) => updateTask(task.id, p)
  const autoIcon = matchTaskIcon(task.title)
  const shownIcon = taskIconOf(task, settings)
  // menu „Więcej”: rozwinięta jest najwyżej jedna sekcja naraz
  const [section, setSection] = useState<'repeat' | 'remind' | 'icon' | null>(null)
  useEffect(() => {
    if (!menu) setSection(null)
  }, [menu])

  // Escape zamyka najpierw pytanie o usunięcie, a nie cały panel.
  useEffect(() => {
    if (!confirming) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setConfirming(false)
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [confirming])

  // Menu „więcej” zamyka kliknięcie obok albo Escape.
  useEffect(() => {
    if (!menu) return
    const onDown = (e: PointerEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setMenu(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [menu])

  // Powtarzanie potrzebuje dnia, od którego liczy się rytm - zadanie bez daty trafia na dziś.
  const setRepeat = (repeat: RepeatKind | undefined) => {
    if (repeat && !task.date) moveTask(task.id, today())
    patch({ repeat })
    setMenu(false)
    toast(
      repeat
        ? t('Powtarzane: {how}.', { how: REPEATS.find(([k]) => k === repeat)![1].toLowerCase() })
        : t('Zadanie nie będzie się powtarzać.'),
    )
  }

  // Tytuł rośnie razem z treścią.
  useEffect(() => {
    const el = titleRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [task.title, task.id])

  const now = today()
  const moves: [string, string | null][] = [
    [t('Dziś'), now],
    [t('Jutro'), addDays(now, 1)],
    [t('Za tydzień'), addDays(weekStart(now), 7)],
    [t('Później'), null],
  ]

  const invite = async () => {
    const email = guest.trim()
    if (!g.isEmail(email)) return toast(t('Wpisz poprawny adres e-mail gościa.'))
    if (!task.gEventId) return createMeet()
    setInviting(true)
    try {
      const ev = await g.inviteGuest(task.gEventId, email)
      rememberGuest(email)
      patch({ attendees: ev.attendees })
      setGuest('')
      toast(t('Zaproszenie wysłane: {email}', { email }))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setInviting(false)
    }
  }

  const createMeet = async () => {
    if (!settings.googleConnected || !g.hasToken()) {
      toast(t('Najpierw zaloguj się przez Google.'))
      onOpenSettings()
      return
    }
    setCreating(true)
    try {
      const guests = g.isEmail(guest) ? [guest.trim()] : []
      const ev = await g.createMeet(task, guests)
      if (guests.length) {
        rememberGuest(guests[0])
        setGuest('')
      }
      patch({
        kind: 'meet',
        duration: task.duration ?? 30,
        meetLink: ev.meetLink,
        gEventId: ev.id,
        gHtmlLink: ev.htmlLink,
        attendees: ev.attendees,
      })
      toast(guests.length ? t('Spotkanie utworzone, zaproszenie wysłane.') : t('Spotkanie utworzone w Kalendarzu Google.'))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(task.meetLink!)
      toast(t('Link skopiowany.'))
    } catch {
      toast(t('Nie udało się skopiować linku.'))
    }
  }

  // telefon: „Wróć” wysuwa panel w prawo, dopiero potem go zamyka
  const [leaving, setLeaving] = useState(false)
  const addItem = () => {
    const text = newItem.trim()
    if (!text) return
    const id = `${Date.now()}`
    patch({
      checklist: [...task.checklist, { id, text, done: false }],
    })
    setFreshItem(id)
    setNewItem('')
  }

  return (
    <aside
      className={`panel ${leaving ? 'panel--leaving' : ''}`}
      aria-label={t('Szczegóły zadania')}
      onAnimationEnd={(e) => leaving && e.target === e.currentTarget && onClose()}
    >
      <header className="panel-bar">
        <button
          className="iconbtn panel-back"
          onClick={() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? onClose() : setLeaving(true))}
          aria-label={t('Wróć')}
        >
          <ChevLeft />
        </button>
        <div className="segmented" role="radiogroup" aria-label={t('Rodzaj')}>
          {(['task', 'meet'] as const).map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={task.kind === k}
              disabled={locked}
              onClick={() => patch({ kind: k })}
            >
              {k === 'task' ? t('Zadanie') : t('Spotkanie')}
            </button>
          ))}
        </div>
        <span className="panel-bar-spacer" />
        <div className="menu-wrap" ref={menuRef}>
          <button
            className="iconbtn"
            onClick={() => setMenu((m) => !m)}
            aria-label={t('Więcej')}
            title={t('Więcej')}
            aria-haspopup="menu"
            aria-expanded={menu}
          >
            <More />
          </button>
          {menu && (
            <div className="menu" role="menu">
              {!locked && (
                <>
                  <button role="menuitem" className="menu-row" aria-expanded={section === 'repeat'} onClick={() => setSection(section === 'repeat' ? null : 'repeat')}>
                    <Repeat width={17} height={17} />
                    <span>{t('Powtarzaj')}</span>
                    <small>{task.repeat ? REPEATS.find(([k]) => k === task.repeat)![1] : t('Nie')}</small>
                    <ChevDown width={16} height={16} />
                  </button>
                  {section === 'repeat' && (
                    <div className="menu-sub">
                      {REPEATS.map(([key, label]) => (
                        <button key={key} role="menuitemradio" aria-checked={task.repeat === key} onClick={() => setRepeat(key)}>
                          {label}
                          {task.repeat === key && <Check width={16} height={16} />}
                        </button>
                      ))}
                      {task.repeat && (
                        <button role="menuitem" onClick={() => setRepeat(undefined)}>
                          {t('Nie powtarzaj')}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
              <button
                role="menuitem"
                className="menu-row"
                disabled={!task.date || !task.time}
                aria-expanded={section === 'remind'}
                onClick={() => setSection(section === 'remind' ? null : 'remind')}
              >
                <Bell width={17} height={17} />
                <span>{t('Przypomnienie')}</span>
                <small>{!task.date || !task.time ? t('Ustaw godzinę') : typeof task.remind === 'number' ? (task.remind === 0 ? t('O czasie') : t('{d} przed', { d: formatDuration(task.remind!) })) : t('Nie')}</small>
                <ChevDown width={16} height={16} />
              </button>
              {section === 'remind' && task.date && task.time && (
                <div className="menu-sub">
                  {REMINDERS.map((m) => (
                    <button key={m} role="menuitemradio" aria-checked={task.remind === m} onClick={() => {
                        patch({ remind: m })
                        setMenu(false)
                      }}
                    >
                      {m === 0 ? t('O czasie') : t('{d} przed', { d: formatDuration(m) })}
                      {task.remind === m && <Check width={16} height={16} />}
                    </button>
                  ))}
                  {typeof task.remind === 'number' && (
                    <button
                      role="menuitem"
                      onClick={() => {
                        patch({ remind: null })
                        setMenu(false)
                      }}
                    >
                      {t('Nie przypominaj')}
                    </button>
                  )}
                  {typeof task.remind === 'number' && <RemindHint />}
                </div>
              )}
              {task.kind !== 'meet' && (
                <>
                  <button role="menuitem" className="menu-row" aria-expanded={section === 'icon'} onClick={() => setSection(section === 'icon' ? null : 'icon')}>
                    {shownIcon ? <TaskIcon icon={shownIcon} size={17} /> : <Smile width={17} height={17} />}
                    <span>{t('Ikona')}</span>
                    <small>{task.icon === 'none' ? t('Brak') : task.icon ? shownIcon?.label : shownIcon ? `Auto: ${shownIcon.label}` : 'Auto'}</small>
                    <ChevDown width={16} height={16} />
                  </button>
                  {section === 'icon' && (
                    <div className="menu-icons" role="group" aria-label={t('Ikona zadania')}>
                      <button
                        role="menuitemradio"
                        aria-checked={!task.icon}
                        title={autoIcon ? t('Automatycznie: {label}', { label: autoIcon.label }) : t('Automatycznie - dobierana po tytule')}
                        aria-label={t('Ikona dobierana automatycznie')}
                        onClick={() => {
                          patch({ icon: undefined })
                          // wybór „automatycznie” ma sens tylko przy włączonych ikonach
                          if (!settings.taskIcons) updateSettings({ taskIcons: true })
                        }}
                      >
                        <b>A</b>
                      </button>
                      <button role="menuitemradio" aria-checked={task.icon === 'none'} title={t('Bez ikony')} aria-label={t('Bez ikony')} onClick={() => patch({ icon: 'none' })}>
                        <Close width={16} height={16} />
                      </button>
                      {TASK_ICONS.map((i) => (
                        <button
                          key={i.id}
                          role="menuitemradio"
                          aria-checked={task.icon === i.id}
                          // w trybie automatycznym zaznaczamy też ikonę, którą aplikacja właśnie dobrała
                          className={!task.icon && settings.taskIcons && autoIcon?.id === i.id ? 'is-auto' : undefined}
                          title={i.label}
                          aria-label={i.label}
                          onClick={() => patch({ icon: i.id })}
                        >
                          <TaskIcon icon={i} size={18} />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
              <hr />
              <button
                role="menuitem"
                className="menu-danger"
                onClick={() => {
                  setMenu(false)
                  setConfirming(true)
                }}
              >
                <Trash width={17} height={17} /> {t('Usuń')}
              </button>
            </div>
          )}
        </div>
        <button className="iconbtn panel-close" onClick={onClose} aria-label={t('Zamknij')}>
          <Close />
        </button>
      </header>

      <div className="panel-body">
        <div className="panel-title">
          <button
            className={`task-check task-check--lg ${task.done ? 'is-done' : ''}`}
            role="checkbox"
            aria-checked={task.done}
            aria-label={t('Ukończone')}
            onClick={(e) => toggleDone(task, e.currentTarget)}
          >
            <span>{task.done && <Check width={18} height={18} />}</span>
          </button>
          <textarea
            ref={titleRef}
            rows={1}
            value={task.title}
            readOnly={locked}
            aria-label={t('Nazwa')}
            onChange={(e) => patch({ title: e.target.value.replace(/\n/g, ' ') })}
          />
        </div>

        {task.spaceTaskId && (
          <SpaceOrigin part="badge" spaceTaskId={task.spaceTaskId} fallback={task.proposedBy} toast={toast} />
        )}

        <button
          className={`nsbtn ${task.northStar ? 'is-on' : ''}`}
          aria-pressed={task.northStar}
          onClick={(e) => toggleStar(task, e.currentTarget.querySelector('svg'))}
        >
          <Star filled={task.northStar} width={18} height={18} />
          <span>
            <strong>North Star</strong>
            <small>{task.northStar ? t('Kluczowe zadanie tego tygodnia') : t('Oznacz jako kluczowe w tym tygodniu')}</small>
          </span>
        </button>

        {!task.done && (
          <button className="btn btn--ghost btn--block" onClick={() => openFocus(task.id)}>
            <Timer width={18} height={18} /> {t('Skup się na tym')}
            {task.duration ? ` · ${formatDuration(task.duration)}` : ''}
          </button>
        )}

        {task.repeat && (
          <p className="note">
            <Repeat width={16} height={16} />{' '}
            {t('Powtarza się: {how}. Kolejne pojawi się po odhaczeniu tego.', { how: REPEATS.find(([k]) => k === task.repeat)![1].toLowerCase() })}
          </p>
        )}

        {task.rolledFrom && !task.done && (
          <p className="note note--warn">
            <Rollover width={16} height={16} /> {t('Przeniesione automatycznie z: {date}', { date: longDate(task.rolledFrom) })}
          </p>
        )}

        <section className="field-group when">
          <div className="when-block">
            <label className="field">
              <span className="field-label">
                <Calendar width={18} height={18} /> {t('Dzień')}
              </span>
              <input
                type="date"
                ref={clearable}
                value={task.date ?? ''}
                disabled={locked}
                onChange={(e) => moveTask(task.id, e.target.value || null)}
              />
            </label>
            {!locked && (
              <div className="pills" role="group" aria-label={t('Szybka zmiana dnia')}>
                {moves.map(([label, d]) => (
                  <button
                    key={label}
                    className="pill"
                    aria-pressed={task.date === d}
                    onClick={() => moveTask(task.id, d)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <label className="field when-block">
            <span className="field-label">
              <Clock width={18} height={18} /> {t('Godzina')}
            </span>
            <span className="field-value">
              {task.time && task.duration && <small>{t('do {time}', { time: endTime(task.time, task.duration) })}</small>}
              <input
                type="time"
                ref={clearable}
                value={task.time ?? ''}
                disabled={locked || !task.date}
                onChange={(e) => patch({ time: e.target.value || null })}
              />
            </span>
          </label>
          {task.date && task.time && typeof task.remind === 'number' && (
            <button
              className={`remind-note ${remindPassed(task.date, task.time, task.remind) ? 'is-past' : ''}`}
              onClick={() => {
                setSection('remind')
                setMenu(true)
              }}
            >
              <Bell width={15} height={15} />
              {remindPassed(task.date, task.time, task.remind)
                ? t('Pora przypomnienia ({time}) już minęła', { time: remindClock(task.time, task.remind) })
                : task.remind === 0
                  ? t('Przypomnienie o czasie')
                  : t('Przypomnienie {d} przed, o {time}', { d: formatDuration(task.remind), time: remindClock(task.time, task.remind) })}
            </button>
          )}
          <div className="field field--stack when-block">
            <span className="field-label">
              <Timer width={18} height={18} /> {t('Czas trwania')}
            </span>
            <div className="pills">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  className="pill"
                  disabled={locked}
                  aria-pressed={task.duration === d}
                  onClick={() => patch({ duration: task.duration === d ? null : d })}
                >
                  {formatDuration(d)}
                </button>
              ))}
              <label className="pill pill--input">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1440}
                  placeholder={t('inne')}
                  disabled={locked}
                  value={task.duration && !DURATIONS.includes(task.duration) ? task.duration : ''}
                  onChange={(e) =>
                    patch({
                      duration: Number(e.target.value) > 0 ? Math.min(1440, Number(e.target.value)) : null,
                    })
                  }
                  aria-label={t('Inny czas trwania w minutach')}
                />
                min
              </label>
            </div>
          </div>
        </section>

        {locked && (
          <p className="note">
            {t('Wydarzenie z Kalendarza Google - nazwę i termin zmienisz w Kalendarzu.')}{' '}
            {task.gHtmlLink && (
              <a href={task.gHtmlLink} target="_blank" rel="noreferrer">
                {t('Otwórz')} <External width={13} height={13} />
              </a>
            )}
          </p>
        )}

        {/* --- Spotkanie --- */}
        {task.kind === 'meet' ? (
          <section className="field-group">
            <div className="field field--stack">
              <span className="field-label">
                <Video width={18} height={18} /> {t('Link do spotkania')}
              </span>
              {task.meetLink ? (
                <div className="meet-row">
                  <a className="btn btn--meet" href={task.meetLink} target="_blank" rel="noreferrer">
                    <Video width={18} height={18} /> {t('Dołącz do spotkania')}
                  </a>
                  <button className="iconbtn" onClick={copyLink} aria-label={t('Kopiuj link')}>
                    <Copy />
                  </button>
                </div>
              ) : (
                <button className="btn btn--meet" onClick={createMeet} disabled={creating || !task.date || !task.time}>
                  <Video width={18} height={18} /> {creating ? t('Tworzę…') : t('Utwórz Google Meet')}
                </button>
              )}
              {!task.meetLink && (!task.date || !task.time) && (
                <small className="hint">{t('Ustaw dzień i godzinę, aby utworzyć spotkanie w Kalendarzu.')}</small>
              )}
              {!locked && (
                <input
                  type="url"
                  className="input"
                  placeholder={t('lub wklej link (Meet, Zoom, Teams…)')}
                  value={task.meetLink ?? ''}
                  onChange={(e) => patch({ meetLink: e.target.value.trim() || undefined })}
                  aria-label={t('Link do spotkania')}
                />
              )}
            </div>
            <label className="field field--stack">
              <span className="field-label">
                <Pin width={18} height={18} /> {t('Sala / miejsce')}
              </span>
              <input
                className="input"
                placeholder={t('np. Sala Kopernik')}
                value={task.room ?? ''}
                readOnly={locked}
                onChange={(e) => patch({ room: e.target.value || undefined })}
              />
            </label>
            {task.organizer && (
              <div className="field">
                <span className="field-label">{t('Organizator')}</span>
                <span className="field-value">{task.organizer}</span>
              </div>
            )}
            {!locked && (task.gEventId || !task.meetLink) && settings.googleConnected && (
              <div className="field field--stack">
                <span className="field-label">{t('Zaproś gościa')}</span>
                <div className="meet-row">
                  <input
                    type="email"
                    className="input"
                    placeholder={t('e-mail gościa')}
                    value={guest}
                    onChange={(e) => setGuest(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && invite()}
                    aria-label={t('E-mail gościa')}
                  />
                  <button className="btn" onClick={invite} disabled={inviting || creating || !guest.trim() || !task.date || !task.time}>
                    {inviting ? t('Wysyłam…') : t('Zaproś')}
                  </button>
                </div>
                <GuestSuggestions query={guest} skip={[...(task.attendees ?? []), settings.user?.email ?? '']} onPick={setGuest} />
                <small className="hint">{t('Google wyśle zaproszenie z linkiem do spotkania.')}</small>
              </div>
            )}
            {!!task.attendees?.length && (
              <div className="field field--stack">
                <span className="field-label">{t('Uczestnicy ({n})', { n: task.attendees.length })}</span>
                <div className="people">
                  {task.attendees.map((a) => (
                    <span key={a} className="chip">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <button
            className="btn btn--ghost btn--block"
            disabled={creating}
            onClick={() => (task.date && task.time ? createMeet() : patch({ kind: 'meet' }))}
          >
            <Video width={18} height={18} />
            {creating
              ? t('Tworzę spotkanie…')
              : task.date && task.time
                ? t('Utwórz z tego Google Meet')
                : t('Zamień w spotkanie')}
          </button>
        )}

        {/* --- Podzadania --- */}
        <section className="field-group">
          <span className="field-label field-label--head">{t('Podzadania')}</span>
          <ul className="checklist">
            {task.checklist.map((c) => (
              <li key={c.id} className={`${c.done ? 'is-done' : ''} ${c.id === freshItem ? 'is-new' : ''}`} onAnimationEnd={(e) => e.animationName === 'landed' && setFreshItem(null)}>
                <button
                  className="task-check"
                  role="checkbox"
                  aria-checked={c.done}
                  aria-label={c.text}
                  onClick={() =>
                    patch({
                      checklist: task.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)),
                    })
                  }
                >
                  <span>{c.done && <Check width={14} height={14} />}</span>
                </button>
                <textarea
                  rows={1}
                  value={c.text}
                  aria-label={t('Podzadanie')}
                  ref={(el) => {
                    // Długie podzadanie (np. krok z gotowego planu) zawija się zamiast ucinać.
                    if (el) {
                      el.style.height = 'auto'
                      el.style.height = `${el.scrollHeight}px`
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      e.currentTarget.blur()
                    }
                  }}
                  onChange={(e) =>
                    patch({
                      checklist: task.checklist.map((x) => (x.id === c.id ? { ...x, text: e.target.value } : x)),
                    })
                  }
                />
                <button
                  className="iconbtn iconbtn--sm"
                  aria-label={t('Usuń podzadanie: {text}', { text: c.text })}
                  onClick={() =>
                    patch({
                      checklist: task.checklist.filter((x) => x.id !== c.id),
                    })
                  }
                >
                  <Close width={16} height={16} />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="checklist-add"
            onSubmit={(e) => {
              e.preventDefault()
              addItem()
            }}
          >
            <Plus width={18} height={18} />
            <input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder={t('Dodaj podzadanie')}
              aria-label={t('Nowe podzadanie')}
              enterKeyHint="done"
            />
          </form>
        </section>

        <section className="field-group">
          <div className="field field--stack">
            <span className="field-label field-label--head">{t('Notatki')}</span>
            <RichNotes id={task.id} value={task.notes} onChange={(notes) => patch({ notes })} placeholder={t('Kontekst, linki, ustalenia…')} />
          </div>
        </section>

        <section className="field-group">
          <div className="files-head">
            <span className="field-label field-label--head">{t('Pliki')}</span>
            <label className="files-add">
              <Clip width={16} height={16} /> {t('Dodaj plik')}
              <input
                type="file"
                multiple
                onChange={async (e) => {
                  const list = Array.from(e.target.files ?? [])
                  e.target.value = ''
                  const problem = await addFiles(task.id, list)
                  if (problem) toast(problem)
                }}
              />
            </label>
          </div>
          {!!task.files?.length && (
            <ul className="files">
              {task.files.map((f) => (
                <FileRow
                  key={f.id}
                  file={f}
                  onOpen={() => setPreview(f)}
                  onRemove={() => removeFile(task.id, f.id)}
                />
              ))}
            </ul>
          )}
          {preview && <FilePreview file={preview} onClose={() => setPreview(null)} onError={toast} />}
          {!settings.user && !!task.files?.length && <p className="files-note">{t('Bez logowania pliki są tylko w tej przeglądarce.')}</p>}
        </section>
        {task.spaceTaskId && (
          <section className="field-group">
            <SpaceOrigin part="comments" spaceTaskId={task.spaceTaskId} toast={toast} />
          </section>
        )}
      </div>
      {confirming && (
        <div className="sheet-backdrop confirm-backdrop" onClick={() => setConfirming(false)}>
          <div
            className="confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-text"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title">{task.kind === 'meet' ? t('Usunąć spotkanie?') : t('Usunąć zadanie?')}</h2>
            <p id="confirm-text">
              <strong>{task.title}</strong>
              {locked
                ? ' ' + t('zniknie z Planline na stałe, ale zostanie w Kalendarzu Google.')
                : task.gEventId
                  ? ' ' + t('zostanie usunięte z Planline i z Kalendarza Google.')
                  : ' ' + t('zostanie usunięte razem z notatkami i podzadaniami.')}
            </p>
            <div className="confirm-actions">
              <button className="btn btn--ghost" autoFocus onClick={() => setConfirming(false)}>
                {t('Anuluj')}
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  const removed = deleteTask(task.id)
                  if (!removed) return
                  if (removed.gEventId && !removed.gSynced) {
                    // wydarzenie utworzył Planline, więc znika razem z zadaniem; cofnięcie przywraca samo zadanie
                    g.deleteEvent(removed.gEventId).catch((e) => toast((e as Error).message))
                    onDeleted({ ...removed, gEventId: undefined, gHtmlLink: undefined, meetLink: undefined, attendees: undefined })
                  } else onDeleted(removed)
                }}
              >
                {t('Usuń')}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}

/** Przypomnienie przychodzi jako powiadomienie - podpowiadamy, czego jeszcze brakuje, żeby dotarło przy zamkniętej aplikacji. */
function RemindHint() {
  const signedIn = useSyncExternalStore(subscribeSocial, () => socialState().me !== null)
  const [status, setStatus] = useState<PushStatus | null>(null)
  useEffect(() => {
    pushStatus().then(setStatus, () => setStatus('unsupported'))
  }, [])
  if (!signedIn) return <small className="hint">{t('Przypomnienia działają po zalogowaniu.')}</small>
  if (status === null || status === 'on') return null
  return <small className="hint">{t('Włącz powiadomienia w Ustawieniach, żeby przypomnienie przyszło także przy zamkniętym Planline. Przy otwartym zobaczysz je na ekranie.')}</small>
}

/** Podpowiedzi gości: przy pustym polu ostatnio i najczęściej zapraszani, przy wpisywaniu pasujący. */
function GuestSuggestions({ query, skip, onPick }: { query: string; skip: string[]; onPick: (email: string) => void }) {
  const social = useSyncExternalStore(subscribeSocial, socialState)
  const members = social.spaces.flatMap((s) => s.members).filter((m) => m.id !== social.me?.id)
  const [book, setBook] = useState(googleContactsOn)
  const [busy, setBusy] = useState(false)
  // raz na dobę odświeżamy listę po cichu
  useEffect(() => {
    if (googleContactsStale()) refreshGoogleContacts().then(() => setBook(googleContactsOn()), () => setBook(googleContactsOn()))
  }, [])
  const enable = async () => {
    setBusy(true)
    try {
      await enableGoogleContacts()
    } catch (e) {
      notify((e as Error).message)
    } finally {
      setBook(googleContactsOn())
      setBusy(false)
    }
  }
  const list = suggestGuests(query, members, skip)
  const offer = !book && (
    <button type="button" className="guests-google" onClick={enable} disabled={busy}>
      <GoogleG /> {busy ? t('Łączę…') : t('Podpowiadaj też z kontaktów Google')}
    </button>
  )
  if (!list.length) return offer || null
  return (
    <>
    <ul className="guests" aria-label={query.trim() ? t('Pasujące osoby') : t('Ostatnio i najczęściej zapraszani')}>
      {list.map((c) => (
        <li key={c.email}>
          <button type="button" onClick={() => onPick(c.email)}>
            <Avatar user={{ name: c.name || c.email, picture: c.picture }} size={32} />
            <span>
              <b>{c.name || c.email}</b>
              {c.name && <small>{c.email}</small>}
            </span>
          </button>
        </li>
      ))}
    </ul>
    {offer}
    </>
  )
}
