/** Podsumowanie tygodnia i miesiąca: liczone z planu, bez żadnych danych spoza niego. */
import { addDays, toISO, fromISO, weekStart, type ISODate } from './dates'
import type { Task } from './store'

export type Period = 'week' | 'month'

export interface Report {
  kind: Period
  /** pierwszy dzień okresu i pierwszy dzień po nim */
  from: ISODate
  to: ISODate
  /** zrobione zadania (bez spotkań) */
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
const isDone = (t: Task) => t.done && t.kind !== 'meet'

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

  // seria liczy się tygodniami, także w podsumowaniu miesiąca (do ostatniego tygodnia okresu)
  const starWeeks = new Set(tasks.filter((t) => t.northStar && t.done && t.date).map((t) => weekStart(t.date!)))
  let streak = 0
  // trwający okres kończy się na bieżącym tygodniu - przyszłe tygodnie nie przerywają serii
  const lastWeek = weekStart(addDays(to, -1))
  const nowWeek = weekStart(now)
  for (let w = lastWeek < nowWeek ? lastWeek : nowWeek; starWeeks.has(w); w = addDays(w, -7)) streak++

  let days = 0
  for (let d = from; d < to; d = addDays(d, 1)) days++
  return { kind, from, to, done: done.length, before, starsDone: stars.filter((t) => t.done).length, starsAll: stars.length, activeDays: perDay.size, days, bestDay, bars, streak }
}
