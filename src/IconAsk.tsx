import { t } from './i18n'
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
    <div className="iconask" role="dialog" aria-label={t('Ikony przy zadaniach')}>
      <span className="iconask-icon">
        <TaskIcon icon={icon} size={22} />
      </span>
      <p>
        <strong>{t('Dodawać ikony do takich zadań?')}</strong>
        <small>{t('To zadanie pasuje do ikony „{label}”. Ikonę zmienisz lub wyłączysz w szczegółach zadania.', { label: icon.label })}</small>
      </p>
      <div className="iconask-actions">
        <button className="btn btn--ghost" onClick={() => answer(false)}>
          {t('Nie')}
        </button>
        <button className="btn" onClick={() => answer(true)}>
          {t('Tak, używaj')}
        </button>
      </div>
    </div>
  )
}
