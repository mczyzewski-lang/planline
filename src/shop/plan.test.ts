import { describe, expect, it } from 'vitest'
import { planStart, planTasks } from './plan'
import { PLAN_ETAT } from './planEtat'

describe('gotowy plan', () => {
  it('startuje w tym tygodniu do środy, potem od następnego poniedziałku', () => {
    expect(planStart('2026-12-07')).toBe('2026-12-07')
    expect(planStart('2026-12-09')).toBe('2026-12-07')
    expect(planStart('2026-12-10')).toBe('2026-12-14')
    expect(planStart('2026-12-13')).toBe('2026-12-14')
  })
  it('rozkłada wszystkie zadania na tygodnie, priorytetowe w poniedziałek', () => {
    const tasks = planTasks('2026-12-14')
    expect(tasks).toHaveLength(PLAN_ETAT.weeks.reduce((n, w) => n + w.tasks.length, 0))
    expect(new Set(tasks.map((t) => t.id)).size).toBe(tasks.length)
    expect(tasks[0]).toMatchObject({ date: '2026-12-14', northStar: true })
    expect(tasks.every((t) => !t.title.startsWith('*'))).toBe(true)
    const last = tasks[tasks.length - 1].date!
    expect(last >= '2027-04-26' && last <= '2027-04-30').toBe(true)
  })
})
