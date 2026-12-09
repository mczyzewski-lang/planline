import { beforeAll, expect, test, vi } from 'vitest'

beforeAll(() => {
  const mem = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  })
})

test('usunięte wydarzenie z Google nie wraca przy synchronizacji, a cofnięcie je przywraca', async () => {
  const s = await import('./store')
  const ev = { id: 'g1', title: 'ax', date: '2026-12-09', time: '13:00', duration: 30, attendees: [] }
  s.mergeGoogleEvents('2026-12-07', '2026-12-14', [ev])
  const task = s.getState().tasks.find((t) => t.gEventId === 'g1')!
  expect(task).toBeTruthy()

  const removed = s.deleteTask(task.id)!
  s.mergeGoogleEvents('2026-12-07', '2026-12-14', [ev])
  expect(s.getState().tasks.some((t) => t.gEventId === 'g1')).toBe(false)

  s.restoreTask(removed)
  s.mergeGoogleEvents('2026-12-07', '2026-12-14', [ev])
  expect(s.getState().tasks.filter((t) => t.gEventId === 'g1')).toHaveLength(1)
  expect(s.getState().settings.hiddenEvents).toEqual([])
})
