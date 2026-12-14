import { useSyncExternalStore } from 'react'
import { updateSettings } from './store'
import { TaskIcon, getIconAsk, setIconAsk, subscribeIconAsk } from './taskIcons'

/** Mały dymek przy pierwszym zadaniu, do którego pasuje ikona: pytamy raz, czy ich używać. */
export function IconAsk() {
  const icon = useSyncExternalStore(subscribeIconAsk, getIconAsk)
  if (!icon) return null
  const answer = (taskIcons: boolean) => {
    updateSettings({ taskIcons })
    setIconAsk(null)
  }
  return (
    <div className="iconask" role="dialog" aria-label="Ikony przy zadaniach">
      <span className="iconask-icon">
        <TaskIcon icon={icon} size={22} />
      </span>
      <p>
        <strong>Dodawać ikony do takich zadań?</strong>
        <small>To zadanie pasuje do ikony „{icon.label}”. Ikonę zmienisz lub wyłączysz w szczegółach zadania.</small>
      </p>
      <div className="iconask-actions">
        <button className="btn btn--ghost" onClick={() => answer(false)}>
          Nie
        </button>
        <button className="btn" onClick={() => answer(true)}>
          Tak, używaj
        </button>
      </div>
    </div>
  )
}
