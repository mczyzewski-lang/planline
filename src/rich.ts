/**
 * Notatki zadania z prostym formatowaniem (pogrubienie, kursywa, przekreślenie, listy).
 * Notatka bez formatowania zostaje zwykłym tekstem — tak jak dotąd; z formatowaniem zapisujemy
 * oczyszczony HTML. Notatki mogą przyjść z zewnątrz (propozycje z przestrzeni, opisy z Kalendarza Google),
 * więc przed pokazaniem zawsze przechodzą przez `cleanHtml`.
 */
const RICH = /<(b|strong|i|em|u|s|strike|ul|ol|li|a)\b[^>]*>/i
const KEEP = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'UL', 'OL', 'LI', 'BR', 'DIV', 'P', 'A'])
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH'])

export const isRich = (notes: string) => RICH.test(notes)

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Zostawia tylko dozwolone znaczniki, bez atrybutów (poza bezpiecznym adresem w linku). */
export function cleanHtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return escape(node.textContent ?? '')
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    const el = node as Element
    const tag = el.tagName.toUpperCase()
    if (DROP.has(tag)) return ''
    const inner = Array.from(el.childNodes).map(walk).join('')
    if (!KEEP.has(tag)) return inner
    if (tag === 'BR') return '<br>'
    const name = tag.toLowerCase()
    if (tag === 'A') {
      const href = el.getAttribute('href') ?? ''
      if (!/^(https?:|mailto:)/i.test(href)) return inner
      return `<a href="${escape(href).replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer">${inner}</a>`
    }
    return `<${name}>${inner}</${name}>`
  }
  return Array.from(doc.body.childNodes).map(walk).join('')
}

/** HTML do pokazania w edytorze — zwykły tekst dostaje znaki końca linii jako <br>. */
export const notesToHtml = (notes: string) => (isRich(notes) ? cleanHtml(notes) : escape(notes).replace(/\n/g, '<br>'))

/** Sam tekst notatki, bez znaczników (podglądy, wyszukiwanie). */
export function notesToText(notes: string): string {
  if (!isRich(notes)) return notes
  return notes
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(div|p|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
