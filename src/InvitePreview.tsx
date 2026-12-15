import { useState } from 'react'
import { formatDuration } from './dates'
import { plural, t } from './i18n'
import { Chat, Check, Hash, ListCheck, Users } from './icons'
import { GoogleG } from './Login'
import { inviteTitle, wantInviteTask, type InviteInfo, type InviteTask } from './social'

const Lock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2.500" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)

interface Props {
  invite: { code: string } & Partial<InviteInfo>
  busy: boolean
  /** false, gdy logowanie nie jest teraz możliwe (np. brak konfiguracji) */
  canLogin?: boolean
  onLogin: () => void
}

/**
 * Zaproszenie bez logowania: gość widzi, jakie zadania czekają w przestrzeni.
 * Wzięcie zadania, szczegóły, komentarze, czat i lista osób wymagają konta.
 */
export function InvitePreview({ invite, busy, canLogin = true, onLogin }: Props) {
  const [why, setWhy] = useState<string | null>(null)
  const list = invite.list ?? []
  const more = (invite.total ?? list.length) - list.length
  const members = invite.members ?? 0
  const messages = invite.messages ?? 0

  const gate = (reason: string, task: InviteTask | null = null) => {
    wantInviteTask(task?.id ?? null)
    setWhy(reason)
    if (canLogin && !busy) onLogin()
  }

  return (
    <div className="invite">
      <div className="invite-head">
        {invite.icon?.startsWith('data:image/') ? (
          <img className="invite-icon" src={invite.icon} alt="" />
        ) : (
          <span className="invite-icon">{invite.icon || <Hash width={22} height={22} />}</span>
        )}
        <div>
          <strong>{invite.name ?? t('Przestrzeń')}</strong>
          <small>
            {members > 0 && `${members} ${plural(members, ['osoba', 'osoby', 'osób'], ['person', 'people'])}`}
            {members > 0 && list.length > 0 && ' · '}
            {list.length > 0 && `${invite.total ?? list.length} ${plural(invite.total ?? list.length, ['zadanie', 'zadania', 'zadań'], ['task', 'tasks'])}`}
          </small>
        </div>
      </div>
      <h2 className="invite-title">{inviteTitle(invite)}</h2>

      {list.length > 0 && (
        <ul className="invite-tasks">
          {list.map((task) => (
            <li key={task.id} className={`is-${task.state}`}>
              <button className="invite-task" onClick={() => gate(task.state === 'open' ? t('Zaloguj się, żeby wziąć „{title}” do swojego planu.', { title: task.title }) : t('Zaloguj się, żeby zobaczyć szczegóły i komentarze.'), task)}>
                <span className="invite-check">{task.state === 'done' && <Check width={13} height={13} />}</span>
                <span className="invite-task-text">
                  <b>{task.title}</b>
                  {(task.time || task.duration) && <small>{[task.time, task.duration && formatDuration(task.duration)].filter(Boolean).join(' · ')}</small>}
                </span>
                {task.state === 'open' ? (
                  <span className="invite-take">{t('Biorę')}</span>
                ) : (
                  <span className="invite-state">
                    <Lock /> {task.state === 'done' ? t('Zrobione') : t('Zajęte')}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && <p className="invite-more">{t('i jeszcze {n} po zalogowaniu', { n: more })}</p>}
      {invite.list && list.length === 0 && <p className="invite-more">{t('Zadania pojawią się tutaj, gdy tylko ktoś je doda.')}</p>}

      <div className="invite-locked">
        <button onClick={() => gate(t('Zaloguj się, żeby zobaczyć, kto jest w przestrzeni i kto co robi.'))}>
          <Users width={18} height={18} />
          <span>{t('Kto co robi')}</span>
          <Lock />
        </button>
        <button onClick={() => gate(t('Zaloguj się, żeby czytać i pisać na czacie przestrzeni.'))}>
          <Chat width={18} height={18} />
          <span>{messages > 0 ? `${t('Czat')} · ${messages} ${plural(messages, ['wiadomość', 'wiadomości', 'wiadomości'], ['message', 'messages'])}` : t('Czat przestrzeni')}</span>
          <Lock />
        </button>
        <button onClick={() => gate(t('Zaloguj się, żeby zobaczyć szczegóły i komentarze.'))}>
          <ListCheck width={18} height={18} />
          <span>{t('Szczegóły i komentarze')}</span>
          <Lock />
        </button>
      </div>

      <div className="invite-cta">
        {why && (
          <p className="invite-why" role="status">
            {why}
          </p>
        )}
        {busy ? (
          <img src="./logo-loader.gif" alt={t('Logowanie…')} width={64} height={64} />
        ) : (
          <button className="btn btn--google" onClick={() => gate(why ?? '')} disabled={!canLogin}>
            <GoogleG /> {t('Dołącz przez Google')}
          </button>
        )}
        <small className="hint">{t('Zadania weźmiesz do swojego planu jednym kliknięciem. Twojego planu nikt nie zobaczy.')}</small>
      </div>
    </div>
  )
}
