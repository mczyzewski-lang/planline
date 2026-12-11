import { addDays, today, weekStart, type ISODate } from '../dates'
import { getState, importTasks, setMainGoal, type Task } from '../store'
import { PLAN_ETAT } from './planEtat'

/** Kupione plany zapamiętane w tej przeglądarce: zamówienie i poniedziałek, od którego plan startuje. */
const OWNED = 'planline:plans'
const TRIAL = 'planline:trial'
export const TRIAL_DAYS = 14

interface Owned {
  order: string
  start: ISODate
}
const read = <T,>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

/** Plan zaczyna się w tym tygodniu, jeśli jest najpóźniej środa; inaczej od najbliższego poniedziałku. */
export function planStart(now: ISODate = today()): ISODate {
  const monday = weekStart(now)
  return now <= addDays(monday, 2) ? monday : addDays(monday, 7)
}

/** Zadania planu rozłożone na tygodnie: priorytetowe w poniedziałek, reszta od wtorku do piątku. */
export function planTasks(start: ISODate): Task[] {
  const out: Task[] = []
  PLAN_ETAT.weeks.forEach((week, w) => {
    const monday = addDays(start, w * 7)
    let other = 0
    week.tasks.forEach((raw, i) => {
      const star = raw.startsWith('*')
      out.push({
        id: `${PLAN_ETAT.id}-${String(w + 1).padStart(2, '0')}-${i}`,
        title: star ? raw.slice(1) : raw,
        date: star ? monday : addDays(monday, 1 + (other++ % 4)),
        time: null,
        duration: null,
        done: false,
        northStar: star,
        kind: 'task',
        notes: `Plan „${PLAN_ETAT.title}” · tydzień ${w + 1}: ${week.name}`,
        checklist: [],
        order: w * 100 + i,
      })
    })
  })
  return out
}

/** Wczytuje kupiony plan do Planline (bezpieczne przy powtórzeniu). Zwraca liczbę dodanych zadań. */
export function loadPlan(order: string): number {
  const owned = read<Record<string, Owned>>(OWNED) ?? {}
  const mine = (owned[PLAN_ETAT.id] ??= { order, start: planStart() })
  localStorage.setItem(OWNED, JSON.stringify(owned))
  if (!getState().settings.mainGoal?.text) setMainGoal(PLAN_ETAT.goal, addDays(mine.start, PLAN_ETAT.weeks.length * 7 - 1))
  return importTasks(planTasks(mine.start))
}

/** Po zalogowaniu na konto plan kupiony jako gość trafia też do zadań konta. */
export function restoreOwnedPlans() {
  const mine = read<Record<string, Owned>>(OWNED)?.[PLAN_ETAT.id]
  if (mine) importTasks(planTasks(mine.start))
}
export const ownedStart = () => read<Record<string, Owned>>(OWNED)?.[PLAN_ETAT.id]?.start ?? null

/** Okres próbny Planline: zapisany lokalnie, bez karty i bez automatycznej płatności. */
export function startTrial(): ISODate {
  const have = read<{ start: ISODate }>(TRIAL)
  const start = have?.start ?? today()
  if (!have) localStorage.setItem(TRIAL, JSON.stringify({ start, days: TRIAL_DAYS }))
  return addDays(start, TRIAL_DAYS)
}
export const trialEnd = () => {
  const t = read<{ start: ISODate }>(TRIAL)
  return t ? addDays(t.start, TRIAL_DAYS) : null
}
