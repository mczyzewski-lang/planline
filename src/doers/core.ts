import { addDays, fromISO, type ISODate } from '../dates'

/**
 * DOERS — 7 dni: jeden cel i trzy kluczowe zadania tygodnia. Konfiguracja kampanii i czyste reguły postępu.
 * Wyzwanie nie ma własnej listy: cel to główny cel Planline, a kluczowe zadania to zwykłe zadania z flagą `doers`.
 */
export const DOERS = {
  days: 7,
  /** kluczowe zadania na cały tydzień wyzwania */
  keys: 3,
  /** Wspólny start edycji (YYYY-MM-DD). null = każdy zaczyna dziś albo jutro. Po tej dacie wraca tryb „dziś/jutro”. */
  cohortStart: null as ISODate | null,
  /** Przycisk udostępniania wyniku w aplikacji. */
  share: true,
}
export const TOTAL = DOERS.keys

export const ANGLES = ['outcome', 'identity', 'unfinished'] as const
export type Angle = (typeof ANGLES)[number]
export const angleOf = (raw: string | null | undefined): Angle => ((ANGLES as readonly string[]).includes(raw ?? '') ? (raw as Angle) : 'outcome')

/** Udział w wyzwaniu. Synchronizuje się między urządzeniami razem z planem. */
export interface Enrollment {
  id: string
  /** pierwszy dzień wyzwania (lokalna data uczestnika) */
  start: ISODate
  /** kiedy dołączono (ms) */
  at: number
  /** czas ostatniej zmiany — do synchronizacji */
  u: number
  angle?: Angle
  /** dozwolona atrybucja kampanii (utm_*), bez danych osobowych */
  src?: Record<string, string>
  /** zdarzenia już zgłoszone do analityki — każde najwyżej raz na udział */
  marks: string[]
  /** szkice z landingu już zaimportowane — ponowne wejście nie dubluje zadań */
  drafts: string[]
  /** podsumowanie po 7 dniach zostało zamknięte */
  closed?: boolean
}

export interface DoersTask {
  id: string
  date: ISODate | null
  done: boolean
  doers?: boolean
  u?: number
}

export interface DayProgress {
  n: number
  date: ISODate
  /** kluczowe zadania zrobione tego dnia */
  done: number
  /** zadania wyzwania zaplanowane na ten dzień */
  planned: number
}

export interface Progress {
  state: 'before' | 'active' | 'ended'
  /** numer bieżącego dnia 1–7; 0 przed startem, 8 po zakończeniu */
  day: number
  days: DayProgress[]
  total: number
  /** kluczowe zadania leżące w 7 dniach wyzwania */
  planned: number
  /** dni, w których zaliczono choć jedno zadanie */
  activeDays: number
  /** komplet 3/3 — to nie to samo co „minęło 7 dni” */
  complete: boolean
  today: DayProgress | null
}

const diff = (a: ISODate, b: ISODate) => Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000)

/**
 * Liczą się kluczowe zadania leżące w 7 dniach wyzwania — najwyżej trzy na cały tydzień.
 * Dzień bez zrobionego zadania niczego nie zeruje.
 */
export function progress(tasks: DoersTask[], e: Pick<Enrollment, 'start'>, now: ISODate): Progress {
  const days: DayProgress[] = Array.from({ length: DOERS.days }, (_, i) => ({ n: i + 1, date: addDays(e.start, i), done: 0, planned: 0 }))
  const byDate = new Map(days.map((d) => [d.date, d]))
  for (const t of tasks) {
    const d = t.doers && t.date ? byDate.get(t.date) : undefined
    if (!d) continue
    d.planned++
    if (t.done) d.done++
  }
  const n = diff(e.start, now) + 1
  const total = Math.min(
    TOTAL,
    days.reduce((s, d) => s + d.done, 0),
  )
  return {
    state: n < 1 ? 'before' : n > DOERS.days ? 'ended' : 'active',
    day: Math.max(0, Math.min(DOERS.days + 1, n)),
    days,
    total,
    planned: days.reduce((s, d) => s + d.planned, 0),
    activeDays: days.filter((d) => d.done > 0).length,
    complete: total >= TOTAL,
    today: byDate.get(now) ?? null,
  }
}

/** Dwa urządzenia, jeden udział: ten sam łączymy, przy różnych zostaje nowszy. */
export function mergeEnrollments(a: Enrollment | null | undefined, b: Enrollment | null | undefined): Enrollment | null {
  if (!a || !b) return a ?? b ?? null
  if (a.id !== b.id) return a.at >= b.at ? a : b
  const newer = a.u >= b.u ? a : b
  const uniq = (x: string[], y: string[]) => [...new Set([...x, ...y])].sort()
  return { ...newer, marks: uniq(a.marks, b.marks), drafts: uniq(a.drafts, b.drafts), closed: a.closed || b.closed || undefined, u: Math.max(a.u, b.u) }
}

/** Zdarzenia, które wynikają z samego stanu zadań — każde zgłaszamy raz (klucz trafia do `marks`). */
export function dueMarks(tasks: DoersTask[], e: Enrollment, now: ISODate): { mark: string; event: string; props?: Record<string, number> }[] {
  const p = progress(tasks, e, now)
  const out: { mark: string; event: string; props?: Record<string, number> }[] = []
  const add = (mark: string, event: string, props?: Record<string, number>) => !e.marks.includes(mark) && out.push({ mark, event, props })
  // pierwsze faktyczne odhaczenie czegokolwiek po dołączeniu
  if (tasks.some((t) => t.done && (t.u ?? 0) >= e.at)) add('first', 'FirstTaskCompleted')
  // znak zadania zostaje po cofnięciu odhaczenia, więc ponowne odhaczenie nie liczy się drugi raz
  let counted = e.marks.filter((m) => m.startsWith('t:')).length
  for (const t of tasks) {
    const d = t.doers && t.done && t.date ? p.days.find((x) => x.date === t.date) : undefined
    if (!d || e.marks.includes(`t:${t.id}`) || counted >= TOTAL) continue
    counted++
    add(`t:${t.id}`, 'ChallengeTaskCompleted', { day: d.n })
  }
  if (p.days[2].done > 0) add('d3', 'Day3Active')
  if (p.days[6].done > 0) add('d7', 'Day7Active')
  if (p.state === 'ended') add('ended', 'ChallengeEnded', { total: p.total, days: p.activeDays })
  if (p.complete) add('complete', 'ChallengeCompleted')
  // D30 jako okno: wykonane zadanie w dniach 28–34 od startu
  const from = addDays(e.start, 27)
  const to = addDays(e.start, 33)
  if (tasks.some((t) => t.done && t.date && t.date >= from && t.date <= to)) add('d30', 'Day30Active')
  return out
}
