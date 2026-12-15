import { describe, expect, it } from 'vitest'
import { buildReport, periodOf, shiftPeriod } from './report'
import type { Task } from './store'

const base = { title: 'x', kind: 'task', date: null, time: null, duration: null, done: false, northStar: false, order: 0, checklist: [], notes: '' }
let n = 0
const task = (p: Partial<Task>) => ({ ...base, id: `t${n++}`, ...p }) as unknown as Task

describe('podsumowanie', () => {
  it('wyznacza granice tygodnia i miesiąca', () => {
    expect(periodOf('week', '2026-12-16')).toEqual(['2026-12-14', '2026-12-21'])
    expect(periodOf('month', '2026-12-16')).toEqual(['2026-12-01', '2027-01-01'])
    expect(shiftPeriod('month', '2027-01-01', -1)).toBe('2026-12-01')
    expect(shiftPeriod('week', '2026-12-14', -2)).toBe('2026-11-30')
  })

  it('liczy zrobione zadania, gwiazdki, najlepszy dzień i porównanie', () => {
    const tasks = [
      task({ date: '2026-12-14', done: true, northStar: true }),
      task({ date: '2026-12-15', done: true }),
      task({ date: '2026-12-15', done: true, northStar: true }),
      task({ date: '2026-12-16', done: false, northStar: true }),
      task({ date: '2026-12-15', done: true, kind: 'meet' }),
      task({ date: '2026-12-08', done: true, northStar: true }),
      task({ date: '2026-11-25', done: true }),
    ]
    const r = buildReport(tasks, 'week', '2026-12-16', '2026-12-16')
    expect([r.done, r.before, r.starsDone, r.starsAll, r.activeDays]).toEqual([3, 1, 2, 3, 2])
    expect(r.bestDay).toEqual({ date: '2026-12-15', done: 2 })
    expect(r.bars.map((b) => b.done)).toEqual([1, 2, 0, 0, 0, 0, 0])
    expect(r.streak).toBe(2)
    const m = buildReport(tasks, 'month', '2026-12-16', '2026-12-16')
    expect([m.done, m.before, m.days]).toEqual([4, 1, 31])
    expect(m.streak).toBe(2)
    expect(m.bars.reduce((s, b) => s + b.done, 0)).toBe(4)
  })
})
