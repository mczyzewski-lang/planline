import { useState } from 'react'
import { Avatar } from './Avatar'
import { builtInClientId, clientId, signIn, signOut } from './auth'
import * as g from './google'
import { GoogleG } from './Login'
import { Close } from './icons'
import { updateSettings, useStore } from './store'

interface Props {
  onClose: () => void
  onSync: () => Promise<void>
  syncing: boolean
  toast: (msg: string) => void
}

export function SettingsSheet({ onClose, onSync, syncing, toast }: Props) {
  const { settings } = useStore()
  const [busy, setBusy] = useState(false)
  const live = settings.googleConnected && g.hasToken()

  const connect = async () => {
    setBusy(true)
    try {
      await signIn()
      await onSync()
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Ustawienia" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>Ustawienia</h2>
          <button className="iconbtn" onClick={onClose} aria-label="Zamknij">
            <Close />
          </button>
        </header>

        <section className="sheet-section">
          <h3>Planowanie</h3>
          <label className="switch-row">
            <span>
              <strong>Przenoś nieukończone zadania</strong>
              <small>
                Zadania, których nie zamkniesz danego dnia, automatycznie przeskakują na kolejny dzień. Spotkania
                zostają w swoim terminie.
              </small>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={settings.rollover}
              onChange={(e) => updateSettings({ rollover: e.target.checked })}
            />
          </label>
          <label className="switch-row">
            <span>
              <strong>Dźwięki</strong>
              <small>Krótki sygnał przy oznaczeniu North Star i ukończeniu zadania.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={settings.sounds !== false} onChange={(e) => updateSettings({ sounds: e.target.checked })} />
          </label>
        </section>

        <section className="sheet-section">
          <h3>North Star</h3>
          <div className="switch-row">
            <span>
              <strong>Limit na tydzień</strong>
              <small>Ile zadań najwyżej może być North Star w jednym tygodniu. Mniej znaczy wyraźniejszy priorytet.</small>
            </span>
            <div className="stepper" role="group" aria-label="Limit North Star na tydzień">
              <button
                aria-label="Mniej"
                disabled={settings.maxNorthStars <= 1}
                onClick={() => updateSettings({ maxNorthStars: settings.maxNorthStars - 1 })}
              >
                −
              </button>
              <output aria-live="polite">{settings.maxNorthStars}</output>
              <button
                aria-label="Więcej"
                disabled={settings.maxNorthStars >= 7}
                onClick={() => updateSettings({ maxNorthStars: settings.maxNorthStars + 1 })}
              >
                +
              </button>
            </div>
          </div>
        </section>

        <section className="sheet-section">
          <h3>Konto Google</h3>
          {settings.user ? (
            <>
              <div className="account">
                <Avatar user={settings.user} size={44} />
                <span>
                  <strong>{settings.user.name}</strong>
                  <small>{settings.user.email}</small>
                </span>
              </div>
              {live ? (
                <p className="status status--ok">
                  Kalendarz połączony
                  {settings.lastSync &&
                    ` · synchronizacja ${new Date(settings.lastSync).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`}
                </p>
              ) : (
                <p className="status status--warn">Sesja Google wygasła — zaloguj się ponownie, aby odświeżyć kalendarz.</p>
              )}
              <div className="btn-row">
                {live ? (
                  <button className="btn" onClick={onSync} disabled={syncing}>
                    {syncing ? 'Synchronizuję…' : 'Synchronizuj teraz'}
                  </button>
                ) : (
                  <button className="btn btn--google" onClick={connect} disabled={busy}>
                    <GoogleG /> {busy ? 'Logowanie…' : 'Zaloguj ponownie'}
                  </button>
                )}
                <button
                  className="btn btn--ghost"
                  onClick={() => {
                    signOut()
                    toast('Wylogowano.')
                  }}
                >
                  Wyloguj
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="sheet-text">
                Zaloguj się, aby widzieć spotkania z linkami Meet i salami oraz tworzyć spotkania z zadań. Dane idą
                bezpośrednio między tą przeglądarką a Google.
              </p>
              {!builtInClientId && (
                <label className="field field--stack">
                  <span className="field-label">OAuth Client ID</span>
                  <input
                    className="input"
                    placeholder="1234567890-abc.apps.googleusercontent.com"
                    value={settings.googleClientId}
                    onChange={(e) => updateSettings({ googleClientId: e.target.value })}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
              )}
              <button className="btn btn--google" onClick={connect} disabled={busy || !clientId()}>
                <GoogleG /> {busy ? 'Logowanie…' : 'Zaloguj się przez Google'}
              </button>
            </>
          )}
          <small className="hint">
            Adres tej aplikacji musi być dodany w Google Cloud Console → Klienty → Autoryzowane źródła JavaScript:{' '}
            <code>{location.origin}</code>
          </small>
        </section>

        <section className="sheet-section">
          <h3>Szybkie dodawanie</h3>
          <ul className="cheats">
            <li>
              <code>13:00 60m Call</code> <span>o 13:00, przez 60 minut</span>
            </li>
            <li>
              <code>45m Raport</code> <span>bez godziny, szacowane 45 minut</span>
            </li>
            <li>
              <code>9:30 1h30m Warsztat</code> <span>godziny i minuty</span>
            </li>
            <li>
              <code>* Oferta dla klienta</code> <span>gwiazdka = North Star tygodnia</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}
