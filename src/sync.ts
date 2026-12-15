import { useSyncExternalStore } from 'react'
import { mergeEnrollments, type Enrollment } from './doers/core'
import { api, onPlanChange, socialState, subscribeSocial } from './social'
import { applySynced, getDeleted, getState, subscribeStore, type MainGoal, type Task } from './store'

/**
 * Synchronizacja planu między urządzeniami jednego konta.
 * Każde zadanie niesie czas ostatniej zmiany (`u`); przy różnicy wygrywa nowsza wersja,
 * a usunięcie pamiętamy jako „nagrobek”, żeby stara kopia z innego urządzenia nie wróciła.
 */
export interface Plan {
  tasks: Task[]
  deleted: Record<string, number>
  goal?: MainGoal | null
  doers?: Enrollment | null
}

const KEEP_DELETED = 90 * 24 * 3600 * 1000

export function mergePlans(local: Plan, remote: Plan, now = Date.now()): Plan {
  const deleted: Record<string, number> = {}
  for (const src of [remote.deleted, local.deleted])
    for (const [id, at] of Object.entries(src ?? {})) if (typeof at === 'number' && now - at < KEEP_DELETED) deleted[id] = Math.max(deleted[id] ?? 0, at)

  const byId = new Map<string, Task>()
  for (const t of remote.tasks) byId.set(t.id, t)
  for (const t of local.tasks) {
    const other = byId.get(t.id)
    if (!other || (t.u ?? 0) >= (other.u ?? 0)) byId.set(t.id, t)
  }
  for (const [id, t] of byId) {
    if (deleted[id] !== undefined && deleted[id] >= (t.u ?? 0)) byId.delete(id)
    else delete deleted[id]
  }
  // to samo wydarzenie Google pobrane osobno na dwóch urządzeniach - zostaje jedno
  const byEvent = new Map<string, Task>()
  for (const t of byId.values()) {
    if (!t.gEventId) continue
    const other = byEvent.get(t.gEventId)
    if (!other) {
      byEvent.set(t.gEventId, t)
      continue
    }
    const keepOther = (other.u ?? 0) > (t.u ?? 0) || ((other.u ?? 0) === (t.u ?? 0) && other.id < t.id)
    byId.delete(keepOther ? t.id : other.id)
    if (!keepOther) byEvent.set(t.gEventId, t)
  }
  const lg = local.goal ?? null
  const rg = remote.goal ?? null
  const goal = !rg ? lg : !lg ? rg : (lg.u ?? 0) >= (rg.u ?? 0) ? lg : rg
  return { tasks: [...byId.values()], deleted, goal, doers: mergeEnrollments(local.doers, remote.doers) }
}

/** JSON z kluczami w stałej kolejności - serwer (jsonb) oddaje je posortowane inaczej niż zapisaliśmy. */
const stable = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(stable).join(',')}]`
    : v && typeof v === 'object'
      ? `{${Object.keys(v)
          .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`)
          .join(',')}}`
      : JSON.stringify(v ?? null)
/** Przypomnienia na najbliższe tygodnie, przeliczone na czas tego urządzenia - serwer nie zna strefy czasowej. */
function remindersOf(tasks: Task[]) {
  const now = Date.now()
  return tasks
    .filter((t) => !t.done && t.date && t.time && typeof t.remind === 'number')
    .map((t) => ({ id: t.id, at: new Date(`${t.date}T${t.time}:00`).getTime() - t.remind! * 60_000, title: t.title, time: t.time!, lead: t.remind! }))
    .filter((r) => r.at > now && r.at < now + 60 * 86_400_000)
    .sort((a, b) => a.at - b.at)
    .slice(0, 300)
}

export const canon = (p: Plan) =>
  stable([[...p.tasks].sort((a, b) => a.id.localeCompare(b.id)), Object.entries(p.deleted).sort(([a], [b]) => a.localeCompare(b)), p.goal ? [p.goal.text, p.goal.by, p.goal.u] : null, p.doers ?? null])

export type SyncStatus = { state: 'off'; reason: 'guest' | 'session' | 'account' | 'server' } | { state: 'syncing' | 'ok' | 'error'; at: number | null }
let status: SyncStatus = { state: 'off', reason: 'guest' }
const statusListeners = new Set<() => void>()
function setStatus(next: SyncStatus) {
  if (JSON.stringify(next) === JSON.stringify(status)) return
  status = next
  statusListeners.forEach((l) => l())
}
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      statusListeners.add(l)
      return () => statusListeners.delete(l)
    },
    () => status,
  )
let lastOk: number | null = null

let busy = false
let again = false
let applying = false
let timer: ReturnType<typeof setTimeout> | undefined

const sameMail = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase()

/** Plan synchronizujemy tylko wtedy, gdy sesja serwera należy do tego samego konta co lokalny plan. */
function blocked(): 'guest' | 'session' | 'account' | 'server' | null {
  const s = socialState()
  const user = getState().settings.user
  if (s.status === 'unavailable') return 'server'
  if (s.status !== 'ready' || !s.me) return user || import.meta.env.DEV ? 'session' : 'guest'
  if (import.meta.env.DEV) return null
  if (!user) return 'guest'
  return sameMail(s.me.email, user.email) ? null : 'account'
}
const allowed = () => blocked() === null

export async function syncNow() {
  const why = blocked()
  if (why) return setStatus({ state: 'off', reason: why })
  if (busy) {
    again = true
    return
  }
  busy = true
  let ok = false
  setStatus({ state: 'syncing', at: lastOk })
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await api<Plan & { version: number }>('GET', '/plan')
      if (!allowed()) return
      const local: Plan = { tasks: getState().tasks, deleted: getDeleted(), goal: getState().settings.mainGoal ?? null, doers: getState().settings.doers ?? null }
      const merged = mergePlans(local, remote)
      const key = canon(merged)
      if (key !== canon(local)) {
        applying = true
        try {
          applySynced(merged.tasks, merged.deleted, merged.goal ?? null, merged.doers ?? null)
        } finally {
          applying = false
        }
      }
      if (key === canon(remote)) return void (ok = true)
      try {
        await api('PUT', '/plan', { base: remote.version, tasks: merged.tasks, deleted: merged.deleted, goal: merged.goal ?? null, doers: merged.doers ?? null, reminders: remindersOf(merged.tasks) })
        return void (ok = true)
      } catch (e) {
        // ktoś zapisał w międzyczasie - pobieramy i scalamy jeszcze raz
        if ((e as { status?: number }).status !== 409) throw e
      }
    }
  } catch {
    /* brak sieci lub serwera - spróbujemy przy następnej zmianie */
  } finally {
    busy = false
    if (ok) lastOk = Date.now()
    const why = blocked()
    setStatus(why ? { state: 'off', reason: why } : { state: ok ? 'ok' : 'error', at: lastOk })
    if (again) {
      again = false
      schedule(300)
    }
  }
}

function schedule(ms: number) {
  clearTimeout(timer)
  timer = setTimeout(syncNow, ms)
}

let started = false
export function initSync() {
  if (started) return
  started = true
  let ready = false
  subscribeSocial(() => {
    const now = allowed()
    if (now && !ready) schedule(0)
    else if (!now) setStatus({ state: 'off', reason: blocked()! })
    ready = now
  })
  let seen = getState().tasks
  let seenGoal = getState().settings.mainGoal
  let seenDoers = getState().settings.doers
  subscribeStore(() => {
    const tasks = getState().tasks
    const goal = getState().settings.mainGoal
    const doers = getState().settings.doers
    if (tasks === seen && goal === seenGoal && doers === seenDoers) return
    seen = tasks
    seenGoal = goal
    seenDoers = doers
    if (!applying) schedule(500)
  })
  onPlanChange(() => schedule(0))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && schedule(0))
  window.addEventListener('online', () => schedule(0))
  // zabezpieczenie, gdyby powiadomienie na żywo nie dotarło
  setInterval(() => document.visibilityState === 'visible' && schedule(0), 60_000)
  schedule(0)
}
