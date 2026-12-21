import { t } from './i18n'
import { useSyncExternalStore } from 'react'
import { guessCountry, holidayName, type Country } from './holidays'
import type { Enrollment } from './doers/core'
import { addDays, dayMonth, fromISO, toISO, today, weekStart, type ISODate } from './dates'
import { notify } from './notify'
import { parseInput } from './parse'

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

/** Jak często zadanie wraca: po odhaczeniu pojawia się jego kolejne wystąpienie. */
export type Repeat = 'daily' | 'weekdays' | 'weekly' | 'monthly'
export const REPEATS: [Repeat, string][] = [
  ['daily', t('Codziennie')],
  ['weekdays', t('W dni robocze')],
  ['weekly', t('Co tydzień')],
  ['monthly', t('Co miesiąc')],
]

/** Opis pliku dodanego do zadania - sama treść leży w pamięci przeglądarki i (po zalogowaniu) na serwerze. */
export interface TaskFile {
  id: string
  name: string
  size: number
  type: string
}

export interface Task {
  id: string
  title: string
  /** null = „Później” (bez daty) */
  date: ISODate | null
  time: string | null
  duration: number | null
  done: boolean
  northStar: boolean
  kind: 'task' | 'meet'
  notes: string
  files?: TaskFile[]
  /** Ikona przy zadaniu: id wybranej, 'none' = bez ikony, brak = dobierana po tytule. */
  icon?: string
  checklist: ChecklistItem[]
  order: number
  /** Zadanie powtarzane - kolejne wystąpienie powstaje, gdy to zostanie ukończone. */
  repeat?: Repeat
  /** Jedno z trzech ważnych zadań dnia w wyzwaniu DOERS. */
  doers?: boolean
  /** Pierwotny dzień zadania, jeśli zostało automatycznie przeniesione. */
  rolledFrom?: ISODate
  /** Przypomnienie: ile minut przed godziną zadania (0 = o czasie). */
  remind?: number | null
  meetLink?: string
  room?: string
  organizer?: string
  attendees?: string[]
  gEventId?: string
  gHtmlLink?: string
  /** Wydarzenie pobrane z Google - tytuł i termin są tylko do odczytu. */
  gSynced?: boolean
  /** Zadanie przyjęte z propozycji w przestrzeni - id propozycji i kto ją wysłał. */
  proposalId?: number
  /** zadanie wzięte z listy przestrzeni */
  spaceTaskId?: number
  proposedBy?: string
  /** Czas ostatniej zmiany (ms) - rozstrzyga, która wersja wygrywa przy synchronizacji urządzeń. */
  u?: number
}

export interface User {
  name: string
  email: string
  picture?: string
}

export interface MainGoal {
  text: string
  /** termin, jeśli cel go ma */
  by: ISODate | null
  /** czas zmiany - do synchronizacji między urządzeniami */
  u: number
}

export interface Settings {
  rollover: boolean
  googleClientId: string
  googleConnected: boolean
  lastSync: number | null
  /** Zalogowane konto Google. */
  user: User | null
  /** Użytkownik wybrał pracę bez logowania - nie pokazujemy ekranu powitalnego. */
  skippedLogin: boolean
  /** Dźwięki przy oznaczeniu North Star i ukończeniu zadania (domyślnie włączone). */
  sounds?: boolean
  /** Ikony dobierane po tytule zadania: brak = jeszcze nie pytaliśmy. */
  taskIcons?: boolean
  /** Maksymalna liczba zadań North Star w jednym tygodniu. */
  maxNorthStars: number
  /** Cel tygodnia z warsztatu North Star (klucz: poniedziałek tygodnia). */
  weekGoals: Record<ISODate, string>
  /** North Star: jeden główny cel, do którego prowadzą kluczowe zadania. */
  mainGoal?: MainGoal | null
  /** Udział w wyzwaniu DOERS (7 dni, 3 zadania dziennie). */
  doers?: Enrollment | null
  /** Wydarzenia Google usunięte w Planline - synchronizacja ich nie przywraca. */
  hiddenEvents: string[]
  /** Dni oznaczone jako wolne - zaległe zadania ich nie zajmują, tylko przechodzą na następny dzień roboczy. */
  daysOff?: ISODate[]
  /** Święta ustawowe jako dni wolne: kod kraju albo 'off'; brak = kraj zgadnięty z urządzenia. */
  holidays?: Country | 'off'
  /** Soboty / niedziele są z góry dniami wolnymi (każdą z osobna można przywrócić jak święto). */
  satOff?: boolean
  sunOff?: boolean
  /** Święta i weekendy, które użytkownik sam oznaczył jako dni pracy. */
  daysOn?: ISODate[]
}

export interface State {
  tasks: Task[]
  settings: Settings
}

const KEY = 'planline:v1'

const defaults: State = {
  tasks: [],
  settings: { rollover: true, googleClientId: '', googleConnected: false, lastSync: null, user: null, skippedLogin: false, maxNorthStars: 3, weekGoals: {}, hiddenEvents: [] },
}

/** Każde konto ma własny zestaw zadań w tej przeglądarce; bez logowania - zestaw „guest”. */
const tasksKey = (email?: string | null) => `planline:tasks:${email ?? 'guest'}`

function readTasks(email?: string | null): Task[] | null {
  try {
    const raw = localStorage.getItem(tasksKey(email))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Długi myślnik w zapisanym celu zamieniamy na zwykły - także w celach zapisanych wcześniej albo na innym urządzeniu. */
const plainGoal = <G extends MainGoal | null | undefined>(g: G): G => (g && g.text.includes('\u2014') ? { ...g, text: g.text.replace(/\u2014/g, '-') } : g)

function load(): State {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    const settings: Settings = { ...defaults.settings, ...data.settings }
    settings.mainGoal = plainGoal(settings.mainGoal)
    // data.tasks - starszy format, w którym zadania leżały razem z ustawieniami
    return { tasks: readTasks(settings.user?.email) ?? data.tasks ?? [], settings }
  } catch {
    return defaults
  }
}

let state = load()
const listeners = new Set<() => void>()

/** Usunięte zadania (id → czas), żeby synchronizacja nie przywróciła ich z innego urządzenia. */
const deletedKey = (email?: string | null) => `planline:deleted:${email ?? 'guest'}`
function readDeleted(email?: string | null): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(deletedKey(email)) ?? '{}') ?? {}
  } catch {
    return {}
  }
}
let deleted = readDeleted(state.settings.user?.email)
export const getDeleted = () => deleted

const sameTask = (a: Task, b: Task) => JSON.stringify({ ...a, u: 0 }) === JSON.stringify({ ...b, u: 0 })

/** Oznacza czasem zmienione zadania i zapamiętuje usunięte. */
function stamp(before: Task[], after: Task[]): Task[] {
  const old = new Map(before.map((t) => [t.id, t]))
  const now = Date.now()
  let touched = false
  const next = { ...deleted }
  const tasks = after.map((t) => {
    const o = old.get(t.id)
    old.delete(t.id)
    if (o === t) return t
    if (o && sameTask(o, t)) return o
    if (next[t.id]) {
      delete next[t.id]
      touched = true
    }
    return { ...t, u: now }
  })
  for (const id of old.keys()) {
    next[id] = now
    touched = true
  }
  if (touched) deleted = next
  return tasks
}

function set(next: State, synced = false) {
  const sameUser = (state.settings.user?.email ?? null) === (next.settings.user?.email ?? null)
  if (!sameUser) deleted = readDeleted(next.settings.user?.email)
  else if (!synced && next.tasks !== state.tasks) next = { ...next, tasks: stamp(state.tasks, next.tasks) }
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify({ settings: state.settings }))
    localStorage.setItem(tasksKey(state.settings.user?.email), JSON.stringify(state.tasks))
    localStorage.setItem(deletedKey(state.settings.user?.email), JSON.stringify(deleted))
  } catch {
    /* brak miejsca / tryb prywatny - działamy dalej w pamięci */
  }
  listeners.forEach((l) => l())
}

/** Wynik scalenia z serwerem: zastępuje zadania bez oznaczania ich jako zmienione tutaj. */
export function applySynced(tasks: Task[], nextDeleted: Record<string, number>, mainGoal: MainGoal | null = state.settings.mainGoal ?? null, doers: Enrollment | null = state.settings.doers ?? null) {
  const kept = new Set(tasks.map((t) => t.id))
  // wydarzenie Google usunięte na innym urządzeniu - tutaj kalendarz też nie może go przywrócić
  const hide = state.tasks.filter((t) => t.gSynced && t.gEventId && !kept.has(t.id) && nextDeleted[t.id]).map((t) => t.gEventId!)
  const hiddenEvents = hide.length ? [...state.settings.hiddenEvents, ...hide].slice(-1000) : state.settings.hiddenEvents
  deleted = nextDeleted
  set({ tasks, settings: { ...state.settings, hiddenEvents, mainGoal: plainGoal(mainGoal), doers } }, true)
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Subskrypcja zmian poza Reactem (np. synchronizacja propozycji). */
export const subscribeStore = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useStore = () => useSyncExternalStore(subscribe, () => state)
export const getState = () => state

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

/** Zadania z notatki głosowej: gotowe pola, bez rozbioru tekstu. */
export function addVoiceTasks(list: { title: string; date: ISODate | null; time: string | null; duration: number | null; notes: string }[]): Task[] {
  const now = Date.now()
  const tasks: Task[] = list
    .filter((t) => t.title.trim())
    .map((t, i) => ({
      id: uid(),
      title: t.title.trim(),
      date: t.date,
      time: t.date ? t.time : null,
      duration: t.duration,
      done: false,
      northStar: false,
      kind: 'task',
      notes: t.notes.trim(),
      checklist: [],
      order: now + i,
    }))
  if (tasks.length) set({ ...state, tasks: [...state.tasks, ...tasks] })
  return tasks
}

export function addTask(raw: string, date: ISODate | null): Task | null {
  const p = parseInput(raw)
  if (!p.title) return null
  if (p.northStar && starLimitReached(date)) {
    p.northStar = false
    notify(limitMessage())
  }
  const task: Task = {
    id: uid(),
    title: p.title,
    date,
    time: date ? p.time : null,
    duration: p.duration,
    done: false,
    northStar: p.northStar,
    kind: 'task',
    notes: '',
    checklist: [],
    order: Date.now(),
  }
  set({ ...state, tasks: [...state.tasks, task] })
  return task
}

/** Dodaje gotowe zadania (np. kupiony plan). Pomija te, które już są albo zostały usunięte - można wołać wielokrotnie. */
export function importTasks(tasks: Task[]): number {
  const have = new Set(state.tasks.map((t) => t.id))
  const fresh = tasks.filter((t) => !have.has(t.id) && !deleted[t.id])
  if (fresh.length) set({ ...state, tasks: [...state.tasks, ...fresh] })
  return fresh.length
}

/** Zadanie przyjęte z propozycji innej osoby. */
export function addProposedTask(p: { title: string; date: ISODate | null; time: string | null; duration: number | null; proposalId?: number; spaceTaskId?: number; proposedBy: string; notes?: string }): string | null {
  if (p.proposalId && state.tasks.some((t) => t.proposalId === p.proposalId)) return null
  if (p.spaceTaskId && state.tasks.some((t) => t.spaceTaskId === p.spaceTaskId)) return null
  const task: Task = {
    id: uid(),
    title: p.title,
    date: p.date,
    time: p.date ? p.time : null,
    duration: p.duration,
    done: false,
    northStar: false,
    kind: 'task',
    notes: p.notes ?? '',
    checklist: [],
    order: Date.now(),
    proposalId: p.proposalId,
    spaceTaskId: p.spaceTaskId,
    proposedBy: p.proposedBy,
  }
  set({ ...state, tasks: [...state.tasks, task] })
  return task.id
}

/** Dzień kolejnego wystąpienia: pierwszy termin z rytmu zadania, który wypada po dzisiejszym dniu. */
export function nextRepeatDate(repeat: Repeat, from: ISODate, now: ISODate = today()): ISODate {
  const step = (s: ISODate): ISODate => {
    if (repeat === 'daily') return addDays(s, 1)
    if (repeat === 'weekly') return addDays(s, 7)
    if (repeat === 'weekdays') {
      let d = addDays(s, 1)
      while ([0, 6].includes(fromISO(d).getDay())) d = addDays(d, 1)
      return d
    }
    // co miesiąc: ten sam dzień miesiąca, a gdy go nie ma (np. 31.) - ostatni
    const d = fromISO(s)
    const last = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate()
    return toISO(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), last)))
  }
  let next = step(from)
  while (next <= now) next = step(next)
  return next
}

/** Zmienia zadania o podanych id; ukończenie zadania powtarzanego tworzy jego kolejne wystąpienie. */
function patchTasks(ids: Set<string>, patch: Partial<Task>): Task[] {
  const spawned: Task[] = []
  const tasks = state.tasks.map((t) => {
    if (!ids.has(t.id)) return t
    if (!patch.done || t.done || !t.repeat) return { ...t, ...patch }
    const date = nextRepeatDate(t.repeat, t.rolledFrom ?? t.date ?? today())
    spawned.push({
      id: uid(),
      title: t.title,
      date,
      time: t.time,
      duration: t.duration,
      done: false,
      northStar: t.northStar && !starLimitReached(date),
      kind: t.gEventId ? 'task' : t.kind,
      notes: t.notes,
      checklist: t.checklist.map((c) => ({ ...c, done: false })),
      order: Date.now() + spawned.length,
      repeat: t.repeat,
      room: t.room,
      meetLink: t.gEventId ? undefined : t.meetLink,
    })
    // rytm przechodzi na nowe zadanie - ponowne odhaczenie tego samego niczego nie dubluje
    return { ...t, ...patch, repeat: undefined }
  })
  if (spawned.length === 1) notify(t('Powtarzane zadanie wróci {date}.', { date: dayMonth(spawned[0].date!) }))
  else if (spawned.length) notify(t('Powtarzane zadania wrócą w kolejnych terminach ({n}).', { n: spawned.length }))
  return [...tasks, ...spawned]
}

export function updateTask(id: string, patch: Partial<Task>) {
  set({ ...state, tasks: patchTasks(new Set([id]), patch) })
}

/** Ręczna zmiana dnia - zadanie przestaje być oznaczone jako „przeniesione”. */
export function moveTask(id: string, date: ISODate | null) {
  set({
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === id
        ? { ...t, date, time: date ? t.time : null, rolledFrom: undefined, order: Date.now() }
        : t,
    ),
  })
}

export function deleteTask(id: string): Task | undefined {
  return deleteTasks([id])[0]
}

export function restoreTask(task: Task) {
  restoreTasks([task])
}

// --- akcje masowe ---

/** Przenosi zadania na dzień; wydarzenia z Google zostają w swoim terminie. Zwraca liczbę przeniesionych. */
export function moveTasks(ids: Iterable<string>, date: ISODate | null): number {
  const set_ = new Set(ids)
  let moved = 0
  const tasks = state.tasks.map((t, i) => {
    if (!set_.has(t.id) || t.gSynced) return t
    moved++
    return { ...t, date, time: date ? t.time : null, rolledFrom: undefined, order: Date.now() + i }
  })
  if (moved) set({ ...state, tasks })
  return moved
}

export function setTasksDone(ids: Iterable<string>, done: boolean) {
  const set_ = new Set(ids)
  set({ ...state, tasks: patchTasks(set_, { done }) })
}

export function deleteTasks(ids: Iterable<string>): Task[] {
  const set_ = new Set(ids)
  const removed = state.tasks.filter((t) => set_.has(t.id))
  // usunięte wydarzenia z Google zapamiętujemy, żeby kolejna synchronizacja ich nie przywróciła
  const hide = removed.filter((t) => t.gSynced && t.gEventId).map((t) => t.gEventId!)
  const hiddenEvents = hide.length ? [...state.settings.hiddenEvents, ...hide].slice(-1000) : state.settings.hiddenEvents
  set({ settings: { ...state.settings, hiddenEvents }, tasks: state.tasks.filter((t) => !set_.has(t.id)) })
  return removed
}

export function restoreTasks(tasks: Task[]) {
  const back = new Set(tasks.map((t) => t.gEventId))
  const hiddenEvents = state.settings.hiddenEvents.filter((id) => !back.has(id))
  set({ settings: { ...state.settings, hiddenEvents }, tasks: [...state.tasks, ...tasks] })
}

export function updateSettings(patch: Partial<Settings>) {
  set({ ...state, settings: { ...state.settings, ...patch } })
  if (patch.rollover) runRollover()
}

/**
 * Nieukończone zadania z minionych dni przeskakują na dziś.
 * Spotkania zostają w swoim dniu - spotkanie, które minęło, nie „przechodzi” na jutro.
 */
export function runRollover() {
  if (!state.settings.rollover) return
  const now = today()
  // dzień wolny jest omijany: zaległe zadania lądują w najbliższym dniu roboczym
  const target = nextWorkday(now)
  let changed = false
  const tasks = state.tasks.map((t) => {
    if (t.kind !== 'task' || t.done || !t.date || t.date >= now) return t
    changed = true
    return { ...t, date: target, time: null, rolledFrom: t.rolledFrom ?? t.date }
  })
  // bez nowego znacznika zmiany: przeniesienie starej kopii z dawno nieotwieranego urządzenia
  // nie może wygrać z odhaczeniem albo usunięciem zadania zrobionym później na innym urządzeniu
  if (changed) set({ ...state, tasks }, true)
}

let guessed: Country | null | undefined
/** Kraj, którego święta są dniami wolnymi (null = wyłączone albo nieznany). */
export const holidayCountry = (settings: Settings = state.settings): Country | null =>
  settings.holidays === 'off' ? null : (settings.holidays ?? (guessed === undefined ? (guessed = guessCountry()) : guessed))

/** Nazwa święta, przez które dzień jest wolny (o ile użytkownik nie oznaczył go jako dnia pracy). */
export const holidayOn = (date: ISODate, settings: Settings = state.settings): string | null =>
  (settings.daysOn ?? []).includes(date) ? null : holidayName(date, holidayCountry(settings))

/** Sobota albo niedziela wolna z ustawień (o ile użytkownik nie oznaczył tego dnia jako dnia pracy). */
const weekendRule = (date: ISODate, settings: Settings) => {
  const day = new Date(`${date}T12:00:00`).getDay()
  return (day === 6 && !!settings.satOff) || (day === 0 && !!settings.sunOff)
}
export const weekendOff = (date: ISODate, settings: Settings = state.settings) => !(settings.daysOn ?? []).includes(date) && weekendRule(date, settings)

export const isDayOff = (date: ISODate, settings: Settings = state.settings) =>
  (settings.daysOff ?? []).includes(date) || !!holidayOn(date, settings) || weekendOff(date, settings)

/** Pierwszy dzień od `from` włącznie, który nie jest wolny. */
export function nextWorkday(from: ISODate, settings: Settings = state.settings): ISODate {
  let day = from
  for (let i = 0; i < 366 && isDayOff(day, settings); i++) day = addDays(day, 1)
  return day
}

/** Oznacza dzień jako wolny albo zdejmuje to oznaczenie. Zwraca nowy stan (true = wolny). Zadań nie rusza. */
export function toggleDayOff(date: ISODate): boolean {
  const off = state.settings.daysOff ?? []
  const on = state.settings.daysOn ?? []
  if (isDayOff(date)) {
    // święto zostaje dniem pracy tylko dlatego, że użytkownik tak zdecydował - zapamiętujemy to
    const holiday = !!holidayName(date, holidayCountry()) || weekendRule(date, state.settings)
    updateSettings({ daysOff: off.filter((d) => d !== date), ...(holiday ? { daysOn: [...on.filter((d) => d >= today()), date].sort() } : {}) })
    runRollover()
    return false
  }
  if (on.includes(date)) {
    // święto wraca do bycia dniem wolnym
    updateSettings({ daysOn: on.filter((d) => d !== date) })
    return true
  }
  // minione wolne dni nie są już potrzebne
  updateSettings({ daysOff: [...off.filter((d) => d >= today()), date].sort() })
  return true
}

/** Nieukończone zadania dnia (bez spotkań) - to o nie pytamy, gdy dzień staje się wolny. */
export const openTasksOn = (date: ISODate, tasks: Task[] = state.tasks) => tasks.filter((t) => t.date === date && t.kind === 'task' && !t.done && !t.gSynced)

export interface GoogleEvent {
  id: string
  title: string
  date: ISODate
  time: string | null
  duration: number | null
  meetLink?: string
  room?: string
  organizer?: string
  attendees: string[]
  htmlLink?: string
}

/** Scala wydarzenia z Google dla zakresu [from, to): dodaje nowe, odświeża istniejące, usuwa odwołane. */
export function mergeGoogleEvents(from: ISODate, to: ISODate, events: GoogleEvent[]) {
  const byId = new Map(events.map((e) => [e.id, e]))
  const known = new Set<string>()
  const tasks: Task[] = []
  for (const t of state.tasks) {
    if (!t.gEventId) {
      tasks.push(t)
      continue
    }
    known.add(t.gEventId)
    const e = byId.get(t.gEventId)
    if (!t.gSynced) {
      tasks.push(t) // Meet utworzony z zadania - właścicielem jest zadanie
    } else if (e) {
      tasks.push({
        ...t,
        title: e.title,
        date: e.date,
        time: e.time,
        duration: e.duration,
        meetLink: e.meetLink,
        room: e.room,
        organizer: e.organizer,
        attendees: e.attendees,
        gHtmlLink: e.htmlLink,
      })
    } else if (!t.date || t.date < from || t.date >= to) {
      tasks.push(t) // poza synchronizowanym zakresem - nie ruszamy
    }
  }
  const hidden = new Set(state.settings.hiddenEvents)
  for (const e of events) {
    if (known.has(e.id) || hidden.has(e.id)) continue
    tasks.push({
      id: uid(),
      title: e.title,
      date: e.date,
      time: e.time,
      duration: e.duration,
      done: false,
      northStar: false,
      kind: 'meet',
      notes: '',
      checklist: [],
      order: Date.now(),
      meetLink: e.meetLink,
      room: e.room,
      organizer: e.organizer,
      attendees: e.attendees,
      gEventId: e.id,
      gHtmlLink: e.htmlLink,
      gSynced: true,
    })
  }
  set({ tasks, settings: { ...state.settings, lastSync: Date.now() } })
}

/**
 * Przełącza konto: wczytuje zadania tego użytkownika. Przy pierwszym logowaniu
 * zadania dodane bez logowania przechodzą na konto, żeby nic nie zniknęło.
 */
export function setUser(user: User | null) {
  const wasGuest = !state.settings.user
  let tasks = readTasks(user?.email) ?? []
  if (user && wasGuest && tasks.length === 0 && state.tasks.length > 0) {
    tasks = state.tasks
    localStorage.removeItem(tasksKey(null))
  }
  set({
    tasks,
    settings: { ...state.settings, user, googleConnected: !!user, lastSync: user ? state.settings.lastSync : null },
  })
  runRollover()
}

// --- North Star ---

const limitMessage = () =>
  t('Limit North Star na ten tydzień: {n}. Zdejmij gwiazdkę z innego zadania albo zmień limit w Ustawieniach.', { n: state.settings.maxNorthStars })

/** Czy tydzień, w którym leży `date`, ma już komplet North Star. Zadania bez daty nie wliczają się. */
export function starLimitReached(date: ISODate | null): boolean {
  if (!date) return false
  return northStarsOfWeek(state.tasks, weekStart(date)).length >= state.settings.maxNorthStars
}

/**
 * Oznacza zadania jako kluczowe w tygodniu `week` (upuszczenie na pasek North Star).
 * Zadanie spoza tego tygodnia albo bez daty trafia na `day`. Zwraca, ile gwiazdek przybyło.
 */
export function starInWeek(ids: string[], week: ISODate, day: ISODate): number {
  let added = 0
  for (const id of ids) {
    const task = state.tasks.find((t) => t.id === id)
    if (!task || task.gSynced) continue
    const inWeek = !!task.date && weekStart(task.date) === week
    if (inWeek && task.northStar) continue
    if (starLimitReached(week)) {
      notify(limitMessage())
      break
    }
    updateTask(id, inWeek ? { northStar: true } : { date: day, northStar: true })
    added++
  }
  return added
}

export function toggleNorthStar(id: string): 'on' | 'off' | 'limit' {
  const task = state.tasks.find((t) => t.id === id)
  if (!task) return 'off'
  if (!task.northStar && starLimitReached(task.date)) {
    notify(limitMessage())
    return 'limit'
  }
  updateTask(id, { northStar: !task.northStar })
  return task.northStar ? 'off' : 'on'
}

/** Ustawia główny cel (North Star); pusty tekst go usuwa. */
export function setMainGoal(text: string, by: ISODate | null) {
  updateSettings({ mainGoal: { text: text.replace(/\u2014/g, '-').trim().slice(0, 240), by: text.trim() ? by : null, u: Date.now() } })
}

export function setWeekGoal(start: ISODate, goal: string) {
  const weekGoals = { ...state.settings.weekGoals }
  if (goal.trim()) weekGoals[start] = goal.trim()
  else delete weekGoals[start]
  updateSettings({ weekGoals })
}

/** Ustawia North Star tygodnia dokładnie na wskazane zadania (pozostałe w tym tygodniu tracą gwiazdkę). */
export function setWeekStars(start: ISODate, ids: Set<string>) {
  const end = addDays(start, 7)
  set({
    ...state,
    tasks: state.tasks.map((t) =>
      t.date && t.date >= start && t.date < end && t.northStar !== ids.has(t.id) ? { ...t, northStar: ids.has(t.id) } : t,
    ),
  })
}

// --- selektory ---

/** Z godziną na górze (chronologicznie), potem reszta: North Star, dalej kolejność dodania. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time) || a.order - b.order
    if (a.time) return -1
    if (b.time) return 1
    if (a.northStar !== b.northStar) return a.northStar ? -1 : 1
    return a.order - b.order
  })
}

export const tasksFor = (tasks: Task[], date: ISODate | null) =>
  sortTasks(tasks.filter((t) => t.date === date))

export const northStarsOfWeek = (tasks: Task[], start: ISODate) => {
  const end = addDays(start, 7)
  return sortTasks(tasks.filter((t) => t.northStar && t.date && t.date >= start && t.date < end)).sort(
    (a, b) => a.date!.localeCompare(b.date!),
  )
}

export const plannedMinutes = (tasks: Task[]) =>
  tasks.reduce((sum, t) => sum + (t.done ? 0 : (t.duration ?? 0)), 0)

export const isThisWeek = (date: ISODate) => weekStart(date) === weekStart(today())
