import { addDays, today, weekStart, type ISODate } from '../dates'
import { addTask, getState, setMainGoal, setWeekGoal, starLimitReached, subscribeStore, updateSettings, updateTask } from '../store'
import { DOERS, TOTAL, dueMarks, progress, type Angle, type Enrollment, type Progress } from './core'
import { track } from './track'

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
const enrollment = () => getState().settings.doers ?? null
/** Atrybucja udziału: kampania i wariant hero, z którymi ktoś dołączył. */
const attrOf = (e: Enrollment): Record<string, string> => ({ ...e.src, ...(e.angle ? { angle: e.angle } : {}) })
const save = (e: Enrollment) => updateSettings({ doers: { ...e, u: Date.now() } })

/** Dzień, od którego liczymy wyzwanie: wspólny termin edycji, jeśli jeszcze przed nami, inaczej dziś albo jutro. */
export function startDate(when: 'today' | 'tomorrow', now: ISODate = today()): ISODate {
  if (DOERS.cohortStart && DOERS.cohortStart > now) return DOERS.cohortStart
  return when === 'tomorrow' ? addDays(now, 1) : now
}

export const current = (now: ISODate = today()): { e: Enrollment; p: Progress } | null => {
  const e = enrollment()
  return e ? { e, p: progress(getState().tasks, e, now) } : null
}

/** Czy dzień mieści się w 7 dniach wyzwania. */
const inside = (e: Enrollment, date: ISODate | null) => !!date && date >= e.start && date <= addDays(e.start, DOERS.days - 1)
/** Czy wyzwanie ma już komplet kluczowych zadań. */
const full = (e: Enrollment) => getState().tasks.filter((t) => t.doers && inside(e, t.date)).length >= TOTAL

/** Dodaje kluczowe zadanie wyzwania do zwykłego planu (z gwiazdką North Star, jeśli tydzień ma miejsce). Ponad 3 — zostaje zwykłym zadaniem. */
export function addDoersTask(title: string, date: ISODate): boolean {
  const e = enrollment()
  const key = !!e && inside(e, date) && !full(e)
  const star = key && !starLimitReached(date)
  const task = addTask(title, date)
  if (!task) return false
  if (key) updateTask(task.id, star ? { doers: true, northStar: true } : { doers: true })
  return true
}

/** Włącza albo zdejmuje oznaczenie wyzwania na istniejącym zadaniu. */
export function toggleDoers(id: string): 'on' | 'off' | 'limit' {
  const task = getState().tasks.find((t) => t.id === id)
  if (!task) return 'off'
  if (task.doers) return (updateTask(id, { doers: undefined }), 'off')
  const e = enrollment()
  if (!e || !inside(e, task.date) || full(e)) return 'limit'
  return (updateTask(id, { doers: true }), 'on')
}

/** Arkusz z landingu: cel, plan na tydzień i trzy kluczowe zadania z dniami (0 = pierwszy dzień wyzwania). */
export interface Draft {
  id: string
  goal: string
  week: string
  titles: string[]
  days: number[]
  when: 'today' | 'tomorrow'
}

/**
 * Dołącza do wyzwania i osadza arkusz w planie: cel jako główny cel, plan tygodnia i kluczowe zadania na wybrane dni. Bezpieczne przy powtórzeniu:
 * trwający udział zostaje ten sam, a szkic o tym samym id importuje się tylko raz.
 */
export function joinDoers(draft: Draft, angle: Angle, src: Record<string, string>): { joined: boolean; added: number } {
  const now = today()
  const running = current(now)
  // zamknięty udział (koniec tygodnia albo rezygnacja) nie blokuje nowego startu
  let e = running && running.p.state !== 'ended' && !running.e.closed ? running.e : null
  const joined = !e
  if (!e) {
    e = { id: uid(), start: startDate(draft.when, now), at: Date.now(), u: Date.now(), angle, src, marks: [], drafts: [] }
    save(e)
  }
  let added = 0
  if (!e.drafts.includes(draft.id)) {
    // najpierw zapisujemy, że szkic jest wzięty — przerwany import nie doda zadań drugi raz
    save({ ...e, drafts: [...e.drafts, draft.id] })
    const first = e.start > now ? e.start : now
    if (draft.goal.trim()) setMainGoal(draft.goal, getState().settings.mainGoal?.by ?? null)
    if (draft.week.trim()) setWeekGoal(weekStart(first), draft.week.slice(0, 240))
    const last = addDays(e.start, DOERS.days - 1)
    draft.titles.forEach((raw, i) => {
      const title = raw.trim().slice(0, 200)
      if (!title || added >= TOTAL) return
      const date = addDays(e!.start, Math.max(0, Math.min(DOERS.days - 1, Math.round(draft.days[i] ?? 0) || 0)))
      if (addDoersTask(title, date < first ? first : date > last ? last : date)) added++
    })
  }
  if (joined) track('ChallengeJoined', { tasks: added, start: e.start === now ? 'today' : 'later', account: !!getState().settings.user }, attrOf(e), `${e.id}:joined`)
  return { joined, added }
}

/** Zamyka udział: po podsumowaniu tygodnia albo gdy ktoś rezygnuje w trakcie. Zadania zostają w planie. */
export const closeSummary = () => {
  const e = enrollment()
  if (e) save({ ...e, closed: true })
}

/** Czy ktoś bierze teraz udział w wyzwaniu (przełącznik w Ustawieniach). */
export const takingPart = (e: Enrollment | null | undefined, now: ISODate = today()) => !!e && !e.closed && progress([], e, now).state !== 'ended'

/** Włącza albo wyłącza udział. Wyłączenie chowa wyzwanie, a zadania zostają w planie; włączenie wraca do trwającego albo zaczyna nowe 7 dni. */
export function setTakingPart(on: boolean) {
  const e = enrollment()
  if (!on) return closeSummary()
  if (e && progress([], e, today()).state !== 'ended') return save({ ...e, closed: false })
  joinDoers({ id: uid(), goal: '', week: '', titles: [], days: [], when: 'today' }, 'outcome', {})
}

let started = false
/** Zgłasza zdarzenia wynikające z odhaczania zadań (pierwsze zadanie, dzień 3/7, koniec, 3/3, D30). */
export function initDoers() {
  if (started) return
  started = true
  const check = () => {
    const e = enrollment()
    if (!e) return
    const due = dueMarks(getState().tasks, e, today())
    if (!due.length) return
    save({ ...e, marks: [...e.marks, ...due.map((d) => d.mark)] })
    for (const d of due) track(d.event as Parameters<typeof track>[0], d.props, attrOf(e), `${e.id}:${d.mark}`)
  }
  subscribeStore(check)
  setInterval(check, 60_000)
  check()
}

/** Karta postępu 9:16 — tylko liczby i hasło, żadnych treści zadań. */
function card(p: Progress): Promise<Blob | null> {
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1920
  const g = c.getContext('2d')
  if (!g) return Promise.resolve(null)
  g.fillStyle = '#0d0e2b'
  g.fillRect(0, 0, 1080, 1920)
  const text = (s: string, y: number, size: number, color: string, weight = 800) => {
    g.font = `${weight} ${size}px Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`
    g.fillStyle = color
    g.fillText(s, 96, y)
  }
  text('DOERS.', 300, 150, '#fff', 900)
  text('1 CEL · 3 KLUCZOWE ZADANIA · 7 DNI', 380, 46, '#ffd23f')
  p.days.forEach((d, i) => {
    const x = 96 + i * 128
    g.fillStyle = d.done ? '#ffd23f' : 'rgba(255,255,255,.12)'
    g.beginPath()
    g.roundRect(x, 620, 104, 104, 28)
    g.fill()
    g.font = '800 44px Inter, system-ui, sans-serif'
    g.fillStyle = d.done ? '#0d0e2b' : 'rgba(255,255,255,.5)'
    g.textAlign = 'center'
    g.fillText(String(d.n), x + 52, 688)
    g.textAlign = 'left'
  })
  text(p.state === 'ended' ? '7 DNI' : `DZIEŃ ${p.day}/${DOERS.days}`, 980, 110, '#fff', 900)
  text(`${p.total}/${TOTAL}`, 1240, 260, '#ffd23f', 900)
  text('KLUCZOWYCH ZADAŃ ZROBIONYCH', 1320, 54, '#fff')
  text(p.complete ? 'Miało być zrobione. I jest.' : 'Jeden cel. Trzy kluczowe zadania.', 1560, 54, 'rgba(255,255,255,.75)', 600)
  text('#DoersChallenge', 1760, 44, 'rgba(255,255,255,.5)', 600)
  return new Promise((res) => c.toBlob(res, 'image/png'))
}

/** Dobrowolne udostępnienie wyniku: systemowe okno z kartą, a gdy go nie ma — skopiowany tekst z linkiem. */
export async function shareProgress(p: Progress): Promise<'shared' | 'copied' | 'failed'> {
  const url = `${location.origin}/doers`
  const text = `DOERS. Jeden cel, trzy kluczowe zadania, 7 dni — ${p.state === 'ended' ? 'tydzień za mną' : `dzień ${p.day}/${DOERS.days}`}, ${p.total}/${TOTAL} zrobione. #DoersChallenge`
  const e = enrollment()
  track('ProgressShared', { day: p.day, total: p.total }, e ? attrOf(e) : {})
  try {
    const blob = await card(p)
    const files = blob ? [new File([blob], 'doers.png', { type: 'image/png' })] : []
    if (files.length && navigator.canShare?.({ files })) return (await navigator.share({ files, text, url }), 'shared')
    if (navigator.share) return (await navigator.share({ text, url }), 'shared')
    await navigator.clipboard.writeText(`${text} ${url}`)
    return 'copied'
  } catch (err) {
    return (err as Error).name === 'AbortError' ? 'shared' : 'failed'
  }
}
