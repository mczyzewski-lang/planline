import { addDays, type ISODate } from './dates'
import { t } from './i18n'

/** Kraje, dla których znamy ustawowe dni wolne od pracy. */
export const COUNTRIES = { PL: t('Polska'), DE: t('Niemcy'), CZ: t('Czechy') }
export type Country = keyof typeof COUNTRIES

/** Niedziela wielkanocna (kalendarz gregoriański). */
export function easter(year: number): ISODate {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

type Rule = [when: string | number, name: string, since?: number]

// stała data „MM-DD” albo liczba dni od Wielkanocy; trzeci element = od którego roku obowiązuje
const RULES: Record<Country, Rule[]> = {
  PL: [
    ['01-01', 'Nowy Rok'],
    ['01-06', 'Trzech Króli'],
    [0, 'Wielkanoc'],
    [1, 'Poniedziałek Wielkanocny'],
    ['05-01', 'Święto Pracy'],
    ['05-03', 'Święto Konstytucji 3 Maja'],
    [49, 'Zielone Świątki'],
    [60, 'Boże Ciało'],
    ['08-15', 'Wniebowzięcie NMP'],
    ['11-01', 'Wszystkich Świętych'],
    ['11-11', 'Święto Niepodległości'],
    ['12-24', 'Wigilia', 2025],
    ['12-25', 'Boże Narodzenie'],
    ['12-26', 'Drugi dzień świąt'],
  ],
  // święta ogólnokrajowe (bez świąt poszczególnych landów)
  DE: [
    ['01-01', 'Nowy Rok'],
    [-2, 'Wielki Piątek'],
    [1, 'Poniedziałek Wielkanocny'],
    ['05-01', 'Święto Pracy'],
    [39, 'Wniebowstąpienie'],
    [50, 'Poniedziałek Zielonych Świątek'],
    ['10-03', 'Dzień Jedności Niemiec'],
    ['12-25', 'Boże Narodzenie'],
    ['12-26', 'Drugi dzień świąt'],
  ],
  CZ: [
    ['01-01', 'Nowy Rok'],
    [-2, 'Wielki Piątek'],
    [1, 'Poniedziałek Wielkanocny'],
    ['05-01', 'Święto Pracy'],
    ['05-08', 'Dzień Zwycięstwa'],
    ['07-05', 'Cyryla i Metodego'],
    ['07-06', 'Dzień Jana Husa'],
    ['09-28', 'Dzień Państwowości'],
    ['10-28', 'Dzień Niepodległości'],
    ['11-17', 'Dzień Walki o Wolność i Demokrację'],
    ['12-24', 'Wigilia'],
    ['12-25', 'Boże Narodzenie'],
    ['12-26', 'Drugi dzień świąt'],
  ],
}

const cache = new Map<string, Map<ISODate, string>>()
function yearOf(country: Country, year: number) {
  const key = `${country}${year}`
  let map = cache.get(key)
  if (!map) {
    map = new Map()
    const e = easter(year)
    for (const [when, name, since] of RULES[country]) {
      if (since && year < since) continue
      map.set(typeof when === 'number' ? addDays(e, when) : `${year}-${when}`, name)
    }
    cache.set(key, map)
  }
  return map
}

/** Nazwa święta ustawowo wolnego od pracy w danym dniu albo null. */
export const holidayName = (date: ISODate, country: Country | null): string | null => {
  const name = country ? yearOf(country, Number(date.slice(0, 4))).get(date) : undefined
  return name ? t(name) : null
}

/** Kraj zgadywany z ustawień urządzenia: region języka, a w razie braku - strefa czasowa. */
export function guessCountry(): Country | null {
  try {
    const langs = typeof navigator !== 'undefined' ? [...(navigator.languages ?? []), navigator.language] : []
    for (const l of langs) {
      const region = (/[-_]([A-Za-z]{2})$/.exec(l ?? '')?.[1] ?? '').toUpperCase()
      if (region in COUNTRIES) return region as Country
    }
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (zone === 'Europe/Warsaw') return 'PL'
    if (zone === 'Europe/Berlin') return 'DE'
    if (zone === 'Europe/Prague') return 'CZ'
    if (langs.some((l) => /^pl\b/i.test(l ?? ''))) return 'PL'
  } catch {
    /* brak danych o urządzeniu */
  }
  return null
}
