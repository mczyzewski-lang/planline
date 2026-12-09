import * as g from './google'
import { getState, removeGoogleEvents, updateSettings } from './store'

/** Client ID wbudowany przy budowaniu (VITE_GOOGLE_CLIENT_ID) ma pierwszeństwo przed wpisanym w aplikacji. */
export const builtInClientId: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()

export const clientId = () => builtInClientId || getState().settings.googleClientId.trim()

export async function signIn() {
  const id = clientId()
  if (!id) throw new Error('Brak Client ID — uzupełnij konfigurację Google.')
  const user = await g.connect(id, getState().settings.user?.email)
  updateSettings({ user, googleConnected: true })
}

export function signOut() {
  g.disconnect()
  removeGoogleEvents()
}
