/**
 * Tłumaczenia interfejsu. Kluczem jest polski tekst z kodu: t('Ustawienia') zwraca
 * 'Settings', gdy wybrany jest angielski. Brak wpisu w słowniku oznacza polski tekst.
 * Słowniki leżą w src/i18n/en/*.ts, po jednym na obszar aplikacji.
 */
export type Lang = 'pl' | 'en'

const KEY = 'planline:lang'
const dicts = import.meta.glob<Record<string, string>>('./en/*.ts', { eager: true, import: 'default' })
const en: Record<string, string> = Object.assign({}, ...Object.values(dicts))

function detect(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'pl' || saved === 'en') return saved
    const nav = typeof navigator !== 'undefined' ? navigator.language : 'pl'
    return nav && !nav.toLowerCase().startsWith('pl') ? 'en' : 'pl'
  } catch {
    return 'pl'
  }
}

let lang: Lang = detect()
if (typeof document !== 'undefined') document.documentElement.lang = lang

export const getLang = () => lang
/** Kod regionu dla Intl i toLocale*String. */
export const locale = () => (lang === 'en' ? 'en-US' : 'pl-PL')

export function setLang(next: Lang) {
  if (next === lang) return
  localStorage.setItem(KEY, next)
  location.reload()
}

/** Tekst w wybranym języku; {nazwa} w tekście zastępują wartości z vars. */
export function t(pl: string, vars?: Record<string, string | number>): string {
  let out = lang === 'en' ? (en[pl] ?? pl) : pl
  if (vars) for (const k in vars) out = out.split(`{${k}}`).join(String(vars[k]))
  return out
}

/** Wybór formy dla liczby: polska ma trzy formy, angielska dwie. */
export function plural(n: number, pl: [string, string, string], enForms: [string, string]): string {
  if (lang === 'en') return n === 1 ? enForms[0] : enForms[1]
  const d = n % 10
  const h = n % 100
  return n === 1 ? pl[0] : d >= 2 && d <= 4 && (h < 12 || h > 14) ? pl[1] : pl[2]
}
