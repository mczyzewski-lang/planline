/** Mała szyna komunikatów: logika może pokazać toast bez znajomości komponentów. */
type Handler = (msg: string, undo?: () => void, open?: () => void) => void
let handler: Handler = () => {}

export const setNotifier = (h: Handler) => {
  handler = h
}
/** open — akcja pod przyciskiem „Otwórz” (np. przejście do rozmowy). */
export const notify = (msg: string, open?: () => void) => handler(msg, undefined, open)
