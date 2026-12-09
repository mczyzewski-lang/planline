export interface ParsedInput {
  title: string
  time: string | null
  duration: number | null
  northStar: boolean
}

const TIME = /^(\d{1,2})[:.](\d{2})(?=\s|$)/
// 60m, 45min, 1h, 1.5h, 1h30m, 1h 30m
const DUR = /^(?:(\d+(?:[.,]\d+)?)\s*(?:h|g|godz)\.?\s*)?(?:(\d+)\s*(?:min|m)\.?)?(?=\s|$)/i

/**
 * Szybkie dodawanie: `hh:mm XXm Nazwa`.
 * Każdy z członów jest opcjonalny; `*` na początku oznacza North Star.
 *   "13:00 60m Call"      → 13:00, 60 min, "Call"
 *   "45m Raport"          → bez godziny, 45 min, "Raport"
 *   "* 9:30 1h30m Oferta" → North Star, 09:30, 90 min, "Oferta"
 */
export function parseInput(raw: string): ParsedInput {
  let rest = raw.trim()
  let northStar = false
  let time: string | null = null
  let duration: number | null = null

  if (rest.startsWith('*')) {
    northStar = true
    rest = rest.slice(1).trimStart()
  }

  const t = TIME.exec(rest)
  if (t) {
    const h = Number(t[1])
    const m = Number(t[2])
    if (h <= 23 && m <= 59) {
      time = `${String(h).padStart(2, '0')}:${t[2]}`
      rest = rest.slice(t[0].length).trimStart()
    }
  }

  const d = DUR.exec(rest)
  if (d && d[0].trim()) {
    const hours = d[1] ? Number(d[1].replace(',', '.')) : 0
    const mins = d[2] ? Number(d[2]) : 0
    const total = Math.round(hours * 60 + mins)
    if (total > 0 && total <= 24 * 60) {
      duration = total
      rest = rest.slice(d[0].length).trimStart()
    }
  }

  // Sama godzina/czas bez nazwy — traktujemy wpis dosłownie jako tytuł.
  if (!rest) {
    const literal = raw.trim().replace(/^\*\s*/, '')
    return { title: literal, time: null, duration: null, northStar }
  }
  return { title: rest, time, duration, northStar }
}
