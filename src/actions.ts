import { starFx } from './fx'
import { toggleNorthStar, updateTask, type Task } from './store'

/** Gwiazdka z animacją: nowa North Star leci do paska tygodnia. */
export function toggleStar(task: Task, el: Element | null) {
  if (toggleNorthStar(task.id) === 'on') starFx('mark', el)
}

/** Ukończenie zadania; domknięcie North Star świętujemy. */
export function toggleDone(task: Task, el: Element | null) {
  updateTask(task.id, { done: !task.done })
  if (!task.done && task.northStar) starFx('complete', el)
}
