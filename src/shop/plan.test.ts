import { describe, expect, it } from 'vitest'
import { CATALOG, fetchAds, fetchPlan, planAt, planStart, planTasks } from './plan'

describe('gotowe plany', () => {
  it('startuje dziś tylko w poniedziałek, w pozostałe dni od następnego poniedziałku', () => {
    expect(planStart('2026-12-07')).toBe('2026-12-07')
    expect(planStart('2026-12-08')).toBe('2026-12-14')
    expect(planStart('2026-12-10')).toBe('2026-12-14')
    expect(planStart('2026-12-13')).toBe('2026-12-14')
  })
  it('katalog ma 30 planów o niepowtarzalnych adresach, a adres wskazuje plan i jego podgląd', () => {
    expect(CATALOG).toHaveLength(30)
    expect(new Set(CATALOG.map((e) => e.path)).size).toBe(30)
    expect(CATALOG.slice(0, 3).map((e) => e.id)).toEqual(['plan-etat', 'plan-firma', 'plan-b2b'])
    expect(planAt('/plan-klienci-b2b/')).toMatchObject({ entry: { id: 'plan-b2b' }, demo: false })
    expect(planAt('/gotowy-plan/demo')).toMatchObject({ entry: { id: 'plan-etat' }, demo: true })
    expect(planAt('/inna')).toBeNull()
    expect(planAt('/demo')).toBeNull()
  })
  it('każdy plan rozkłada się na zadania: jedno North Star w poniedziałek każdego tygodnia, reszta od wtorku do piątku', async () => {
    const ids = new Set<string>()
    for (const entry of CATALOG) {
      const plan = (await fetchPlan(entry.id))!
      expect(plan.id).toBe(entry.id)
      const tasks = planTasks('2026-12-14', plan)
      expect(tasks).toHaveLength(entry.tasks)
      expect(plan.weeks).toHaveLength(entry.weeks)
      const stars = tasks.filter((t) => t.northStar)
      expect(stars).toHaveLength(entry.weeks)
      expect(stars.every((t) => new Date(`${t.date}T12:00:00`).getDay() === 1)).toBe(true)
      expect(tasks.filter((t) => !t.northStar).every((t) => [2, 3, 4, 5].includes(new Date(`${t.date}T12:00:00`).getDay()))).toBe(true)
      for (const t of tasks) {
        expect(ids.has(t.id)).toBe(false)
        ids.add(t.id)
        expect(t.notes).toContain(`Plan „${plan.title}”`)
      }
      expect((await fetchAds(entry.id))!.hooks.length).toBeGreaterThanOrEqual(8)
    }
  })
  it('plan sprzedawany wcześniej zachowuje identyfikatory i długość', async () => {
    const plan = (await fetchPlan('plan-etat'))!
    const tasks = planTasks('2026-12-14', plan)
    expect(tasks[0]).toMatchObject({ id: 'plan-etat-01-0', date: '2026-12-14', northStar: true })
    const last = tasks[tasks.length - 1].date!
    expect(last >= '2027-04-26' && last <= '2027-04-30').toBe(true)
  })
  it('kroki zadania stają się listą kontrolną, a gotowiec trafia do notatki', () => {
    const plan = {
      id: 'plan-x',
      title: 'Plan X',
      weeks: [{ name: 'Start', tasks: [{ t: 'Napisz do klienta', d: 'Opis.', star: true, steps: ['Wybierz klienta', 'Wyślij wiadomość'], tpl: 'Cześć [imię]' }, { t: 'Zapisz wynik', d: 'Opis.' }] }],
    } as unknown as Parameters<typeof planTasks>[1]
    const [star, other] = planTasks('2026-12-07', plan)
    expect(star.checklist.map((c) => c.text)).toEqual(['Wybierz klienta', 'Wyślij wiadomość'])
    expect(star.checklist.every((c) => !c.done && c.id.startsWith('plan-x-'))).toBe(true)
    expect(star.notes).toContain('Gotowiec do skopiowania:\nCześć [imię]')
    expect(other.checklist).toEqual([])
    expect(other.notes).not.toContain('Gotowiec')
  })
})
