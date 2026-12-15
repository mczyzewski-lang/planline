/** Mała szyna komunikatów: logika może pokazać toast bez znajomości komponentów. */
/** Powiadomienie z rozmowy: tytuł (kto, gdzie) nad treścią i ikona z boku. */
export interface ToastMeta {
  title?: string
  icon?: 'chat' | 'spaces' | 'bell' | 'flame'
}
type Handler = (msg: string, undo?: () => void, open?: () => void, meta?: ToastMeta) => void
let handler: Handler = () => {}

export const setNotifier = (h: Handler) => {
  handler = h
}
/** open - akcja pod przyciskiem „Otwórz” (np. przejście do rozmowy). */
export const notify = (msg: string, open?: () => void, meta?: ToastMeta) => handler(msg, undefined, open, meta)
