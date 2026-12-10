import { expect, test } from 'vitest'
import { angleOf, dueMarks, mergeEnrollments, progress, type DoersTask, type Enrollment } from './core'

const t = (id: string, date: string, done: boolean, extra: Partial<DoersTask> = {}): DoersTask => ({ id, date, done, doers: true, ...extra })
const e = (extra: Partial<Enrollment> = {}): Enrollment => ({ id: 'e1', start: '2026-12-10', at: 1000, u: 1000, marks: [], drafts: [], ...extra })

test('liczą się kluczowe zadania tygodnia — najwyżej 3, zwykłe zadania nie', () => {
  const tasks = [t('a', '2026-12-10', true), t('e', '2026-12-12', true), t('f', '2026-12-12', false), t('x', '2026-12-11', true, { doers: false })]
  const p = progress(tasks, e(), '2026-12-12')
  expect(p.days.map((d) => d.done)).toEqual([1, 0, 1, 0, 0, 0, 0])
  expect([p.state, p.day, p.total, p.planned, p.activeDays, p.complete]).toEqual(['active', 3, 2, 3, 2, false])
  expect(p.today).toMatchObject({ n: 3, done: 1, planned: 2 })
  const many = ['a', 'b', 'c', 'd'].map((id) => t(id, '2026-12-10', true))
  expect(progress(many, e(), '2026-12-10')).toMatchObject({ total: 3, complete: true })
  expect(dueMarks(many, e(), '2026-12-10').filter((d) => d.event === 'ChallengeTaskCompleted')).toHaveLength(3)
})

test('przed startem, w trakcie i po siedmiu dniach — koniec to nie to samo co 3/3', () => {
  expect(progress([], e(), '2026-12-09')).toMatchObject({ state: 'before', day: 0 })
  expect(progress([], e(), '2026-12-16')).toMatchObject({ state: 'active', day: 7 })
  const after = progress([t('a', '2026-12-10', true), t('late', '2026-12-17', true)], e(), '2026-12-17')
  expect(after).toMatchObject({ state: 'ended', day: 8, total: 1, complete: false })
  const all = [10, 12, 16].map((d) => t(`k${d}`, `2026-12-${d}`, true))
  expect(progress(all, e(), '2026-12-16')).toMatchObject({ state: 'active', total: 3, complete: true })
})

test('zdarzenia zgłaszamy raz: cofnięcie i ponowne odhaczenie nie liczy się drugi raz', () => {
  const tasks = [t('a', '2026-12-10', true, { u: 2000 }), t('b', '2026-12-12', true, { u: 2000 })]
  const due = dueMarks(tasks, e(), '2026-12-12')
  expect(due.map((d) => d.event).sort()).toEqual(['ChallengeTaskCompleted', 'ChallengeTaskCompleted', 'Day3Active', 'FirstTaskCompleted'])
  const marked = e({ marks: due.map((d) => d.mark) })
  expect(dueMarks(tasks, marked, '2026-12-12')).toEqual([])
  expect(dueMarks([t('a', '2026-12-10', false), t('b', '2026-12-12', true)], marked, '2026-12-12')).toEqual([])
  expect(dueMarks(tasks, marked, '2026-12-17').map((d) => d.event)).toEqual(['ChallengeEnded'])
})

test('zadanie odhaczone przed dołączeniem nie jest pierwszym zadaniem uczestnika', () => {
  expect(dueMarks([{ id: 'old', date: '2026-12-01', done: true, u: 500 }], e(), '2026-12-10')).toEqual([])
})

test('ten sam udział z dwóch urządzeń łączy się w jeden, przy różnych zostaje nowszy', () => {
  const m = mergeEnrollments(e({ marks: ['first'], drafts: ['d1'], u: 5 }), e({ marks: ['d3'], drafts: ['d1'], u: 9, closed: true }))!
  expect([m.marks, m.drafts, m.closed, m.u]).toEqual([['d3', 'first'], ['d1'], true, 9])
  expect(mergeEnrollments(e(), e({ id: 'e2', at: 5000 }))!.id).toBe('e2')
  expect(mergeEnrollments(null, e())!.id).toBe('e1')
})

test('nieznany wariant hero daje domyślny', () => {
  expect([angleOf('identity'), angleOf('<script>'), angleOf(null)]).toEqual(['identity', 'outcome', 'outcome'])
})
