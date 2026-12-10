import { useEffect, type ReactNode } from 'react'
import { PRIVACY } from './privacy'
import { TERMS } from './terms'
import './legal.css'

const DOCS = { privacy: PRIVACY, terms: TERMS }
const LABEL = /^([A-Z][A-Za-z -]{2,34}:)(\s.*)$/

/** Linki w treści: [tekst](adres) oraz gołe adresy https. */
function inline(text: string): ReactNode[] {
  return text.split(/(\[[^\]]+\]\([^)]+\)|https:\/\/[^\s,)]*[^\s,).])/g).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (m)
      return (
        <a key={i} href={m[2]}>
          {m[1]}
        </a>
      )
    if (part.startsWith('https://'))
      return (
        <a key={i} href={part}>
          {part}
        </a>
      )
    return part
  })
}

/** Publiczne strony /privacy i /terms — dostępne bez logowania. */
export default function Legal({ doc }: { doc: keyof typeof DOCS }) {
  const lines = DOCS[doc].trim().split('\n')
  const title = lines[0].slice(2)
  useEffect(() => {
    document.title = `${title} · Planline`
  }, [title])

  const out: ReactNode[] = []
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i]
    const list = l.startsWith('* ') ? 'ul' : /^\d+\. /.test(l) ? 'ol' : null
    if (list) {
      const items: string[] = []
      for (; i < lines.length && (list === 'ul' ? lines[i].startsWith('* ') : /^\d+\. /.test(lines[i])); i++) items.push(lines[i].replace(/^(\* |\d+\. )/, ''))
      i--
      const Tag = list
      out.push(
        <Tag key={i}>
          {items.map((x, j) => (
            <li key={j}>{inline(x)}</li>
          ))}
        </Tag>,
      )
    } else if (l.startsWith('### ')) out.push(<h3 key={i}>{l.slice(4)}</h3>)
    else if (l.startsWith('## ')) out.push(<h2 key={i}>{l.slice(3)}</h2>)
    else {
      const m = l.match(LABEL)
      out.push(<p key={i}>{m ? [<strong key="l">{m[1]}</strong>, ...inline(m[2])] : inline(l)}</p>)
    }
  }

  return (
    <div className="legal">
      <header className="legal-bar">
        <a href="/" aria-label="Planline">
          <img src="/logo-full.svg" alt="Planline" height={28} />
        </a>
        <nav>
          <a href="/privacy" aria-current={doc === 'privacy' ? 'page' : undefined}>
            Privacy Policy
          </a>
          <a href="/terms" aria-current={doc === 'terms' ? 'page' : undefined}>
            Terms of Service
          </a>
        </nav>
      </header>
      <main className="legal-body">
        <h1>{title}</h1>
        {out}
      </main>
      <footer className="legal-foot">© Galactic Sp. z o.o. · Planline</footer>
    </div>
  )
}
