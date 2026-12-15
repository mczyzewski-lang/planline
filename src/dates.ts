import { locale } from './i18n'

/** Daty trzymamy jako lokalne stringi YYYY-MM-DD - bez stref czasowych, łatwe do porównań. */
export type ISODate = string

const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date): ISODate =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromISO = (s: ISODate): Date => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const today = (): ISODate => toISO(new Date())

export const addDays = (s: ISODate, n: number): ISODate => {
  const d = fromISO(s)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Poniedziałek tygodnia, w którym leży dana data. */
export const weekStart = (s: ISODate): ISODate => {
  const d = fromISO(s)
  return addDays(s, -((d.getDay() + 6) % 7))
}

export const weekDays = (start: ISODate): ISODate[] =>
  Array.from({ length: 7 }, (_, i) => addDays(start, i))

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), opts)
const fShort = fmt({ weekday: 'short' })
const fLong = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const fMonth = fmt({ month: 'long', year: 'numeric' })
const fDayMonth = fmt({ day: 'numeric', month: 'short' })

export const weekdayShort = (s: ISODate) => fShort.format(fromISO(s)).replace('.', '')
export const longDate = (s: ISODate) => fLong.format(fromISO(s))
export const monthLabel = (s: ISODate) => fMonth.format(fromISO(s))
export const dayMonth = (s: ISODate) => fDayMonth.format(fromISO(s))
export const dayNum = (s: ISODate) => fromISO(s).getDate()

export const formatDuration = (min: number): string => {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h && m) return `${h}h ${m}m`
  return h ? `${h}h` : `${m}m`
}

export const endTime = (time: string, duration: number): string => {
  const [h, m] = time.split(':').map(Number)
  const t = (h * 60 + m + duration) % (24 * 60)
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`
}

/** Lokalny czas z offsetem strefy - format wymagany przez Google Calendar API. */
export const toRFC3339 = (date: ISODate, time: string): string => {
  const d = new Date(`${date}T${time}:00`)
  const off = -d.getTimezoneOffset()
  const sign = off >= 0 ? '+' : '-'
  const a = Math.abs(off)
  return `${date}T${time}:00${sign}${pad(Math.floor(a / 60))}:${pad(a % 60)}`
}
