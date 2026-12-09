/** Mała szyna komunikatów: logika może pokazać toast bez znajomości komponentów. */
let handler: (msg: string) => void = () => {}

export const setNotifier = (h: (msg: string) => void) => {
  handler = h
}
export const notify = (msg: string) => handler(msg)
