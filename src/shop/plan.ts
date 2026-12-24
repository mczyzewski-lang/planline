import { addDays, today, weekStart, type ISODate } from '../dates'
import { getState, importTasks, setMainGoal, type Task } from '../store'
import catalog from './catalog.json'

/** Zadanie planu: tytuł, opis i oznaczenie zadania North Star (jedno na tydzień). */
export interface PlanTask {
  t: string
  d: string
  star?: boolean
  /** Kroki zadania - w Planline lista kontrolna. */
  steps?: string[]
  /** Gotowiec do skopiowania: wzór wiadomości, skrypt, szkielet. */
  tpl?: string
}
/** Pełna treść planu razem ze stroną sprzedażową (src/shop/plans/<id>.json). */
export interface Plan {
  id: string
  path: string
  category: string
  title: string
  productName: string
  head: string
  em: string
  start: string
  goal: string
  lead: string
  pains: string[]
  outcomes: string[]
  forWho: string[]
  notFor: string[]
  faq: { q: string; a: string }[]
  note: string
  phases: { name: string; weeks: number }[]
  weeks: { name: string; tasks: PlanTask[] }[]
}
/** Treści reklam do planu (src/shop/ads/<id>.json) - widzi je tylko administrator. */
export interface PlanAds {
  audience: string
  hooks: { angle: string; text: string }[]
  ads: { angle: string; primary: string; headline: string; description: string; cta: string }[]
  video: { shot: string; line: string }[]
}
/** Wpis w katalogu: tyle, ile trzeba do listy planów i rozpoznania adresu, bez treści zadań. */
export interface PlanEntry {
  id: string
  path: string
  category: string
  title: string
  productName: string
  head: string
  em: string
  start: string
  goal: string
  weeks: number
  tasks: number
}
export const CATALOG = catalog as PlanEntry[]
export const PLAN_PRICE = 1900
/** Film sprzedażowy i dopłata za wideo istnieją tylko dla planu, do którego je nagrano. */
export const PLAN_VIDEO: Record<string, { src: string; poster: string }> = {
  'plan-etat': { src: './plan-media/vsl-etat.mp4', poster: './plan-media/vsl-etat.jpg' },
}
export const hasUpsell = (id: string) => id === 'plan-etat'

/** Którą stronę planu pokazuje adres: sprzedażową czy podgląd zadań (/demo). */
export function planAt(pathname: string): { entry: PlanEntry; demo: boolean } | null {
  const clean = pathname.replace(/\/$/, '').toLowerCase()
  const demo = clean.endsWith('/demo')
  const base = demo ? clean.slice(0, -5) : clean
  const entry = CATALOG.find((e) => e.path === base)
  return entry ? { entry, demo } : null
}

const planFiles = import.meta.glob<{ default: Plan }>('./plans/*.json')
const adFiles = import.meta.glob<{ default: PlanAds }>('./ads/*.json')
/** Treść planu ładuje się osobno dla każdego planu - katalog ma ich kilkadziesiąt. */
export const fetchPlan = async (id: string): Promise<Plan | null> => (await planFiles[`./plans/${id}.json`]?.())?.default ?? null
export const fetchAds = async (id: string): Promise<PlanAds | null> => (await adFiles[`./ads/${id}.json`]?.())?.default ?? null

/** „12 tygodni”, ale „24 tygodnie” */
export const weeksWord = (n: number) => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'tygodnie' : 'tygodni'}`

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

/** Plan zaczyna się dziś tylko w poniedziałek; w pozostałe dni od najbliższego poniedziałku, żeby gwiazdka była pierwsza. */
export function planStart(now: ISODate = today()): ISODate {
  const monday = weekStart(now)
  return now === monday ? monday : addDays(monday, 7)
}

/** Zadania planu rozłożone na tygodnie: North Star w poniedziałek, reszta od wtorku do piątku. */
export function planTasks(start: ISODate, plan: Plan): Task[] {
  const out: Task[] = []
  plan.weeks.forEach((week, w) => {
    const monday = addDays(start, w * 7)
    let other = 0
    week.tasks.forEach((task, i) => {
      const star = task.star === true
      out.push({
        id: `${plan.id}-${String(w + 1).padStart(2, '0')}-${i}`,
        title: task.t,
        date: star ? monday : addDays(monday, 1 + (other++ % 4)),
        time: null,
        duration: null,
        done: false,
        northStar: star,
        kind: 'task',
        notes: `${task.d}${task.tpl ? `\n\nGotowiec do skopiowania:\n${task.tpl}` : ''}\n\nPlan „${plan.title}” · tydzień ${w + 1}: ${week.name}`,
        checklist: (task.steps ?? []).map((text, k) => ({ id: `${plan.id}-${w + 1}-${i}-k${k}`, text, done: false })),
        order: w * 100 + i,
      })
    })
  })
  return out
}

/** Wczytuje kupiony plan do Planline (bezpieczne przy powtórzeniu). Zwraca liczbę dodanych zadań. */
export function loadPlan(order: string, plan: Plan): number {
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
  for (const [id, mine] of Object.entries(owned))
    void fetchPlan(id)
      .then((plan) => plan && importTasks(planTasks(mine.start, plan)))
      .catch(() => {})
}
export const ownedStart = (id: string) => read<Record<string, Owned>>(OWNED)?.[id]?.start ?? null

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
