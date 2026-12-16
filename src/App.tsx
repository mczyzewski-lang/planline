import { useCallback, useEffect, useRef, useState, useMemo } from 'react'
import { DayColumn, Star3D } from './Board'
import { BulkBar } from './BulkBar'
import { Avatar } from './Avatar'
import { signIn } from './auth'
import { addDays, dayNum, monthLabel, today, weekDays, weekStart, weekdayShort, type ISODate } from './dates'
import { DetailPanel } from './DetailPanel'
import { SocialPanel } from './SocialPanel'
import { initSync } from './sync'
import { closeSocial, initSocial, openSocial, totalUnread, trackProposals, useSocial } from './social'
import { StarWorkshop } from './StarWorkshop'
import { StarsSheet } from './StarsSheet'
import { ReportSheet } from './ReportSheet'
import { CleanupDialog, cleanupFromUrl } from './CleanupDialog'
import { starStreak } from './report'
import { formatClock, isRunning, openFocus, quickOn, quickToggle, secondsLeft, setPeek, useFocus } from './focus'
import { FocusView } from './FocusView'
import * as g from './google'
import { flushUploads } from './files'
import { IconAsk } from './IconAsk'
import { slideIn, slideSwap, useSwipe } from './swipe'
import { restoreOwnedPlans } from './shop/plan'
import { preloadFx } from './fx'
import { Bell, Chat, Flame, ChevLeft, ChevRight, Close, Gear, Inbox, Logo, Pause, Play, Plus, Spaces, Star, Timer } from './icons'
import { Landing } from './landing/Landing'
import { Login } from './Login'
import { setNotifier, type ToastMeta } from './notify'
import { QuickAdd } from './QuickAdd'
import { t } from './i18n'
import { SettingsSheet } from './SettingsSheet'
import {
  isDayOff,
  mergeGoogleEvents,
  northStarsOfWeek,
  starInWeek,
  restoreTask,
  runRollover,
  tasksFor,
  useStore,
  type Task,
} from './store'

type Selected = ISODate | 'later'

interface ToastState {
  msg: string
  undo?: () => void
  open?: () => void
  meta?: ToastMeta
}

const STRIP_DAYS = '.strip-day:not(.strip-later)'
// główny cel nad dniem jest ten sam każdego dnia, więc przy przesuwaniu zostaje na miejscu
const BOARD_PARTS = '.col--active'

export default function App() {
  const { tasks, settings } = useStore()
  const focus = useFocus()
  const [now, setNow] = useState(today)
  // ?day=RRRR-MM-DD otwiera plan na wskazanym dniu (np. pierwszy dzień kupionego planu)
  const [firstDay] = useState(() => {
    const day = new URLSearchParams(location.search).get('day')
    if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return today()
    history.replaceState(null, '', location.pathname)
    return day
  })
  const [week, setWeek] = useState(() => weekStart(firstDay))
  const [starsOver, setStarsOver] = useState(false)
  const [selected, setSelected] = useState<Selected>(firstDay)
  // zmiana tygodnia: gwiazda przy celu odlatuje i wraca
  const [starFly, setStarFly] = useState(false)
  const firstWeek = useRef(true)
  // plan kupiony jako gość trafia do zadań konta po zalogowaniu
  useEffect(() => restoreOwnedPlans(), [settings.user?.email])
  // pliki dodane bez sieci albo przed zalogowaniem idą na serwer przy pierwszej okazji
  useEffect(() => void flushUploads(), [settings.user?.email])

  useEffect(() => {
    if (firstWeek.current) return void (firstWeek.current = false)
    setStarFly(true)
    const t = setTimeout(() => setStarFly(false), 950)
    return () => clearTimeout(t)
  }, [week])
  // wejście z przypomnienia: ?task=<id> otwiera od razu to zadanie
  const [openId, setOpenId] = useState<string | null>(() => {
    const params = new URLSearchParams(location.search)
    const id = params.get('task')
    if (!id) return null
    params.delete('task')
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : ''))
    return id
  })
  useEffect(() => {
    const open = (e: Event) => setOpenId((e as CustomEvent<string>).detail)
    window.addEventListener('planline:open-task', open)
    return () => window.removeEventListener('planline:open-task', open)
  }, [])
  const [showWorkshop, setShowWorkshop] = useState(false)
  const [showStars, setShowStars] = useState(false)
  // podsumowanie tygodnia albo miesiąca; ?report=week|month przychodzi z powiadomienia
  const [cleanup, setCleanup] = useState(cleanupFromUrl)
  const [report, setReport] = useState<{ kind: 'week' | 'month'; at?: string } | null>(() => {
    const params = new URLSearchParams(location.search)
    const kind = params.get('report')
    if (kind !== 'week' && kind !== 'month') return null
    const at = /^\d{4}-\d{2}-\d{2}$/.test(params.get('at') ?? '') ? params.get('at')! : undefined
    params.delete('report')
    params.delete('at')
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : ''))
    return { kind, at }
  })
  useEffect(() => {
    const open = (e: Event) => setReport((e as CustomEvent<{ kind: 'week' | 'month'; at?: string }>).detail)
    window.addEventListener('planline:open-report', open)
    return () => window.removeEventListener('planline:open-report', open)
  }, [])
  const social = useSocial()
  const unread = totalUnread(social)
  useEffect(() => {
    trackProposals()
    initSocial()
    initSync()
  }, [])
  // jeden panel po prawej naraz: rozmowy albo szczegóły zadania
  useEffect(() => {
    if (openId) closeSocial()
  }, [openId])
  useEffect(() => {
    if (social.open) setOpenId(null)
  }, [social.open])
  const [picked, setPicked] = useState<Set<string>>(() => new Set())
  const [showSettings, setShowSettings] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [toastState, setToastState] = useState<ToastState | null>(null)
  const toastTimer = useRef<number>(undefined)

  const toast = useCallback((msg: string, undo?: () => void, open?: () => void, meta?: ToastMeta) => {
    setToastState({ msg, undo, open, meta })
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastState(null), undo || open ? 6000 : 3500)
  }, [])

  useEffect(() => {
    setNotifier(toast)
    const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500))
    idle(() => void preloadFx().catch(() => {}))
  }, [toast])

  // Zmiana dnia (północ, powrót do karty): przenieś zaległe zadania.
  useEffect(() => {
    const tick = () => {
      setNow(today())
      runRollover()
    }
    tick()
    const id = setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const sync = useCallback(async () => {
    if (!g.hasToken()) return
    setSyncing(true)
    try {
      const to = addDays(week, 7)
      mergeGoogleEvents(week, to, await g.listEvents(week, to))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setSyncing(false)
    }
  }, [week, toast])

  useEffect(() => {
    if (!settings.googleConnected) return
    sync()
    const id = setInterval(sync, 5 * 60_000)
    return () => clearInterval(id)
  }, [settings.googleConnected, sync])

  const days = weekDays(week)
  const isOff = (d: ISODate) => isDayOff(d, settings)
  // sąsiednie wolne dni łączą się w jeden szary blok (wybrany wolny dzień jest jego ciemniejszą częścią)
  const joins = (d: ISODate, side: 1 | -1) => {
    const other = addDays(d, side)
    return isOff(other) && d !== (side < 0 ? days[0] : days[6])
  }
  const openTask = tasks.find((t) => t.id === openId) ?? null
  const streak = useMemo(() => starStreak(tasks), [tasks])
  const stars = northStarsOfWeek(tasks, week)
  const starsDone = stars.filter((t) => t.done).length
  const needsReconnect = settings.googleConnected && !g.hasToken()

  const goWeek = (delta: number) => {
    const next = addDays(week, delta * 7)
    setWeek(next)
    if (selected !== 'later') setSelected(addDays(selected, delta * 7))
  }
  const goToday = () => {
    setWeek(weekStart(now))
    setSelected(now)
  }
  // zmiana tygodnia przyciskami: stare dni odlatują, nowe wjeżdżają z drugiej strony
  // „później” i główny cel stoją w miejscu - jadą tylko dni tygodnia i lista zadań
  const boardParts = () => Array.from(boardRef.current?.querySelectorAll<HTMLElement>(BOARD_PARTS) ?? [])
  const sliders = () => [...Array.from(stripRef.current?.querySelectorAll<HTMLElement>(STRIP_DAYS) ?? []), ...boardParts()]
  const slideWeek = (delta: 1 | -1) => slideSwap(sliders, delta, () => goWeek(delta))
  const slideToday = () => {
    const target = weekStart(now)
    if (target === week) return goToday()
    slideSwap(sliders, target > week ? 1 : -1, goToday)
  }
  const stepDay = (delta: number) => {
    if (selected === 'later') return false
    // dni wolne przeskakujemy, chyba że coś w nich zaplanowano; dotknięciem na pasku dni nadal da się w nie wejść
    const step = delta > 0 ? 1 : -1
    let next = addDays(selected, step)
    for (let i = 0; i < 14 && isOff(next) && !tasks.some((t) => t.date === next); i++) next = addDays(next, step)
    setSelected(next)
    setWeek(weekStart(next))
    // przejście przez granicę tygodnia (np. z niedzieli na poniedziałek): dni na pasku też wjeżdżają z boku
    if (weekStart(next) !== week) queueMicrotask(() => slideIn(Array.from(stripRef.current?.querySelectorAll<HTMLElement>(STRIP_DAYS) ?? []), delta > 0 ? 1 : -1))
  }
  // telefon: przesunięcie planu zmienia dzień, przesunięcie paska dni - tydzień
  const goalText = settings.mainGoal?.text || ''
  const boardRef = useRef<HTMLElement>(null)
  const stripRef = useRef<HTMLElement>(null)
  useSwipe(boardRef, stepDay, BOARD_PARTS)
  useSwipe(stripRef, (delta) => {
    goWeek(delta)
    slideIn(boardParts(), delta)
  }, STRIP_DAYS)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (showWorkshop) return
      if (showSettings) setShowSettings(false)
      else if (picked.size) setPicked(new Set())
      else setOpenId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showSettings, showWorkshop, picked])

  const togglePick = useCallback((id: string) => {
    setPicked((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }, [])
  const clearPicked = useCallback(() => setPicked(new Set()), [])
  // Przytrzymany Ctrl/⌘ odsłania kwadratowe pola zaznaczania.
  const [modKey, setModKey] = useState(false)
  useEffect(() => {
    const down = (e: KeyboardEvent) => (e.key === 'Control' || e.key === 'Meta') && setModKey(true)
    const up = (e: KeyboardEvent) => (e.key === 'Control' || e.key === 'Meta') && setModKey(false)
    const off = () => setModKey(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', off)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', off)
    }
  }, [])

  const pickedTasks = tasks.filter((t) => picked.has(t.id))

  const relogin = async () => {
    try {
      await signIn()
    } catch (e) {
      toast((e as Error).message)
    }
  }

  // zaproszenie do przestrzeni prowadzi prosto do logowania; pozostali niezalogowani widzą stronę główną
  if (!settings.user && !settings.skippedLogin) return social.invite ? <Login /> : <Landing />

  const col = (date: ISODate | null) => (
    <DayColumn
      key={date ?? 'later'}
      date={date}
      tasks={tasks}
      selectedId={openId}
      picked={picked}
      picking={modKey}
      onPick={togglePick}
      active={(date ?? 'later') === selected}
      onOpen={setOpenId}
    />
  )

  return (
    <div className={`app ${openTask || social.open ? 'app--panel' : ''}`}>
      <div
        className="main"
        onClick={(e) => {
          // klik w puste miejsce planu (bez akcji) chowa panel boczny
          if (!openId && !social.open) return
          if ((e.target as HTMLElement).closest('button, a, input, textarea, select, label, summary, .task, .quickadd, [role="button"], [role="checkbox"], [role="menu"], [role="dialog"]')) return
          setOpenId(null)
          closeSocial()
        }}
      >
        <header className="topbar">
          <a className="brand" href="./" aria-label="Planline">
            <img className="brand-full" src="./logo-full.svg" alt="" height={28} />
            <span className="brand-mark">
              <Logo size={32} />
            </span>
          </a>
          <nav className="weeknav" aria-label={t('Nawigacja po tygodniach')}>
            <button className="iconbtn" onClick={() => slideWeek(-1)} aria-label={t('Poprzedni tydzień')}>
              <ChevLeft />
            </button>
            <button className="btn btn--ghost weeknav-today" onClick={slideToday}>
              {t('Dziś')}
            </button>
            <button className="iconbtn" onClick={() => slideWeek(1)} aria-label={t('Następny tydzień')}>
              <ChevRight />
            </button>
            <span className="weeknav-label">{monthLabel(days[3])}</span>
          </nav>
          <div className="topbar-right">
            {needsReconnect && (
              <button className="chip chip--warn" onClick={relogin} title={t('Dostęp do Kalendarza Google wygasł - odnów go, żeby pobrać nowe spotkania')}>
                {t('Odnów kalendarz')}
              </button>
            )}
            {syncing && <img className="syncgif" src="./logo-loader.gif" alt={t('Synchronizuję')} width={28} height={28} />}
            {focus.active ? (
              <div className={`focuspill ${isRunning(focus) ? 'is-running' : ''}`}>
                <button className="focuspill-time" onClick={() => openFocus()} aria-label={t('Tryb skupienia, pozostało {time}', { time: formatClock(secondsLeft(focus)) })} title={t('Tryb skupienia')}>
                  {formatClock(secondsLeft(focus))}
                </button>
                <button
                  className={`focuspill-play ${quickOn(focus) ? 'is-on' : ''}`}
                  onClick={quickToggle}
                  aria-label={quickOn(focus) ? t('Wstrzymaj') : focus.playStartsTimer ? t('Włącz muzykę i minutnik') : t('Włącz muzykę')}
                  onMouseEnter={(e) => focus.station && setPeek(e.currentTarget)}
                  onMouseLeave={() => setPeek(null)}
                  onFocus={(e) => focus.station && setPeek(e.currentTarget)}
                  onBlur={() => setPeek(null)}
                >
                  {quickOn(focus) ? <Pause width={14} height={14} /> : <Play width={14} height={14} />}
                </button>
              </div>
            ) : (
              <button className="focusbtn" onClick={() => openFocus()} aria-label={t('Tryb skupienia')} title={t('Tryb skupienia')}>
                <Timer width={18} height={18} />
                <span>{t('Fokus')}</span>
              </button>
            )}
            <button className="iconbtn social-btn" onClick={() => (social.open ? window.dispatchEvent(new Event('planline:social-leave')) : openSocial())} aria-label={unread ? t('Przestrzenie, nieprzeczytane: {n}', { n: unread }) : t('Przestrzenie')} title={t('Przestrzenie - rozmowy i propozycje zadań')}>
              <Spaces />
              {unread > 0 && <span className="social-badge">{unread > 99 ? '99+' : unread}</span>}
            </button>
            <button className="iconbtn" onClick={() => setShowSettings(true)} aria-label={t('Ustawienia i konto')}>
              {settings.user ? <Avatar user={settings.user} /> : <Gear />}
            </button>
          </div>
        </header>

        <nav className="strip" aria-label={t('Dni tygodnia')} ref={stripRef}>
          {days.map((d) => {
            const dayTasks = tasksFor(tasks, d)
            const left = dayTasks.filter((t) => !t.done).length
            const starCount = Math.min(3, dayTasks.filter((t) => t.northStar).length)
            return (
              <button
                key={d}
                className={`strip-day ${d === selected ? 'is-active' : ''} ${d === now ? 'is-today' : ''} ${isOff(d) ? `is-off ${joins(d, -1) ? 'is-off-prev' : ''} ${joins(d, 1) ? 'is-off-next' : ''}` : ''}`}
                aria-current={d === selected ? 'date' : undefined}
                onClick={() => setSelected(d)}
              >
                <small>{weekdayShort(d)}</small>
                <strong>{dayNum(d)}</strong>
                {starCount ? (
                  <span className="strip-stars" aria-label={`North Star: ${starCount}`}>
                    {Array.from({ length: starCount }, (_, n) => (
                      <Star key={n} filled width={9} height={9} />
                    ))}
                  </span>
                ) : (
                  <i className={left ? 'has' : ''} />
                )}
              </button>
            )
          })}
          <button
            className={`strip-day strip-later ${selected === 'later' ? 'is-active' : ''}`}
            onClick={() => setSelected('later')}
            aria-label={t('Później')}
          >
            <small>{t('później')}</small>
            <strong>
              <Inbox width={20} height={20} />
            </strong>
            <i className={tasksFor(tasks, null).some((t) => !t.done) ? 'has' : ''} />
          </button>
        </nav>

        <section
          className={`stars ${starsOver ? 'stars--over' : ''}`}
          aria-label={t('North Star tygodnia')}
          // komputer: zadanie przeciągnięte tutaj staje się kluczowym zadaniem tygodnia
          onDragOver={(e) => {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'move'
            setStarsOver(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setStarsOver(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setStarsOver(false)
            const ids = e.dataTransfer.getData('text/plain')
            // zadanie spoza tego tygodnia ląduje na dziś, a w innym tygodniu - na jego pierwszym dniu
            const day = weekStart(today()) === week ? today() : week
            if (ids) starInWeek(ids.split(','), week, day)
          }}
        >
          <div className="stars-head">
            <Star filled width={16} height={16} />
            <button className="stars-title" onClick={() => setShowStars(true)} title={settings.mainGoal?.text ? t('Główny cel: {goal}', { goal: settings.mainGoal.text }) : t('Czym jest North Star? Nazwij swój główny cel')}>
              North Star
            </button>
            <span className="stars-count" title={t('Ukończone: {done} z {total} · limit tygodnia: {max}', { done: starsDone, total: stars.length, max: settings.maxNorthStars })}>
              {stars.length}/{settings.maxNorthStars}
            </span>
            <StreakChip n={streak.current} />
            <button className="stars-plan" onClick={() => setShowWorkshop(true)}>
              {stars.length ? t('Zmień') : t('Ustal')}
            </button>
          </div>
          {settings.weekGoals[week] && (
            <p className="stars-goal" title={settings.weekGoals[week]}>
              {t('Cel:')} {settings.weekGoals[week]}
            </p>
          )}
          <div className="stars-slots">
            {stars.map((t) => (
              <button key={t.id} className={`stars-item ${t.done ? 'is-done' : ''}`} onClick={() => setOpenId(t.id)}>
                <Star filled width={14} height={14} />
                <small>{weekdayShort(t.date!)}</small>
                <span>{t.title}</span>
              </button>
            ))}
            {Array.from({ length: Math.max(0, settings.maxNorthStars - stars.length) }, (_, i) => (
              <button key={i} className="stars-slot" onClick={() => setShowWorkshop(true)}>
                <Plus width={14} height={14} />
                <span>{starsOver && i === 0 ? t('Upuść, żeby dodać jako kluczowe') : t('Kluczowe zadanie tygodnia')}</span>
              </button>
            ))}
          </div>
        </section>

        <main
          className="board"
          ref={boardRef}
        >
          {/* główny cel jest jeden dla wszystkich dni - stoi nad dniem i nie zmienia się przy przesuwaniu */}
          <button className="col-goal" onClick={() => setShowStars(true)} aria-label={goalText ? `North Star: ${goalText}` : t('North Star: nazwij swój główny cel')}>
            <span className={`task-starmark ${starFly ? 'is-flying' : ''}`}>
              <Star filled width={15} height={15} />
              <Star3D />
            </span>
            <span className="col-goal-text">{goalText || t('Nazwij swój główny cel')}</span>
            <StreakChip n={streak.current} />
            <ChevRight width={14} height={14} />
          </button>
          {days.slice(0, 5).map(col)}
          <div className="col-stack">
            {col(days[5])}
            {col(days[6])}
            {col(null)}
          </div>
        </main>

        <div className="composer" hidden={pickedTasks.length > 0}>
          <div className={`composer-row${social.open ? ' is-social' : ''}`}>
            <QuickAdd
              key={selected}
              date={selected === 'later' ? null : selected}
              variant="bar"
              placeholder={t('Dodaj zadanie · np. 13:00 60m Call')}
            />
            {/* telefon: przestrzenie jako przycisk obok pola; chowa się, gdy piszesz zadanie */}
            <button className="composer-chat" onClick={() => (social.open ? window.dispatchEvent(new Event('planline:social-leave')) : openSocial())} aria-label={unread ? t('Przestrzenie, nieprzeczytane: {n}', { n: unread }) : t('Przestrzenie - rozmowy i wspólne zadania')}>
              {social.open ? <Close width={24} height={24} /> : <Spaces width={24} height={24} />}
              {unread > 0 && !social.open && <span className="social-badge">{unread > 99 ? '99+' : unread}</span>}
            </button>
          </div>
        </div>
      </div>

      {openTask && (
        <DetailPanel
          key={openTask.id}
          task={openTask}
          onClose={() => setOpenId(null)}
          onOpenSettings={() => setShowSettings(true)}
          toast={toast}
          onDeleted={(task: Task) => {
            setOpenId(null)
            toast(t('Usunięto zadanie.'), () => restoreTask(task))
          }}
        />
      )}

      {(pickedTasks.length > 0 || modKey) && <BulkBar tasks={pickedTasks} onClear={clearPicked} toast={toast} />}

      {focus.active && <FocusView />}

      {social.open && <SocialPanel toast={toast} onOpenTask={setOpenId} />}
      {showStars && (
        <StarsSheet
          onClose={() => setShowStars(false)}
          onOpenTask={setOpenId}
          onReport={(kind) => {
            setShowStars(false)
            setReport({ kind })
          }}
        />
      )}
      {cleanup && settings.user && <CleanupDialog ask={cleanup} onClose={() => setCleanup(null)} toast={toast} />}
      {report && <ReportSheet initial={report.kind} at={report.at} onClose={() => setReport(null)} />}
      {showWorkshop && <StarWorkshop week={week} onClose={() => setShowWorkshop(false)} toast={toast} />}
      {showSettings && (
        <SettingsSheet onClose={() => setShowSettings(false)} onSync={sync} syncing={syncing} toast={toast} />
      )}

      <IconAsk />
      {toastState && (
        <div className={`toast ${toastState.meta ? 'toast--rich' : ''}`} role="status">
          {toastState.meta?.icon && <span className="toast-icon">{toastState.meta.icon === 'spaces' ? <Spaces width={18} height={18} /> : toastState.meta.icon === 'bell' ? <Bell width={18} height={18} /> : toastState.meta.icon === 'flame' ? <Flame width={18} height={18} /> : <Chat width={18} height={18} />}</span>}
          <span className="toast-text">
            {toastState.meta?.title && <b>{toastState.meta.title}</b>}
            <span>{toastState.msg}</span>
          </span>
          {toastState.open && (
            <button
              onClick={() => {
                toastState.open!()
                setToastState(null)
              }}
            >
              {t('Otwórz')}
            </button>
          )}
          {toastState.undo && (
            <button
              onClick={() => {
                toastState.undo!()
                setToastState(null)
              }}
            >
              {t('Cofnij')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Seria domkniętych tygodni - widać ją tylko, gdy jest czym się pochwalić. */
function StreakChip({ n }: { n: number }) {
  if (n < 1) return null
  return (
    <span className="streak-chip" title={t('Seria: tygodnie z rzędu ze zrobionymi wszystkimi kluczowymi zadaniami')}>
      <Flame width={14} height={14} />
      {n}
    </span>
  )
}
