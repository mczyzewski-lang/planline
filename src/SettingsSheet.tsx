import { digestOn, disablePush, enablePush, pushStatus, setDigest, testPush, type PushStatus } from './push'
import { api, socialState, subscribeSocial } from './social'
import { longDate } from './dates'
import { getLang, locale, setLang, t } from './i18n'
import { useEffect, useState, useSyncExternalStore } from 'react'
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
  const hhmm = (at: number | null) => (at ? new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) : null)
  const syncText =
    sync.state === 'off'
      ? {
          guest: t('Wyłączona - zaloguj się przez Google, żeby mieć te same zadania na telefonie i komputerze.'),
          session: t('Wyłączona na tym urządzeniu - zaloguj się ponownie, żeby połączyć je z kontem.'),
          account: t('Wyłączona - to urządzenie jest połączone z innym kontem. Wyloguj się i zaloguj ponownie.'),
          server: t('Niedostępna - serwer nie ma skonfigurowanej bazy danych.'),
        }[sync.reason]
      : sync.state === 'error'
        ? hhmm(sync.at)
          ? t('Nie udało się połączyć z serwerem (ostatnio: {time}). Spróbuję ponownie przy następnej zmianie.', { time: hhmm(sync.at)! })
          : t('Nie udało się połączyć z serwerem. Spróbuję ponownie przy następnej zmianie.')
        : sync.state === 'syncing'
          ? t('Synchronizuję…')
          : t('Działa - ostatnio {time}. Zmiany pojawiają się na innych urządzeniach po chwili.', { time: hhmm(sync.at) ?? '' })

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
      <div className="sheet" role="dialog" aria-modal="true" aria-label={t('Ustawienia')} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>{t('Ustawienia')}</h2>
          <button className="iconbtn" onClick={onClose} aria-label={t('Zamknij')}>
            <Close />
          </button>
        </header>

        <section className="sheet-section">
          <h3>{t('Planowanie')}</h3>
          <label className="switch-row">
            <span>
              <strong>{t('Przenoś nieukończone zadania')}</strong>
              <small>
                {t('Zadania, których nie zamkniesz danego dnia, automatycznie przeskakują na kolejny dzień. Spotkania zostają w swoim terminie.')}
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
              <strong>{t('Święta jako dni wolne')}</strong>
              <small>{t('Dni ustawowo wolne od pracy są od razu oznaczone jako wolne. Pojedyncze święto przywrócisz kliknięciem w nazwę dnia.')}</small>
            </span>
            <select className="input holidays-select" value={holidayCountry(settings) ?? 'off'} onChange={(e) => updateSettings({ holidays: e.target.value as Country | 'off' })} aria-label={t('Kraj świąt')}>
              {Object.entries(COUNTRIES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
              <option value="off">{t('Wyłączone')}</option>
            </select>
          </label>
          <label className="switch-row">
            <span>
              <strong>{t('Soboty wolne')}</strong>
              <small>{t('Każda sobota jest od razu dniem wolnym. Pojedynczą sobotę przywrócisz kliknięciem w nazwę dnia.')}</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={!!settings.satOff} onChange={(e) => updateSettings({ satOff: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span>
              <strong>{t('Niedziele wolne')}</strong>
              <small>{t('Każda niedziela jest od razu dniem wolnym. Pojedynczą niedzielę przywrócisz kliknięciem w nazwę dnia.')}</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={!!settings.sunOff} onChange={(e) => updateSettings({ sunOff: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span>
              <strong>{t('Dźwięki')}</strong>
              <small>{t('Krótki sygnał przy oznaczeniu North Star i ukończeniu zadania.')}</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={settings.sounds !== false} onChange={(e) => updateSettings({ sounds: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span>
              <strong>{t('Ikony przy zadaniach')}</strong>
              <small>{t('Mała ikona dobierana po tytule, np. siłownia, zakupy, lekarz. Zmienisz ją w szczegółach zadania.')}</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={!!settings.taskIcons} onChange={(e) => updateSettings({ taskIcons: e.target.checked })} />
          </label>
        </section>

        <section className="sheet-section">
          <h3>{t('Język')}</h3>
          <div className="btn-row" role="group" aria-label={t('Język')}>
            <button className={getLang() === 'pl' ? 'btn' : 'btn btn--ghost'} aria-pressed={getLang() === 'pl'} onClick={() => setLang('pl')}>
              Polski
            </button>
            <button className={getLang() === 'en' ? 'btn' : 'btn btn--ghost'} aria-pressed={getLang() === 'en'} onClick={() => setLang('en')}>
              English
            </button>
          </div>
        </section>

        <PushSection toast={toast} />

        <section className="sheet-section">
          <h3>{t('Urządzenia')}</h3>
          <div className="switch-row">
            <span>
              <strong>
                <span className={`syncdot syncdot--${sync.state}`} /> {t('Synchronizacja zadań')}
              </strong>
              <small>{syncText}</small>
            </span>
            {sync.state === 'off' && (sync.reason === 'session' || sync.reason === 'guest') ? (
              <button className="btn btn--ghost" onClick={connect} disabled={busy || !clientId()}>
                {t('Zaloguj')}
              </button>
            ) : sync.state !== 'off' ? (
              <button className="btn btn--ghost" onClick={() => syncNow()} disabled={sync.state === 'syncing'}>
                {t('Odśwież')}
              </button>
            ) : null}
          </div>
          {sync.state !== 'off' && <Backups toast={toast} />}
          <div className="switch-row">
            <span>
              <strong>{t('Aplikacja na ekranie')}</strong>
              <small>
                {installMode === 'installed'
                  ? t('Planline jest zainstalowany na tym urządzeniu.')
                  : installMode === 'ios'
                    ? t('W Safari dotknij „Udostępnij”, a potem „Do ekranu początkowego”.')
                    : installMode === 'prompt'
                      ? t('Otwiera się jak zwykła aplikacja - z własną ikoną, bez paska przeglądarki.')
                      : t('W menu przeglądarki wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.')}
              </small>
            </span>
            {installMode === 'prompt' && (
              <button className="btn" onClick={() => install().then((ok) => ok && toast(t('Planline zainstalowany.')))}>
                {t('Zainstaluj')}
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
              <strong>{t('Limit na tydzień')}</strong>
              <small>{t('Ile zadań najwyżej może być North Star w jednym tygodniu. Mniej znaczy wyraźniejszy priorytet.')}</small>
            </span>
            <div className="stepper" role="group" aria-label={t('Limit North Star na tydzień')}>
              <button
                aria-label={t('Mniej')}
                disabled={settings.maxNorthStars <= 1}
                onClick={() => updateSettings({ maxNorthStars: settings.maxNorthStars - 1 })}
              >
                −
              </button>
              <output aria-live="polite">{settings.maxNorthStars}</output>
              <button
                aria-label={t('Więcej')}
                disabled={settings.maxNorthStars >= 7}
                onClick={() => updateSettings({ maxNorthStars: settings.maxNorthStars + 1 })}
              >
                +
              </button>
            </div>
          </div>
        </section>

        <section className="sheet-section">
          <h3>{t('Konto Google')}</h3>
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
                  {t('Kalendarz połączony')}
                  {settings.lastSync &&
                    ` · ${t('synchronizacja {time}', { time: new Date(settings.lastSync).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) })}`}
                </p>
              ) : (
                <p className="status">
                  {t('Jesteś zalogowany, zadania synchronizują się normalnie. Wygasł tylko dostęp do Kalendarza Google (Google przyznaje go na godzinę) - odnów go, żeby pobrać nowe spotkania.')}
                </p>
              )}
              <div className="btn-row">
                {live ? (
                  <button className="btn" onClick={onSync} disabled={syncing}>
                    {syncing ? t('Synchronizuję…') : t('Synchronizuj teraz')}
                  </button>
                ) : (
                  <button className="btn btn--google" onClick={connect} disabled={busy}>
                    <GoogleG /> {busy ? t('Łączę…') : t('Odnów dostęp do kalendarza')}
                  </button>
                )}
                <button
                  className="btn btn--ghost"
                  onClick={() => {
                    signOut()
                    toast(t('Wylogowano.'))
                  }}
                >
                  {t('Wyloguj')}
                </button>
              </div>
              <button
                className="linkbtn linkbtn--danger"
                onClick={async () => {
                  if (!window.confirm(t('Odłączyć konto Google? Planline straci dostęp do Twojego Kalendarza, a Ty zostaniesz wylogowany.'))) return
                  await disconnectGoogle()
                  toast(t('Konto Google odłączone. Planline nie ma już dostępu do Kalendarza.'))
                }}
              >
                {t('Odłącz konto Google')}
              </button>
              <small className="hint">{t('Odłączenie cofa dostęp Planline do Kalendarza w Twoim koncie Google.')}</small>
            </>
          ) : (
            <>
              <p className="sheet-text">
                {t('Zaloguj się, aby widzieć spotkania z linkami Meet i salami oraz tworzyć spotkania z zadań. Spotkania z kalendarza zapisują się w Twoim planie.')}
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
                <GoogleG /> {busy ? t('Logowanie…') : t('Zaloguj się przez Google')}
              </button>
            </>
          )}
          <small className="hint">
            {t('Adres tej aplikacji musi być dodany w Google Cloud Console → Klienty → Autoryzowane źródła JavaScript:')}{' '}
            <code>{location.origin}</code>
          </small>
        </section>

        <section className="sheet-section">
          <h3>{t('Szybkie dodawanie')}</h3>
          <ul className="cheats">
            <li>
              <code>13:00 60m Call</code> <span>{t('o 13:00, przez 60 minut')}</span>
            </li>
            <li>
              <code>45m Raport</code> <span>{t('bez godziny, szacowane 45 minut')}</span>
            </li>
            <li>
              <code>9:30 1h30m Warsztat</code> <span>{t('godziny i minuty')}</span>
            </li>
            <li>
              <code>* Oferta dla klienta</code> <span>{t('gwiazdka = North Star tygodnia')}</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}

/** Powiadomienia z przestrzeni na tym urządzeniu: wiadomości, wzmianki, przypisane zadania. */
function PushSection({ toast }: { toast: (msg: string) => void }) {
  const signedIn = useSyncExternalStore(subscribeSocial, () => socialState().me !== null)
  const [status, setStatus] = useState<PushStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [digest, setDigestState] = useState(digestOn)
  useEffect(() => {
    pushStatus().then(setStatus, () => setStatus('unsupported'))
  }, [])
  const run = async (fn: () => Promise<PushStatus>, done: (s: PushStatus) => string | null) => {
    setBusy(true)
    try {
      const next = await fn()
      setStatus(next)
      const msg = done(next)
      if (msg) toast(msg)
    } catch (e) {
      toast(e instanceof Error ? e.message : t('Nie udało się włączyć powiadomień.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="sheet-section">
      <h3>{t('Powiadomienia')}</h3>
      {!signedIn ? (
        <p className="sheet-text">{t('Zaloguj się, żeby dostawać powiadomienia z przestrzeni.')}</p>
      ) : status === 'install' ? (
        <p className="sheet-text">{t('Na iPhonie powiadomienia działają po dodaniu Planline do ekranu głównego. W Safari stuknij Udostępnij, potem „Do ekranu początkowego”, i otwórz Planline z nowej ikony.')}</p>
      ) : status === 'unsupported' ? (
        <p className="sheet-text">{t('Ta przeglądarka nie obsługuje powiadomień.')}</p>
      ) : status === 'denied' ? (
        <p className="sheet-text">{t('Powiadomienia są zablokowane dla tej strony. Odblokuj je w ustawieniach przeglądarki i wróć tutaj.')}</p>
      ) : status === 'on' ? (
        <>
          <p className="sheet-text">{t('Powiadomienia są włączone na tym urządzeniu.')}</p>
          <label className="check-row">
            <input
              type="checkbox"
              checked={digest}
              onChange={(e) => {
                setDigestState(e.target.checked)
                void setDigest(e.target.checked)
              }}
            />
            <span>{t('Podsumowanie tygodnia (niedziela 18:00) i miesiąca (1. dnia o 9:00)')}</span>
          </label>
          <div className="btn-row">
            <button
              className="btn"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  const r = await testPush()
                  toast(r.sent ? t('Wysłane. Powiadomienie powinno pojawić się za chwilę.') : t('Nie udało się wysłać. Wyłącz i włącz powiadomienia, a potem spróbuj ponownie.'))
                } catch (e) {
                  toast(e instanceof Error ? e.message : t('Nie udało się wysłać. Wyłącz i włącz powiadomienia, a potem spróbuj ponownie.'))
                } finally {
                  setBusy(false)
                }
              }}
            >
              {t('Wyślij próbne')}
            </button>
            <button className="btn btn--ghost" disabled={busy} onClick={() => run(disablePush, () => t('Powiadomienia wyłączone na tym urządzeniu.'))}>
              {t('Wyłącz powiadomienia')}
            </button>
          </div>
        </>
      ) : status === 'off' ? (
        <>
          <button className="btn" disabled={busy} onClick={() => run(enablePush, (s) => (s === 'on' ? t('Powiadomienia włączone.') : s === 'denied' ? t('Powiadomienia są zablokowane dla tej strony. Odblokuj je w ustawieniach przeglądarki i wróć tutaj.') : null))}>
            {t('Włącz powiadomienia')}
          </button>
          <small className="hint">{t('Dostaniesz powiadomienie o wiadomości, wzmiance i przypisanym zadaniu, gdy Planline jest zamknięty.')}</small>
        </>
      ) : null}
    </section>
  )
}

interface Backup {
  day: string
  at: number
  tasks: number
  open: number
}

/** Kopie planu z ostatnich dni: stan sprzed pierwszej zmiany każdego dnia. */
function Backups({ toast }: { toast: (msg: string) => void }) {
  const [list, setList] = useState<Backup[] | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const show = async () => {
    setOpen(true)
    try {
      setList(await api<Backup[]>('GET', '/plan/backups'))
    } catch {
      setOpen(false)
      toast(t('Nie udało się wczytać kopii planu.'))
    }
  }
  const restore = async (b: Backup) => {
    if (!confirm(t('Przywrócić plan z początku dnia {date}? Zadania dodane i zmienione później znikną na wszystkich urządzeniach. Wydarzenia z Kalendarza Google zostaną.', { date: longDate(b.day) }))) return
    setBusy(true)
    try {
      await api('POST', '/plan/restore', { day: b.day })
      await syncNow()
      toast(t('Plan przywrócony z kopii.'))
      setOpen(false)
    } catch (e) {
      toast((e as Error).message || t('Nie udało się przywrócić kopii.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="switch-row">
        <span>
          <strong>{t('Kopie planu')}</strong>
          <small>{t('Codziennie zapisuję stan zadań sprzed pierwszej zmiany. Kopie trzymam 14 dni.')}</small>
        </span>
        {!open && (
          <button className="btn btn--ghost" onClick={show}>
            {t('Pokaż')}
          </button>
        )}
      </div>
      {open && (
        <ul className="backups">
          {!list && <li className="backups-empty">{t('Wczytuję…')}</li>}
          {list?.length === 0 && <li className="backups-empty">{t('Nie ma jeszcze żadnej kopii. Pierwsza powstanie przy najbliższej zmianie w planie.')}</li>}
          {list?.map((b) => (
            <li key={b.day}>
              <span>
                <strong>{longDate(b.day)}</strong>
                <small>{t('{n} do zrobienia, {all} razem', { n: b.open, all: b.tasks })}</small>
              </span>
              <button className="btn btn--ghost" onClick={() => restore(b)} disabled={busy}>
                {t('Przywróć')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
