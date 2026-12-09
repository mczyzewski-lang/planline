import { expect, test, vi } from 'vitest'

vi.mock('./social', () => ({ api: vi.fn(), onPlanChange: vi.fn(), socialState: () => ({ status: 'off', me: null }), subscribeSocial: vi.fn() }))
vi.mock('./store', () => ({ applySynced: vi.fn(), getDeleted: () => ({}), getState: () => ({ tasks: [], settings: {} }), subscribeStore: vi.fn() }))

const { canon, mergePlans } = await import('./sync')
import type { Task } from './store'

const task = (id: string, u: number, extra: Partial<Task> = {}): Task => ({ id, title: id, date: null, time: null, duration: null, done: false, northStar: false, kind: 'task', notes: '', checklist: [], order: 0, u, ...extra })
const now = 1_000_000_000_000

test('zadania z obu urządzeń łączą się, a przy konflikcie wygrywa nowsza wersja', () => {
  const m = mergePlans({ tasks: [task('a', 5, { title: 'nowe' }), task('b', 1)], deleted: {} }, { tasks: [task('a', 3, { title: 'stare' }), task('c', 2)], deleted: {} }, now)
  expect(m.tasks.map((t) => t.id).sort()).toEqual(['a', 'b', 'c'])
  expect(m.tasks.find((t) => t.id === 'a')!.title).toBe('nowe')
})

test('usunięcie na jednym urządzeniu usuwa zadanie na drugim, chyba że zmieniono je później', () => {
  const m = mergePlans({ tasks: [task('a', now - 50), task('b', now - 5)], deleted: {} }, { tasks: [], deleted: { a: now - 10, b: now - 10 } }, now)
  expect(m.tasks.map((t) => t.id)).toEqual(['b'])
  expect(m.deleted).toEqual({ a: now - 10 })
})

test('to samo wydarzenie Google pobrane na dwóch urządzeniach zostaje jedno', () => {
  const m = mergePlans({ tasks: [task('y', 1, { gEventId: 'g1' })], deleted: {} }, { tasks: [task('x', 1, { gEventId: 'g1' })], deleted: {} }, now)
  expect(m.tasks.map((t) => t.id)).toEqual(['x'])
})

test('plan odesłany przez serwer z inną kolejnością pól jest tym samym planem', () => {
  const a = task('a', 5)
  const b = Object.fromEntries([...Object.entries(a).reverse(), ['gone', undefined]]) as unknown as Task
  expect(canon({ tasks: [a], deleted: {} })).toBe(canon({ tasks: [b], deleted: {}, goal: null }))
})
