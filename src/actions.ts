import { dayFx } from './dayfx'
import { starFx } from './fx'
import { playSound } from './sound'
import { weekStart } from './dates'
import { getState, northStarsOfWeek, tasksFor, toggleNorthStar, updateTask, type Task } from './store'

/** Gwiazdka z animacją: nowa North Star leci do paska tygodnia. */
export function toggleStar(task: Task, el: Element | null) {
  if (toggleNorthStar(task.id) !== 'on') return
  playSound('star')
  starFx('mark', el)
}

/** Dzień domknięty: ma więcej niż 3 zadania i wszystkie są zrobione. */
const dayClosed = (date: Task['date']) => {
  if (!date) return false
  const items = tasksFor(getState().tasks, date)
  return items.length > 3 && items.every((t) => t.done)
}

/** Ukończenie zadania; domknięcie North Star świętujemy, komplet gwiazdek tygodnia - podwójnie, a zamknięty dzień - skromnie. */
export function toggleDone(task: Task, el: Element | null) {
  updateTask(task.id, { done: !task.done })
  if (task.done) return
  if (task.northStar) {
    const stars = task.date ? northStarsOfWeek(getState().tasks, weekStart(task.date)) : []
    const all = stars.length > 1 && stars.every((t) => t.done)
    playSound(all ? 'weekDone' : 'starDone')
    starFx(all ? 'week' : 'complete', el)
    return
  }
  if (dayClosed(task.date)) {
    playSound('dayDone')
    dayFx(el)
    return
  }
  playSound('done')
}
