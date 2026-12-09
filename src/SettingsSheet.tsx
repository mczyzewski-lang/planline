import { useState } from 'react'
import * as g from './google'
import { Close } from './icons'
import { removeGoogleEvents, updateSettings, useStore } from './store'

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
    if (!settings.googleClientId.trim()) return toast('Wklej najpierw Client ID.')
    setBusy(true)
    try {
      await g.connect(settings.googleClientId.trim())
      updateSettings({ googleConnected: true })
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
        </section>

        <section className="sheet-section">
          <h3>Kalendarz Google</h3>
          <p className="sheet-text">
            Pobiera spotkania z linkami Meet i salami, a z zadania pozwala utworzyć spotkanie z Google Meet. Dane
            idą bezpośrednio między tą przeglądarką a Google.
          </p>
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
            <small className="hint">
              Google Cloud Console → APIs &amp; Services → Credentials → OAuth client ID (Web application). W
              „Authorized JavaScript origins” dodaj adres: <code>{location.origin}</code>. Włącz też Google Calendar
              API.
            </small>
          </label>

          {live ? (
            <>
              <p className="status status--ok">
                Połączono
                {settings.lastSync &&
                  ` · ostatnia synchronizacja ${new Date(settings.lastSync).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`}
              </p>
              <div className="btn-row">
                <button className="btn" onClick={onSync} disabled={syncing}>
                  {syncing ? 'Synchronizuję…' : 'Synchronizuj teraz'}
                </button>
                <button
                  className="btn btn--ghost"
                  onClick={() => {
                    g.disconnect()
                    removeGoogleEvents()
                    toast('Rozłączono Kalendarz Google.')
                  }}
                >
                  Rozłącz
                </button>
              </div>
            </>
          ) : (
            <>
              {settings.googleConnected && <p className="status status--warn">Sesja Google wygasła — połącz ponownie.</p>}
              <button className="btn" onClick={connect} disabled={busy}>
                {busy ? 'Łączę…' : settings.googleConnected ? 'Połącz ponownie' : 'Połącz z Google'}
              </button>
            </>
          )}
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
