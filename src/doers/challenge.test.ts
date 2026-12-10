import { beforeAll, expect, test, vi } from 'vitest'
import { addDays, today, weekStart } from '../dates'

beforeAll(() => {
  const mem = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  })
})

test('szkic importuje się raz, a ponowne dołączenie nie tworzy drugiego udziału', async () => {
  const { joinDoers, toggleDoers, addDoersTask } = await import('./challenge')
  const { getState, updateTask } = await import('../store')
  const draft = { id: 'draft-1', goal: 'Pierwszy klient', week: 'Oferta wysłana', titles: ['Oferta', '  ', 'Telefon'], days: [0, 2, 4], when: 'today' as const }

  expect(joinDoers(draft, 'identity', { utm_source: 'meta' })).toEqual({ joined: true, added: 2 })
  const first = getState().settings.doers!
  expect([first.start, first.angle, first.src]).toEqual([today(), 'identity', { utm_source: 'meta' }])
  expect(getState().tasks.map((t) => [t.title, t.date, t.doers])).toEqual([
    ['Oferta', today(), true],
    ['Telefon', addDays(today(), 4), true],
  ])
  expect(getState().settings.mainGoal!.text).toBe('Pierwszy klient')
  expect(getState().settings.weekGoals[weekStart(today())]).toBe('Oferta wysłana')

  // powtórka tego samego szkicu (odświeżenie, drugi klik) i wejście bez zadań
  expect(joinDoers(draft, 'outcome', {})).toEqual({ joined: false, added: 0 })
  expect(joinDoers({ id: 'draft-2', goal: '', week: '', titles: [], days: [], when: 'tomorrow' }, 'outcome', {})).toEqual({ joined: false, added: 0 })
  expect(getState().settings.doers!.id).toBe(first.id)
  expect(getState().tasks).toHaveLength(2)

  // czwarte kluczowe zadanie tygodnia zostaje zwykłym zadaniem i nie da się go dopisać do wyzwania
  addDoersTask('Trzecie', today())
  addDoersTask('Czwarte', today())
  const fourth = getState().tasks.find((t) => t.title === 'Czwarte')!
  expect(fourth.doers).toBeUndefined()
  expect(toggleDoers(fourth.id)).toBe('limit')

  // odhaczenie zmienia postęp i zostawia ślad zdarzeń
  const { initDoers, current } = await import('./challenge')
  vi.stubGlobal('window', {})
  initDoers()
  updateTask(getState().tasks[0].id, { done: true })
  expect(current()!.p.total).toBe(1)
  expect(getState().settings.doers!.marks).toEqual(expect.arrayContaining(['first', `t:${getState().tasks[0].id}`]))
})
