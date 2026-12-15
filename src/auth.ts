import { forgetContacts, setGoogleContacts } from './contacts'
import { t } from './i18n'
import * as g from './google'
import { adoptSession, connectSocial, disconnectSocial } from './social'
import { getState, setUser } from './store'

/** Client ID wbudowany przy budowaniu (VITE_GOOGLE_CLIENT_ID) ma pierwszeństwo przed wpisanym w aplikacji. */
export const builtInClientId: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()

export const clientId = () => builtInClientId || getState().settings.googleClientId.trim()

export async function signIn() {
  const id = clientId()
  if (!id) throw new Error(t('Brak Client ID - uzupełnij konfigurację Google.'))
  const { user, session } = await g.connect(id, getState().settings.user?.email)
  setUser(user)
  // przestrzenie są dodatkiem - ich niedostępność nie może zepsuć logowania
  ;(session ? adoptSession(session) : connectSocial()).catch(() => {})
}

export function signOut() {
  disconnectSocial()
  g.disconnect()
  forgetContacts()
  setUser(null)
}

/**
 * Podpowiedzi gości z kontaktów Google: osobna zgoda, o którą prosimy dopiero po kliknięciu.
 * Kontakty trafiają z Google prosto do tej przeglądarki.
 */
export async function enableGoogleContacts() {
  const id = clientId()
  if (!id) throw new Error(t('Brak Client ID - uzupełnij konfigurację Google.'))
  const { user, session } = await g.connect(id, getState().settings.user?.email, true)
  setUser(user)
  if (session) adoptSession(session).catch(() => {})
  await refreshGoogleContacts()
}
export async function refreshGoogleContacts() {
  try {
    setGoogleContacts(await g.listContacts())
  } catch (e) {
    // 403: zgoda nie obejmuje kontaktów (odznaczona w oknie Google albo cofnięta)
    if ((e as { status?: number }).status === 403) {
      setGoogleContacts(null)
      throw new Error(t('Google nie udostępniło kontaktów. Zaznacz zgodę na kontakty w oknie Google i spróbuj ponownie.'))
    }
    throw e
  }
}

/** Odłącza konto Google: cofa dostęp Planline w Google i wylogowuje. */
export async function disconnectGoogle() {
  await g.revokeAccess()
  signOut()
}
