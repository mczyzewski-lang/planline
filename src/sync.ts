import { api, onPlanChange, socialState, subscribeSocial } from './social'
import { applySynced, getDeleted, getState, subscribeStore, type Task } from './store'

/**
 * Synchronizacja planu między urządzeniami jednego konta.
 * Każde zadanie niesie czas ostatniej zmiany (`u`); przy różnicy wygrywa nowsza wersja,
 * a usunięcie pamiętamy jako „nagrobek”, żeby stara kopia z innego urządzenia nie wróciła.
 */
export interface Plan {
  tasks: Task[]
  deleted: Record<string, number>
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
  // to samo wydarzenie Google pobrane osobno na dwóch urządzeniach — zostaje jedno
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
  return { tasks: [...byId.values()], deleted }
}

const canon = (p: Plan) =>
  JSON.stringify([[...p.tasks].sort((a, b) => a.id.localeCompare(b.id)), Object.entries(p.deleted).sort(([a], [b]) => a.localeCompare(b))])

let busy = false
let again = false
let applying = false
let timer: ReturnType<typeof setTimeout> | undefined

/** Plan synchronizujemy tylko wtedy, gdy sesja serwera należy do tego samego konta co lokalny plan. */
function allowed() {
  const s = socialState()
  if (s.status !== 'ready' || !s.me) return false
  return import.meta.env.DEV || s.me.email === getState().settings.user?.email
}

export async function syncNow() {
  if (!allowed()) return
  if (busy) {
    again = true
    return
  }
  busy = true
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await api<Plan & { version: number }>('GET', '/plan')
      if (!allowed()) return
      const local: Plan = { tasks: getState().tasks, deleted: getDeleted() }
      const merged = mergePlans(local, remote)
      const key = canon(merged)
      if (key !== canon(local)) {
        applying = true
        try {
          applySynced(merged.tasks, merged.deleted)
        } finally {
          applying = false
        }
      }
      if (key === canon(remote)) return
      try {
        await api('PUT', '/plan', { base: remote.version, tasks: merged.tasks, deleted: merged.deleted })
        return
      } catch (e) {
        // ktoś zapisał w międzyczasie — pobieramy i scalamy jeszcze raz
        if ((e as { status?: number }).status !== 409) throw e
      }
    }
  } catch {
    /* brak sieci lub serwera — spróbujemy przy następnej zmianie */
  } finally {
    busy = false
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
    ready = now
  })
  let seen = getState().tasks
  subscribeStore(() => {
    const tasks = getState().tasks
    if (tasks === seen) return
    seen = tasks
    if (!applying) schedule(500)
  })
  onPlanChange(() => schedule(0))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && schedule(0))
  window.addEventListener('online', () => schedule(0))
  // zabezpieczenie, gdyby powiadomienie na żywo nie dotarło
  setInterval(() => document.visibilityState === 'visible' && schedule(0), 60_000)
  schedule(0)
}
