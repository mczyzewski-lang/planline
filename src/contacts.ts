/**
 * Podpowiedzi gości do spotkań. Lista powstaje z tego, co i tak jest w aplikacji:
 * osoby zaproszone stąd, uczestnicy spotkań z Kalendarza Google i członkowie przestrzeni.
 * Zostaje w tej przeglądarce - nie trafia na serwer.
 */
export interface Contact {
  email: string
  name?: string
  picture?: string | null
  /** ile razy zaproszono tę osobę z aplikacji */
  count: number
  /** kiedy ostatnio (ms), 0 = nigdy */
  last: number
  /** w ilu spotkaniach z kalendarza występuje */
  cal: number
}

const KEY = 'planline:contacts'
const LIMIT = 400

const read = (): Record<string, Contact> => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}
const write = (all: Record<string, Contact>) => {
  // przy przepełnieniu odpadają najrzadziej używani
  const rows = Object.values(all)
  if (rows.length > LIMIT) {
    rows.sort((a, b) => score(b) - score(a))
    all = Object.fromEntries(rows.slice(0, LIMIT).map((c) => [c.email, c]))
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* brak miejsca - podpowiedzi to dodatek */
  }
}
const norm = (email: string) => email.trim().toLowerCase()
const score = (c: Contact) => c.count * 3 + c.cal

/** Gość zaproszony z aplikacji. */
export function rememberGuest(email: string) {
  const all = read()
  const key = norm(email)
  const c = all[key] ?? { email: key, count: 0, last: 0, cal: 0 }
  all[key] = { ...c, count: c.count + 1, last: Date.now() }
  write(all)
}

/** Uczestnicy spotkań z ostatniej synchronizacji kalendarza - liczeni od nowa, żeby kolejne synchronizacje nie zawyżały. */
export function rememberCalendar(people: { email?: string; name?: string }[]) {
  const all = read()
  for (const c of Object.values(all)) c.cal = 0
  for (const p of people) {
    if (!p.email || !p.email.includes('@')) continue
    const key = norm(p.email)
    const c = all[key] ?? { email: key, count: 0, last: 0, cal: 0 }
    all[key] = { ...c, cal: c.cal + 1, name: c.name ?? (p.name && p.name !== p.email ? p.name : undefined) }
  }
  for (const [k, c] of Object.entries(all)) if (!c.count && !c.cal) delete all[k]
  write(all)
}

export const forgetContacts = () => {
  localStorage.removeItem(KEY)
  localStorage.removeItem(GOOGLE)
}

// --- kontakty Google: tylko po osobnej zgodzie, trzymane w tej przeglądarce ---
const GOOGLE = 'planline:gcontacts'
type Known = { email: string; name?: string; picture?: string | null }
interface GoogleBook {
  at: number
  list: Known[]
}
const book = (): GoogleBook | null => {
  try {
    const v = JSON.parse(localStorage.getItem(GOOGLE) ?? 'null')
    return v && Array.isArray(v.list) ? v : null
  } catch {
    return null
  }
}
/** Czy użytkownik włączył podpowiedzi z kontaktów Google. */
export const googleContactsOn = () => book() !== null
/** Lista starsza niż doba prosi o odświeżenie. */
export const googleContactsStale = () => {
  const b = book()
  return !!b && Date.now() - b.at > 86_400_000
}
export function setGoogleContacts(list: Known[] | null) {
  try {
    if (list) localStorage.setItem(GOOGLE, JSON.stringify({ at: Date.now(), list: list.slice(0, 3000) } satisfies GoogleBook))
    else localStorage.removeItem(GOOGLE)
  } catch {
    /* brak miejsca - zostają podpowiedzi z historii */
  }
}

/**
 * Podpowiedzi: przy pustym polu ostatnio zapraszani, potem najczęstsi; przy wpisywaniu pasujący do imienia albo adresu.
 * `extra` to osoby znane skądinąd (członkowie przestrzeni) - dają imię i zdjęcie.
 */
export function suggestGuests(query: string, extra: { email: string; name?: string; picture?: string | null }[], skip: string[] = [], max = 5): Contact[] {
  const all = read()
  // kontakty Google podpowiadamy dopiero przy wpisywaniu - przy pustym polu liczy się historia
  const typed = query.trim().length > 0
  for (const p of [...(typed ? (book()?.list ?? []) : []), ...extra]) {
    if (!p.email) continue
    const key = norm(p.email)
    const c = all[key] ?? { email: key, count: 0, last: 0, cal: 0 }
    all[key] = { ...c, name: p.name ?? c.name, picture: p.picture ?? c.picture }
  }
  const hidden = new Set(skip.map(norm))
  const q = query.trim().toLowerCase()
  const rank = (c: Contact) => {
    if (!q) return 0
    const name = (c.name ?? '').toLowerCase()
    if (c.email.startsWith(q) || name.startsWith(q)) return 2
    if (name.split(/\s+/).some((w) => w.startsWith(q))) return 2
    return c.email.includes(q) || name.includes(q) ? 1 : -1
  }
  return Object.values(all)
    .filter((c) => !hidden.has(c.email) && rank(c) >= 0 && c.email !== q)
    .sort((a, b) => rank(b) - rank(a) || b.last - a.last || score(b) - score(a) || a.email.localeCompare(b.email))
    .slice(0, max)
}
