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

test('ukończenie powtarzanego zadania tworzy kolejne wystąpienie, a ponowne odhaczenie go nie dubluje', async () => {
  const s = await import('./store')
  const task = s.addTask('Przegląd tygodnia', '2026-12-07')!
  s.updateTask(task.id, { repeat: 'weekly', checklist: [{ id: 'a', text: 'krok', done: true }] })
  s.updateTask(task.id, { done: true })

  const copies = () => s.getState().tasks.filter((t) => t.title === 'Przegląd tygodnia')
  expect(copies()).toHaveLength(2)
  const next = copies().find((t) => t.id !== task.id)!
  expect(next.done).toBe(false)
  expect(next.repeat).toBe('weekly')
  expect(next.checklist[0].done).toBe(false)
  expect(next.date! > s.getState().tasks.find((t) => t.id === task.id)!.date!).toBe(true)

  s.updateTask(task.id, { done: false })
  s.updateTask(task.id, { done: true })
  expect(copies()).toHaveLength(2)
})

test('kolejny termin trzyma rytm i nie wypada w przeszłości', async () => {
  const { nextRepeatDate } = await import('./store')
  expect(nextRepeatDate('daily', '2026-12-10', '2026-12-10')).toBe('2026-12-11')
  expect(nextRepeatDate('weekdays', '2026-12-11', '2026-12-11')).toBe('2026-12-14')
  expect(nextRepeatDate('weekly', '2026-11-30', '2026-12-10')).toBe('2026-12-14')
  expect(nextRepeatDate('monthly', '2027-01-31', '2027-01-31')).toBe('2027-02-28')
})

test('zaległe zadania omijają dni wolne', async () => {
  const { addTask, getState, nextWorkday, openTasksOn, runRollover, toggleDayOff, updateTask } = await import('./store')
  const { addDays, today } = await import('./dates')
  const now = today()
  const late = addTask('Zaległe', addDays(now, -2))!
  runRollover()
  const find = (id: string) => getState().tasks.find((t) => t.id === id)!
  expect(find(late.id).date).toBe(now)
  // oznaczenie dnia jako wolnego nie rusza zadań - o to pyta interfejs
  expect(toggleDayOff(addDays(now, 1))).toBe(true)
  expect(toggleDayOff(now)).toBe(true)
  expect(openTasksOn(now).map((t) => t.id)).toEqual([late.id])
  expect(nextWorkday(now)).toBe(addDays(now, 2))
  // zaległe z wcześniejszych dni omija wolne dni
  updateTask(late.id, { date: addDays(now, -1) })
  runRollover()
  expect(find(late.id).date).toBe(addDays(now, 2))
  expect(toggleDayOff(now)).toBe(false)
  expect(getState().settings.daysOff).toEqual([addDays(now, 1)])
})

test('święto jest dniem wolnym, dopóki użytkownik nie oznaczy go jako dnia pracy', async () => {
  const { isDayOff, nextWorkday, toggleDayOff, updateSettings } = await import('./store')
  updateSettings({ holidays: 'PL', daysOff: [], daysOn: [] })
  expect(isDayOff('2030-12-25')).toBe(true)
  expect(isDayOff('2030-12-23')).toBe(false)
  // Wigilia, dwa dni świąt, potem piątek
  expect(nextWorkday('2030-12-24')).toBe('2030-12-27')
  expect(toggleDayOff('2030-12-25')).toBe(false)
  expect(isDayOff('2030-12-25')).toBe(false)
  expect(toggleDayOff('2030-12-25')).toBe(true)
  expect(isDayOff('2030-12-25')).toBe(true)
  updateSettings({ holidays: 'off' })
  expect(isDayOff('2030-12-25')).toBe(false)
})

test('soboty i niedziele wolne z ustawień, osobno, z możliwością przywrócenia dnia', async () => {
  const { isDayOff, nextWorkday, toggleDayOff, updateSettings } = await import('./store')
  updateSettings({ holidays: 'off', daysOff: [], daysOn: [], satOff: false, sunOff: false })
  // 2030-06-01 to sobota, 2030-06-02 niedziela
  expect(isDayOff('2030-06-01')).toBe(false)
  updateSettings({ satOff: true })
  expect(isDayOff('2030-06-01')).toBe(true)
  expect(isDayOff('2030-06-02')).toBe(false)
  updateSettings({ sunOff: true })
  expect(nextWorkday('2030-06-01')).toBe('2030-06-03')
  expect(toggleDayOff('2030-06-01')).toBe(false)
  expect(isDayOff('2030-06-01')).toBe(false)
  expect(isDayOff('2030-06-08')).toBe(true)
  expect(toggleDayOff('2030-06-01')).toBe(true)
  updateSettings({ satOff: false, sunOff: false, daysOn: [] })
})

test('automatyczne przeniesienie nie nadpisuje nowszej zmiany z innego urządzenia', async () => {
  const { addTask, getState, getDeleted, runRollover } = await import('./store')
  const { mergePlans } = await import('./sync')
  const { addDays, today } = await import('./dates')
  // stara kopia na tym urządzeniu: dwa nieodhaczone zadania sprzed kilku dni
  const a = addTask('Zrobione na telefonie', addDays(today(), -3))!
  const b = addTask('Usunięte na telefonie', addDays(today(), -3))!
  const find = (id: string) => getState().tasks.find((t) => t.id === id)!
  const later = (find(a.id).u ?? 0) + 1000
  runRollover()
  expect(find(a.id).u).toBe(later - 1000)
  expect(find(a.id).rolledFrom).toBe(addDays(today(), -3))
  const remote = { tasks: [{ ...a, u: later, done: true }], deleted: { [b.id]: later } }
  const merged = mergePlans({ tasks: getState().tasks, deleted: getDeleted() }, remote)
  expect(merged.tasks.find((t) => t.id === a.id)!.done).toBe(true)
  expect(merged.tasks.some((t) => t.id === b.id)).toBe(false)
})
