import { useState } from 'react'
import { builtInClientId, clientId, signIn } from './auth'
import { Logo } from './icons'
import { useSocial } from './social'
import { InvitePreview } from './InvitePreview'
import { updateSettings, useStore } from './store'
import { t } from './i18n'

export const GoogleG = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.600 1.200 9.100 3.600l6.800-6.800C35.800 2.400 30.300 0 24 0 14.600 0 6.500 5.400 2.600 13.200l7.900 6.200C12.400 13.700 17.700 9.500 24 9.500z" />
    <path fill="#4285F4" d="M46.500 24.500c0-1.600-.100-3.100-.400-4.500H24v9h12.700c-.600 3-2.200 5.500-4.700 7.200l7.600 5.900c4.400-4.100 6.900-10.100 6.900-17.600z" />
    <path fill="#FBBC05" d="M10.500 28.600A14.500 14.500 0 0 1 9.500 24c0-1.600.300-3.100.800-4.600l-7.900-6.200A24 24 0 0 0 0 24c0 3.900.900 7.500 2.600 10.800l7.900-6.200z" />
    <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.600-5.900c-2.100 1.400-4.900 2.300-8.300 2.300-6.300 0-11.600-4.200-13.500-10l-7.900 6.200C6.500 42.600 14.600 48 24 48z" />
  </svg>
)

/** Ekran powitalny: jedno kliknięcie loguje i podłącza kalendarz. */
export function Login() {
  const { settings } = useStore()
  const { invite } = useSocial()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const login = async () => {
    setBusy(true)
    setError(null)
    try {
      await signIn()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (invite)
    return (
      <main className="login login--invite">
        <div className="login-card login-card--invite">
          <span className="invite-brand">
            <Logo size={28} /> Planline
          </span>
          <InvitePreview invite={invite} busy={busy} canLogin={!!clientId()} onLogin={login} />
          {error && (
            <p className="note note--warn login-error" role="alert">
              {error}
            </p>
          )}
          <button className="login-skip" onClick={() => updateSettings({ skippedLogin: true })}>
            {t('Kontynuuj bez logowania')}
          </button>
          <small className="hint login-legal">
            <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a>
          </small>
        </div>
      </main>
    )

  return (
    <main className="login">
      <div className="login-card">
        {busy ? (
          <img className="login-loader" src="./logo-loader.gif" alt={t('Logowanie…')} width={96} height={96} />
        ) : (
          <span className="login-mark">
            <Logo size={84} />
          </span>
        )}
        <h1>Planline</h1>
        <p className="login-lead">{t('Twój tydzień w jednym miejscu - zadania, North Star i spotkania z Kalendarza Google.')}</p>

        {!builtInClientId && (
          <label className="field field--stack login-config">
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

        <button className="btn btn--google" onClick={login} disabled={busy || !clientId()}>
          <GoogleG /> {busy ? t('Logowanie…') : t('Zaloguj się przez Google')}
        </button>

        {error && (
          <p className="note note--warn login-error" role="alert">
            {error} {t('Jeśli Google pokazało błąd')} <code>origin_mismatch</code>
            {t(', dodaj adres')} <code>{location.origin}</code> {t('w Google Cloud Console → Klienty → Autoryzowane źródła JavaScript.')}
          </p>
        )}

        <button className="login-skip" onClick={() => updateSettings({ skippedLogin: true })}>
          {t('Kontynuuj bez logowania')}
        </button>
        <small className="hint">{t('Bez logowania zadania zostają w tej przeglądarce. Logowanie synchronizuje je między urządzeniami i dodaje spotkania z kalendarza oraz Google Meet.')}</small>
        <small className="hint login-legal">
          <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a>
        </small>
      </div>
    </main>
  )
}
