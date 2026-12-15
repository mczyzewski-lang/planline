import { useState } from 'react'
import { Avatar } from './Avatar'
import { builtInClientId, clientId, disconnectGoogle, signIn, signOut } from './auth'
import * as g from './google'
import { GoogleG } from './Login'
import { Star3D } from './Board'
import { Close, Star } from './icons'
import { install, useInstall } from './install'
import { COUNTRIES, type Country } from './holidays'
import { holidayCountry, updateSettings, useStore } from './store'
import { syncNow, useSyncStatus } from './sync'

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
  const sync = useSyncStatus()
  const installMode = useInstall()
  const hhmm = (at: number | null) => (at ? new Date(at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : null)
  const syncText =
    sync.state === 'off'
      ? {
          guest: 'Wyłączona - zaloguj się przez Google, żeby mieć te same zadania na telefonie i komputerze.',
          session: 'Wyłączona na tym urządzeniu - zaloguj się ponownie, żeby połączyć je z kontem.',
          account: 'Wyłączona - to urządzenie jest połączone z innym kontem. Wyloguj się i zaloguj ponownie.',
          server: 'Niedostępna - serwer nie ma skonfigurowanej bazy danych.',
        }[sync.reason]
      : sync.state === 'error'
        ? `Nie udało się połączyć z serwerem${hhmm(sync.at) ? ` (ostatnio: ${hhmm(sync.at)})` : ''}. Spróbuję ponownie przy następnej zmianie.`
        : sync.state === 'syncing'
          ? 'Synchronizuję…'
          : `Działa - ostatnio ${hhmm(sync.at)}. Zmiany pojawiają się na innych urządzeniach po chwili.`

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
              <strong>Święta jako dni wolne</strong>
              <small>Dni ustawowo wolne od pracy są od razu oznaczone jako wolne. Pojedyncze święto przywrócisz kliknięciem w nazwę dnia.</small>
            </span>
            <select className="input holidays-select" value={holidayCountry(settings) ?? 'off'} onChange={(e) => updateSettings({ holidays: e.target.value as Country | 'off' })} aria-label="Kraj świąt">
              {Object.entries(COUNTRIES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
              <option value="off">Wyłączone</option>
            </select>
          </label>
          <label className="switch-row">
            <span>
              <strong>Soboty wolne</strong>
              <small>Każda sobota jest od razu dniem wolnym. Pojedynczą sobotę przywrócisz kliknięciem w nazwę dnia.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={!!settings.satOff} onChange={(e) => updateSettings({ satOff: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span>
              <strong>Niedziele wolne</strong>
              <small>Każda niedziela jest od razu dniem wolnym. Pojedynczą niedzielę przywrócisz kliknięciem w nazwę dnia.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={!!settings.sunOff} onChange={(e) => updateSettings({ sunOff: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span>
              <strong>Dźwięki</strong>
              <small>Krótki sygnał przy oznaczeniu North Star i ukończeniu zadania.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={settings.sounds !== false} onChange={(e) => updateSettings({ sounds: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span>
              <strong>Ikony przy zadaniach</strong>
              <small>Mała ikona dobierana po tytule, np. siłownia, zakupy, lekarz. Zmienisz ją w szczegółach zadania.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={!!settings.taskIcons} onChange={(e) => updateSettings({ taskIcons: e.target.checked })} />
          </label>
        </section>

        <section className="sheet-section">
          <h3>Urządzenia</h3>
          <div className="switch-row">
            <span>
              <strong>
                <span className={`syncdot syncdot--${sync.state}`} /> Synchronizacja zadań
              </strong>
              <small>{syncText}</small>
            </span>
            {sync.state === 'off' && (sync.reason === 'session' || sync.reason === 'guest') ? (
              <button className="btn btn--ghost" onClick={connect} disabled={busy || !clientId()}>
                Zaloguj
              </button>
            ) : sync.state !== 'off' ? (
              <button className="btn btn--ghost" onClick={() => syncNow()} disabled={sync.state === 'syncing'}>
                Odśwież
              </button>
            ) : null}
          </div>
          <div className="switch-row">
            <span>
              <strong>Aplikacja na ekranie</strong>
              <small>
                {installMode === 'installed'
                  ? 'Planline jest zainstalowany na tym urządzeniu.'
                  : installMode === 'ios'
                    ? 'W Safari dotknij „Udostępnij”, a potem „Do ekranu początkowego”.'
                    : installMode === 'prompt'
                      ? 'Otwiera się jak zwykła aplikacja - z własną ikoną, bez paska przeglądarki.'
                      : 'W menu przeglądarki wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.'}
              </small>
            </span>
            {installMode === 'prompt' && (
              <button className="btn" onClick={() => install().then((ok) => ok && toast('Planline zainstalowany.'))}>
                Zainstaluj
              </button>
            )}
          </div>
        </section>

        <section className="sheet-section">
          <h3>North Star</h3>
          <div className="switch-row switch-row--star">
            <span className="task-starmark settings-star">
              <Star filled width={30} height={30} />
              <Star3D />
            </span>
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
                <p className="status">
                  Jesteś zalogowany, zadania synchronizują się normalnie. Wygasł tylko dostęp do Kalendarza Google (Google przyznaje go na godzinę) -
                  odnów go, żeby pobrać nowe spotkania.
                </p>
              )}
              <div className="btn-row">
                {live ? (
                  <button className="btn" onClick={onSync} disabled={syncing}>
                    {syncing ? 'Synchronizuję…' : 'Synchronizuj teraz'}
                  </button>
                ) : (
                  <button className="btn btn--google" onClick={connect} disabled={busy}>
                    <GoogleG /> {busy ? 'Łączę…' : 'Odnów dostęp do kalendarza'}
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
              <button
                className="linkbtn linkbtn--danger"
                onClick={async () => {
                  if (!window.confirm('Odłączyć konto Google? Planline straci dostęp do Twojego Kalendarza, a Ty zostaniesz wylogowany.')) return
                  await disconnectGoogle()
                  toast('Konto Google odłączone. Planline nie ma już dostępu do Kalendarza.')
                }}
              >
                Odłącz konto Google
              </button>
              <small className="hint">Odłączenie cofa dostęp Planline do Kalendarza w Twoim koncie Google.</small>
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
