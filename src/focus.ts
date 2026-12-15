import type { SkyTheme } from './focusSky'
import { t } from './i18n'
import { useSyncExternalStore } from 'react'
import { today, type ISODate } from './dates'
import { notify } from './notify'
import { getState } from './store'

/**
 * Tryb skupienia: minutnik (skupienie / przerwa) powiązany opcjonalnie z zadaniem
 * oraz muzyka z YouTube. Stan żyje poza Reactem, żeby minutnik szedł dalej,
 * gdy widok jest zwinięty do paska.
 */
export interface Station {
  /** `v:<id filmu>` albo `l:<id playlisty>` */
  key: string
  label: string
}

export interface FocusState {
  /** sesja istnieje (widok może być zwinięty) */
  active: boolean
  /** pełnoekranowy widok jest otwarty */
  open: boolean
  taskId: string | null
  mode: 'focus' | 'break'
  focusMin: number
  breakMin: number
  /** znacznik czasu końca, gdy minutnik biegnie */
  endsAt: number | null
  /** pozostałe sekundy, gdy minutnik stoi */
  remaining: number
  /** minuty skupienia na dzień */
  log: Record<ISODate, number>
  station: string | null
  playing: boolean
  volume: number
  /** przycisk ▶ na górnym pasku włącza razem z muzyką także minutnik */
  playStartsTimer: boolean
  custom: Station[]
  /** tło widoku skupienia */
  scene: SkyTheme
  now: number
  /** podgląd odtwarzacza przy przycisku muzyki (gdy widok jest zwinięty) */
  peek: { top: number; right: number } | null
}

export const STATIONS: Station[] = [
  { key: 'v:RG2IK8oRZNA', label: t('Muzyka do pracy {n}', { n: 1 }) },
  { key: 'v:LKrsUP3-nBo', label: t('Muzyka do pracy {n}', { n: 2 }) },
  { key: 'v:UDTmUzu05BE', label: t('Muzyka do pracy {n}', { n: 3 }) },
  { key: 'v:_4kHxtiuML0', label: t('Muzyka do pracy {n}', { n: 4 }) },
  { key: 'v:F5lPywAN5cw', label: t('Muzyka do pracy {n}', { n: 5 }) },
]

const KEY = 'planline:focus'

function load(): FocusState {
  const base: FocusState = {
    active: false,
    open: false,
    taskId: null,
    mode: 'focus',
    focusMin: 25,
    breakMin: 5,
    endsAt: null,
    remaining: 25 * 60,
    log: {},
    station: null,
    playing: false,
    volume: 60,
    playStartsTimer: true,
    custom: [],
    scene: 'sky',
    now: Date.now(),
    peek: null,
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    // po przeładowaniu strony minutnik biegnie dalej, ale muzyka wymaga kliknięcia (autoodtwarzanie)
    const next: FocusState = { ...base, ...saved, open: false, playing: false, peek: null, now: Date.now() }
    // stacja zapisana przed zmianą listy mogła zniknąć
    if (next.station && ![...STATIONS, ...next.custom].some((s) => s.key === next.station)) next.station = null
    return next
  } catch {
    return base
  }
}

let state = load()
const listeners = new Set<() => void>()

function set(patch: Partial<FocusState>) {
  state = { ...state, ...patch, now: Date.now() }
  try {
    const { open: _open, now: _now, peek: _peek, ...persist } = state
    localStorage.setItem(KEY, JSON.stringify(persist))
  } catch {
    /* tryb prywatny */
  }
  listeners.forEach((l) => l())
}

export const useFocus = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

export const totalSeconds = (s: FocusState) => (s.mode === 'focus' ? s.focusMin : s.breakMin) * 60
export const secondsLeft = (s: FocusState) =>
  s.endsAt ? Math.max(0, Math.ceil((s.endsAt - s.now) / 1000)) : s.remaining
export const isRunning = (s: FocusState) => s.endsAt !== null
export const formatClock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
export const focusedToday = (s: FocusState) => s.log[today()] ?? 0

/** Dopisuje do dziennika czas, który faktycznie upłynął w bieżącym odcinku skupienia. */
function logElapsed(): Record<ISODate, number> {
  if (state.mode !== 'focus') return state.log
  const minutes = Math.floor((totalSeconds(state) - secondsLeft(state)) / 60)
  if (minutes <= 0) return state.log
  const d = today()
  return { ...state.log, [d]: (state.log[d] ?? 0) + minutes }
}

/** Otwiera tryb skupienia; z `taskId` ustawia zadanie i jego czas trwania jako długość sesji. */
export function openFocus(taskId?: string) {
  if (taskId && taskId !== state.taskId) {
    const task = getState().tasks.find((t) => t.id === taskId)
    const focusMin = task?.duration ? Math.min(180, task.duration) : state.focusMin
    set({ active: true, open: true, taskId, mode: 'focus', focusMin, endsAt: null, remaining: focusMin * 60, log: logElapsed() })
  } else {
    set({ active: true, open: true })
  }
}
export const minimizeFocus = () => set({ open: false })

/** Kończy sesję: zatrzymuje minutnik i muzykę. */
export function stopFocus() {
  set({
    active: false,
    open: false,
    log: logElapsed(),
    endsAt: null,
    mode: 'focus',
    remaining: state.focusMin * 60,
    playing: false,
  })
}

export const setFocusTask = (taskId: string | null) => set({ taskId })

export function startTimer() {
  const left = secondsLeft(state) || totalSeconds(state)
  set({ endsAt: Date.now() + left * 1000, remaining: left })
}
export const pauseTimer = () => set({ remaining: secondsLeft(state), endsAt: null })
export const resetTimer = () => set({ log: logElapsed(), endsAt: null, remaining: totalSeconds(state) })

export function setMode(mode: 'focus' | 'break') {
  if (mode === state.mode) return
  const log = logElapsed()
  set({ mode, log, endsAt: null, remaining: (mode === 'focus' ? state.focusMin : state.breakMin) * 60 })
}

export function setMinutes(minutes: number) {
  const m = Math.min(180, Math.max(1, Math.round(minutes)))
  set({
    ...(state.mode === 'focus' ? { focusMin: m } : { breakMin: m }),
    log: logElapsed(),
    endsAt: null,
    remaining: m * 60,
  })
}

// --- muzyka ---

export const playStation = (key: string) => set({ station: key, playing: true })
let peekTimer: ReturnType<typeof setTimeout> | undefined
/** Pokazuje podgląd pod wskazanym przyciskiem; null chowa go z krótką zwłoką, żeby dało się na niego najechać. */
export function setPeek(anchor: HTMLElement | null) {
  clearTimeout(peekTimer)
  if (!anchor) {
    peekTimer = setTimeout(() => state.peek && set({ peek: null }), 180)
    return
  }
  const r = anchor.getBoundingClientRect()
  set({ peek: { top: Math.round(r.bottom + 8), right: Math.max(8, Math.round(window.innerWidth - r.right)) } })
}
export const keepPeek = () => clearTimeout(peekTimer)
export const setScene = (scene: SkyTheme) => set({ scene })
export const setPlaying = (playing: boolean) => set({ playing })
export const setVolume = (volume: number) => set({ volume })
export const setPlayStartsTimer = (on: boolean) => set({ playStartsTimer: on })

/** Czy przycisk ▶ na pasku pokazuje „pauzę”: gra muzyka albo (gdy minutnik jest z nim powiązany) biegnie czas. */
export const quickOn = (s: FocusState) => s.playing || (s.playStartsTimer && isRunning(s))

/** Przycisk ▶ na górnym pasku: jednym kliknięciem muzyka i minutnik (minutnik tylko, gdy jest powiązany). */
export function quickToggle() {
  const timer = state.playStartsTimer
  if (quickOn(state)) {
    set({ playing: false, ...(timer && isRunning(state) ? { remaining: secondsLeft(state), endsAt: null } : {}) })
    return
  }
  const left = secondsLeft(state) || totalSeconds(state)
  set({
    station: state.station ?? STATIONS[0].key,
    playing: true,
    ...(timer && !isRunning(state) ? { endsAt: Date.now() + left * 1000, remaining: left } : {}),
  })
}

/** Rozpoznaje link do filmu, transmisji albo playlisty YouTube. */
export function parseYouTube(url: string): string | null {
  const u = url.trim()
  const list = /[?&]list=([\w-]{10,})/.exec(u)
  const video =
    /(?:youtu\.be\/|\/(?:embed|live|shorts)\/|[?&]v=)([\w-]{11})(?![\w-])/.exec(u) ?? /^([\w-]{11})$/.exec(u)
  if (video) return `v:${video[1]}`
  if (list) return `l:${list[1]}`
  return null
}

export function addCustomStation(url: string, label: string): string | null {
  const key = parseYouTube(url)
  if (!key) return null
  const known = [...STATIONS, ...state.custom].some((s) => s.key === key)
  set({
    custom: known ? state.custom : [...state.custom, { key, label: label.trim() || t('Moja muzyka {n}', { n: state.custom.length + 1 }) }],
    station: key,
    playing: true,
  })
  return key
}
export const removeCustomStation = (key: string) =>
  set({
    custom: state.custom.filter((s) => s.key !== key),
    ...(state.station === key ? { station: null, playing: false } : {}),
  })

export const embedUrl = (key: string, autoplay = true) => {
  const [kind, id] = [key.slice(0, 1), key.slice(2)]
  const params = `autoplay=${autoplay ? 1 : 0}&enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`
  return kind === 'l'
    ? `https://www.youtube-nocookie.com/embed/videoseries?list=${id}&${params}`
    : `https://www.youtube-nocookie.com/embed/${id}?${params}`
}
export const thumbUrl = (key: string) => (key.startsWith('v:') ? `https://i.ytimg.com/vi/${key.slice(2)}/mqdefault.jpg` : null)

// --- zegar ---

function chime() {
  try {
    const ctx = new AudioContext()
    ;[660, 880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = freq
      osc.connect(gain).connect(ctx.destination)
      const t = ctx.currentTime + i * 0.22
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
      osc.start(t)
      osc.stop(t + 0.65)
    })
    setTimeout(() => ctx.close(), 2000)
  } catch {
    /* brak dźwięku - zostaje komunikat */
  }
}

const baseTitle = document.title
// tytuł przywracamy tylko po własnym odliczaniu - /vsl, /privacy i /terms mają swoje tytuły
let titled = false

setInterval(() => {
  if (!state.endsAt) {
    if (titled) document.title = baseTitle
    titled = false
    return
  }
  if (Date.now() < state.endsAt) {
    set({})
    titled = true
    document.title = `${formatClock(secondsLeft(state))} · ${state.mode === 'focus' ? t('Skupienie') : t('Przerwa')}`
    return
  }
  chime()
  if (state.mode === 'focus') {
    const d = today()
    set({
      log: { ...state.log, [d]: (state.log[d] ?? 0) + state.focusMin },
      mode: 'break',
      endsAt: null,
      remaining: state.breakMin * 60,
    })
    notify(t('Sesja skupienia zakończona - czas na przerwę.'))
  } else {
    set({ mode: 'focus', endsAt: null, remaining: state.focusMin * 60 })
    notify(t('Koniec przerwy - wracamy do pracy.'))
  }
}, 500)
