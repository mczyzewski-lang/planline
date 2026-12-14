import type { ReactNode } from 'react'

/**
 * Proste formatowanie wiadomości: **pogrubienie**, _kursywa_, ~~przekreślenie~~.
 * Tekst zostaje zwykłym tekstem (znaczniki w treści), a formatujemy go dopiero przy wyświetlaniu.
 */
const MARK = /\*\*([^*\n]+)\*\*|~~([^~\n]+)~~|(^|[^\p{L}\p{N}_])_([^_\n]+)_(?=$|[^\p{L}\p{N}_])/gu

export function richText(text: string, key = 'f'): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let n = 0
  for (const m of text.matchAll(MARK)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    if (m[1] !== undefined) out.push(<strong key={`${key}${n++}`}>{m[1]}</strong>)
    else if (m[2] !== undefined) out.push(<s key={`${key}${n++}`}>{m[2]}</s>)
    else {
      if (m[3]) out.push(m[3])
      out.push(<em key={`${key}${n++}`}>{m[4]}</em>)
    }
    last = at + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Ten sam tekst bez znaczników - do powiadomień i podglądów. */
export const plainText = (text: string) => text.replace(MARK, (_all, b, s, pre, i) => b ?? s ?? `${pre ?? ''}${i}`)

/** Otacza zaznaczenie znacznikiem albo zdejmuje go, gdy już jest. Zwraca nowy tekst i zaznaczenie. */
export function toggleMark(text: string, start: number, end: number, mark: string): [string, number, number] {
  const sel = text.slice(start, end)
  const before = text.slice(0, start)
  const after = text.slice(end)
  if (before.endsWith(mark) && after.startsWith(mark)) return [before.slice(0, -mark.length) + sel + after.slice(mark.length), start - mark.length, end - mark.length]
  return [before + mark + sel + mark + after, start + mark.length, end + mark.length]
}

/** Zamienia wiersze z zaznaczenia w listę (punktowaną albo numerowaną) albo zdejmuje ją. */
export function toggleList(text: string, start: number, end: number, ordered: boolean): [string, number, number] {
  const from = text.lastIndexOf('\n', start - 1) + 1
  const stop = text.indexOf('\n', end)
  const to = stop < 0 ? text.length : stop
  const lines = text.slice(from, to).split('\n')
  const has = (l: string) => (ordered ? /^\d+\. /.test(l) : l.startsWith('• '))
  const strip = (l: string) => l.replace(/^(\d+\. |• )/, '')
  const all = lines.every(has)
  const next = lines.map((l, i) => (all ? strip(l) : `${ordered ? `${i + 1}. ` : '• '}${strip(l)}`)).join('\n')
  const out = text.slice(0, from) + next + text.slice(to)
  return [out, from + next.length, from + next.length]
}
