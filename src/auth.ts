import { forgetContacts } from './contacts'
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

/** Odłącza konto Google: cofa dostęp Planline w Google i wylogowuje. */
export async function disconnectGoogle() {
  await g.revokeAccess()
  signOut()
}
