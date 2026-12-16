/** Podsumowanie tygodnia i miesiąca: liczone z planu, bez żadnych danych spoza niego. */
import { addDays, toISO, fromISO, weekStart, type ISODate } from './dates'
import type { Task } from './store'

export type Period = 'week' | 'month'

export interface Report {
  kind: Period
  /** pierwszy dzień okresu i pierwszy dzień po nim */
  from: ISODate
  to: ISODate
  /** zrobione zadania i odhaczone spotkania */
  done: number
  /** to samo w poprzednim okresie */
  before: number
  starsDone: number
  starsAll: number
  /** dni z co najmniej jednym zrobionym zadaniem */
  activeDays: number
  days: number
  bestDay: { date: ISODate; done: number } | null
  /** zrobione zadania w kolejnych odcinkach okresu: dni tygodnia albo tygodnie miesiąca */
  bars: { from: ISODate; done: number }[]
  /** każdy dzień okresu: ile zadań zrobiono i czy wśród nich była gwiazdka */
  cells: { date: ISODate; done: number; star: boolean }[]
  /** najlepszy wynik we wcześniejszych okresach tego samego rodzaju (0 = brak historii) */
  record: number
  /** ile tygodni z rzędu (do tego okresu włącznie) miało zrobioną przynajmniej jedną North Star */
  streak: number
}

const monthStart = (d: ISODate): ISODate => `${d.slice(0, 8)}01`
const nextMonth = (d: ISODate): ISODate => {
  const x = fromISO(monthStart(d))
  x.setMonth(x.getMonth() + 1)
  return toISO(x)
}
const prevMonth = (d: ISODate): ISODate => {
  const x = fromISO(monthStart(d))
  x.setMonth(x.getMonth() - 1)
  return toISO(x)
}

/** Granice okresu, w którym leży dany dzień. */
export const periodOf = (kind: Period, day: ISODate): [ISODate, ISODate] => (kind === 'week' ? [weekStart(day), addDays(weekStart(day), 7)] : [monthStart(day), nextMonth(day)])
/** Ten sam okres przesunięty o n (ujemne = wstecz). */
export const shiftPeriod = (kind: Period, from: ISODate, n: number): ISODate => {
  if (kind === 'week') return addDays(from, 7 * n)
  let d = from
  for (let i = 0; i < Math.abs(n); i++) d = n < 0 ? prevMonth(d) : nextMonth(d)
  return d
}

const inRange = (t: Task, from: ISODate, to: ISODate) => !!t.date && t.date >= from && t.date < to
// odhaczone spotkanie liczy się tak samo jak zadanie
const isDone = (t: Task) => t.done

export function buildReport(tasks: Task[], kind: Period, day: ISODate, now: ISODate = toISO(new Date())): Report {
  const [from, to] = periodOf(kind, day)
  const mine = tasks.filter((t) => inRange(t, from, to))
  const done = mine.filter(isDone)
  const prevFrom = shiftPeriod(kind, from, -1)
  const before = tasks.filter((t) => inRange(t, prevFrom, from) && isDone(t)).length
  const stars = mine.filter((t) => t.northStar)

  const perDay = new Map<ISODate, number>()
  for (const t of done) perDay.set(t.date!, (perDay.get(t.date!) ?? 0) + 1)
  let bestDay: Report['bestDay'] = null
  for (const [date, n] of perDay) if (!bestDay || n > bestDay.done || (n === bestDay.done && date < bestDay.date)) bestDay = { date, done: n }

  const bars: Report['bars'] = []
  if (kind === 'week') for (let d = from; d < to; d = addDays(d, 1)) bars.push({ from: d, done: perDay.get(d) ?? 0 })
  else
    for (let w = weekStart(from); w < to; w = addDays(w, 7)) {
      let n = 0
      for (let d = w; d < addDays(w, 7); d = addDays(d, 1)) if (d >= from && d < to) n += perDay.get(d) ?? 0
      bars.push({ from: w < from ? from : w, done: n })
    }

  // seria: domknięte tygodnie z rzędu, liczona do końca okresu (albo do dziś, gdy okres trwa)
  const end = addDays(to, -1)
  const streak = starStreak(tasks, end < now ? end : now).current

  const starDays = new Set(done.filter((t) => t.northStar).map((t) => t.date!))
  const cells: Report['cells'] = []
  for (let d = from; d < to; d = addDays(d, 1)) cells.push({ date: d, done: perDay.get(d) ?? 0, star: starDays.has(d) })
  const days = cells.length

  const earlier = new Map<ISODate, number>()
  for (const t of tasks) {
    if (!t.date || t.date >= from || !isDone(t)) continue
    const p = periodOf(kind, t.date)[0]
    earlier.set(p, (earlier.get(p) ?? 0) + 1)
  }
  const record = Math.max(0, ...earlier.values())
  return { kind, from, to, done: done.length, before, starsDone: stars.filter((t) => t.done).length, starsAll: stars.length, activeDays: perDay.size, days, bestDay, bars, cells, record, streak }
}

// --- seria tygodni: wszystkie kluczowe zadania (gwiazdki) tygodnia zrobione ---

export type WeekState = 'done' | 'missed' | 'pending' | 'empty'
export interface Streak {
  /** ile tygodni z rzędu domknięto; trwający tydzień liczy się dopiero po domknięciu, ale serii nie przerywa */
  current: number
  best: number
  /** czy bieżący tydzień jest już domknięty */
  thisWeek: WeekState
  /** gwiazdki bieżącego tygodnia: zrobione i wszystkie */
  left: number
  all: number
  /** ostatnie tygodnie, od najstarszego do bieżącego */
  weeks: { from: ISODate; state: WeekState }[]
}

/**
 * Tydzień jest domknięty, gdy miał przynajmniej jedną gwiazdkę i wszystkie zostały w nim zrobione.
 * Gwiazdka, która automatycznie przeszła na kolejny tydzień, zostaje policzona jako niezrobiona w tym, w którym była planowana.
 */
export function starStreak(tasks: Task[], now: ISODate = toISO(new Date()), show = 8): Streak {
  const nowWeek = weekStart(now)
  const total = new Map<ISODate, number>()
  const done = new Map<ISODate, number>()
  const bump = (m: Map<ISODate, number>, w: ISODate) => m.set(w, (m.get(w) ?? 0) + 1)
  for (const t of tasks) {
    if (!t.northStar || !t.date) continue
    const actual = weekStart(t.date)
    const planned = weekStart(t.rolledFrom ?? t.date)
    bump(total, actual)
    if (t.done) bump(done, actual)
    if (planned < actual) bump(total, planned) // nie zdążyła w swoim tygodniu
  }
  const stateOf = (w: ISODate): WeekState => {
    const all = total.get(w) ?? 0
    if (!all) return 'empty'
    if ((done.get(w) ?? 0) >= all) return 'done'
    return w < nowWeek ? 'missed' : 'pending'
  }
  const thisWeek = stateOf(nowWeek)
  let current = thisWeek === 'done' ? 1 : 0
  for (let w = addDays(nowWeek, -7); stateOf(w) === 'done'; w = addDays(w, -7)) current++

  let best = current
  const first = [...total.keys()].sort()[0]
  if (first) {
    let run = 0
    for (let w = first; w <= nowWeek; w = addDays(w, 7)) {
      run = stateOf(w) === 'done' ? run + 1 : 0
      if (run > best) best = run
    }
  }
  const weeks: Streak['weeks'] = []
  for (let i = show - 1; i >= 0; i--) {
    const from = addDays(nowWeek, -7 * i)
    weeks.push({ from, state: stateOf(from) })
  }
  const all = total.get(nowWeek) ?? 0
  return { current, best, thisWeek, left: all - (done.get(nowWeek) ?? 0), all, weeks }
}
