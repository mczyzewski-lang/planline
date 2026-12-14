import { starFx } from './fx'
import { playSound } from './sound'
import { weekStart } from './dates'
import { getState, northStarsOfWeek, toggleNorthStar, updateTask, type Task } from './store'

/** Gwiazdka z animacją: nowa North Star leci do paska tygodnia. */
export function toggleStar(task: Task, el: Element | null) {
  if (toggleNorthStar(task.id) !== 'on') return
  playSound('star')
  starFx('mark', el)
}

/** Ukończenie zadania; domknięcie North Star świętujemy, a komplet gwiazdek tygodnia - podwójnie. */
export function toggleDone(task: Task, el: Element | null) {
  updateTask(task.id, { done: !task.done })
  if (task.done) return
  if (!task.northStar) return playSound('done')
  const stars = task.date ? northStarsOfWeek(getState().tasks, weekStart(task.date)) : []
  const all = stars.length > 1 && stars.every((t) => t.done)
  playSound(all ? 'weekDone' : 'starDone')
  starFx(all ? 'week' : 'complete', el)
}
