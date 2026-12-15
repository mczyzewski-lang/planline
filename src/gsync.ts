/**
 * Zmiany tytułu i terminu zadania przenosi do wydarzenia, które Planline utworzył z tego zadania.
 * Wydarzeń pobranych z Kalendarza nie dotyka - ich właścicielem jest Google.
 */
import * as g from './google'
import { getState, subscribeStore, type Task } from './store'

const sig = (t: Task) => [t.title, t.date, t.time, t.duration ?? 30].join('|')
const seen = new Map<string, string>()
const timers = new Map<string, ReturnType<typeof setTimeout>>()

function check() {
  const { tasks, settings } = getState()
  for (const t of tasks) {
    if (!t.gEventId || t.gSynced) continue
    const now = sig(t)
    const before = seen.get(t.id)
    seen.set(t.id, now)
    if (before === undefined || before === now || !settings.googleConnected) continue
    clearTimeout(timers.get(t.id))
    timers.set(
      t.id,
      setTimeout(() => {
        timers.delete(t.id)
        const fresh = getState().tasks.find((x) => x.id === t.id)
        if (fresh?.gEventId && g.hasToken()) g.updateEvent(fresh.gEventId, fresh).catch(() => {})
      }, 1500),
    )
  }
}

export function startGoogleWriteback() {
  check()
  return subscribeStore(check)
}
