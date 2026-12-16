import { checkFx, dayFx } from './dayfx'
import { starFx } from './fx'
import { playSound } from './sound'
import { today, weekStart } from './dates'
import { t } from './i18n'
import { notify } from './notify'
import { starStreak } from './report'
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

/** Kółko odhaczenia „wskakuje” i puszcza zieloną falę - tak samo na liście i w panelu zadania. */
function popCheck(el: Element | null) {
  const dot = el?.querySelector('span') ?? null
  if (!dot?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  dot.animate([{ transform: 'scale(0.7)' }, { transform: 'scale(1.22)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)' })
  dot.animate([{ boxShadow: '0 0 0 0 rgba(31, 157, 98, 0.45)' }, { boxShadow: '0 0 0 12px rgba(31, 157, 98, 0)' }], { duration: 520, easing: 'ease-out' })
}

/** Ukończenie zadania; domknięcie North Star świętujemy, komplet gwiazdek tygodnia - podwójnie, a zamknięty dzień - skromnie. */
export function toggleDone(task: Task, el: Element | null) {
  updateTask(task.id, { done: !task.done })
  if (task.done) return
  popCheck(el)
  checkFx(el)
  if (task.northStar) {
    const stars = task.date ? northStarsOfWeek(getState().tasks, weekStart(task.date)) : []
    const all = stars.length > 1 && stars.every((t) => t.done)
    playSound(all ? 'weekDone' : 'starDone')
    starFx(all ? 'week' : 'complete', el)
    // ostatnia gwiazdka bieżącego tygodnia domyka go i przedłuża serię
    if (stars.every((t) => t.done) && task.date && weekStart(task.date) === weekStart(today())) {
      const n = starStreak(getState().tasks).current
      if (n > 0)
        notify(n === 1 ? t('Wszystkie kluczowe zadania tygodnia zrobione. Seria właśnie się zaczęła.') : t('Wszystkie kluczowe zadania tygodnia zrobione. Seria: {n} tyg. z rzędu.', { n }), undefined, { title: t('Tydzień domknięty!'), icon: 'flame' })
    }
    return
  }
  if (dayClosed(task.date)) {
    playSound('dayDone')
    dayFx(el)
    return
  }
  playSound('done')
}
