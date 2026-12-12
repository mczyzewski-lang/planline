import { addDays, today, weekStart, type ISODate } from '../dates'
import { getState, importTasks, setMainGoal, type Task } from '../store'
import { PLAN_B2B } from './planB2B'
import { PLAN_ETAT } from './planEtat'
import { PLAN_FIRMA } from './planFirma'

export interface Plan {
  id: string
  title: string
  start: string
  goal: string
  phases: readonly { name: string; weeks: number }[]
  weeks: readonly { name: string; tasks: readonly string[] }[]
}
/** Strona sprzedażowa planu: adres, nagłówek w dwóch częściach, film (jeśli jest) i zastrzeżenie. */
export interface PlanOffer {
  plan: Plan
  path: string
  head: string
  em: string
  video?: { src: string; poster: string }
  /** dopłata za wideo „krok po kroku” istnieje tylko dla planu, do którego je nagrano */
  upsell?: boolean
  note: string
}
const NOTE = 'Plan to lista kroków, nie porada prawna ani podatkowa. Umowy, ceny i podatki sprawdź z prawnikiem lub księgowym.'
export const OFFERS: PlanOffer[] = [
  {
    plan: PLAN_ETAT,
    path: '/gotowy-plan',
    head: 'Z etatu',
    em: 'na własną firmę',
    video: { src: './plan-media/vsl-etat.mp4', poster: './plan-media/vsl-etat.jpg' },
    upsell: true,
    note: 'Plan to lista kroków, nie porada prawna ani podatkowa. Sprawy takie jak zakaz konkurencji, forma działalności i składki sprawdź z prawnikiem lub księgowym.',
  },
  { plan: PLAN_FIRMA, path: '/plan-firma-uslugowa', head: 'Firma usługowa,', em: 'która zarabia', note: NOTE },
  { plan: PLAN_B2B, path: '/plan-klienci-b2b', head: 'Pierwsi klienci', em: 'B2B', note: NOTE },
]
export const PLAN_PRICE = 1900
export const planTaskCount = (plan: Plan) => plan.weeks.reduce((n, w) => n + w.tasks.length, 0)
export const offerAt = (pathname: string) => OFFERS.find((o) => o.path === pathname.replace(/\/$/, '').toLowerCase()) ?? null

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
export function planTasks(start: ISODate, plan: Plan = PLAN_ETAT): Task[] {
  const out: Task[] = []
  plan.weeks.forEach((week, w) => {
    const monday = addDays(start, w * 7)
    let other = 0
    week.tasks.forEach((raw, i) => {
      const star = raw.startsWith('*')
      out.push({
        id: `${plan.id}-${String(w + 1).padStart(2, '0')}-${i}`,
        title: star ? raw.slice(1) : raw,
        date: star ? monday : addDays(monday, 1 + (other++ % 4)),
        time: null,
        duration: null,
        done: false,
        northStar: star,
        kind: 'task',
        notes: `Plan „${plan.title}” · tydzień ${w + 1}: ${week.name}`,
        checklist: [],
        order: w * 100 + i,
      })
    })
  })
  return out
}

/** Wczytuje kupiony plan do Planline (bezpieczne przy powtórzeniu). Zwraca liczbę dodanych zadań. */
export function loadPlan(order: string, plan: Plan = PLAN_ETAT): number {
  const owned = read<Record<string, Owned>>(OWNED) ?? {}
  const mine = (owned[plan.id] ??= { order, start: planStart() })
  localStorage.setItem(OWNED, JSON.stringify(owned))
  if (!getState().settings.mainGoal?.text) setMainGoal(plan.goal, addDays(mine.start, plan.weeks.length * 7 - 1))
  return importTasks(planTasks(mine.start, plan))
}

/** Po zalogowaniu na konto plany kupione jako gość trafiają też do zadań konta. */
export function restoreOwnedPlans() {
  const owned = read<Record<string, Owned>>(OWNED)
  if (!owned) return
  for (const { plan } of OFFERS) if (owned[plan.id]) importTasks(planTasks(owned[plan.id].start, plan))
}
export const ownedStart = (plan: Plan = PLAN_ETAT) => read<Record<string, Owned>>(OWNED)?.[plan.id]?.start ?? null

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
