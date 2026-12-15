import { t } from './i18n'
import { useEffect, useRef, useState } from 'react'
import { cleanHtml, isRich, notesToHtml } from './rich'

const TOOLS = [
  { cmd: 'bold', label: t('Pogrubienie'), mark: <b>B</b> },
  { cmd: 'italic', label: t('Kursywa'), mark: <i>I</i> },
  { cmd: 'strikeThrough', label: t('Przekreślenie'), mark: <s>S</s> },
  { cmd: 'insertUnorderedList', label: t('Lista punktowana'), mark: '•' },
  { cmd: 'insertOrderedList', label: t('Lista numerowana'), mark: '1.' },
] as const

/** Co zapisać: bez formatowania zwykły tekst (jak dotąd), z formatowaniem - oczyszczony HTML. */
function serialize(el: HTMLElement): string {
  const html = cleanHtml(el.innerHTML)
  if (isRich(html)) return html
  return el.innerText.replace(/ /g, ' ').replace(/\n+$/, '')
}

/** Przewija panel tak, żeby kursor był widoczny nad klawiaturą. */
function showCaret(el: HTMLElement) {
  if (document.activeElement !== el) return
  const scroller = el.closest<HTMLElement>('.panel-body, .sheet')
  if (!scroller) return
  const sel = document.getSelection()
  let rect: DOMRect | undefined
  if (sel?.rangeCount && el.contains(sel.anchorNode)) {
    const range = sel.getRangeAt(0)
    rect = range.getClientRects()[0]
    // pusty wiersz nie ma prostokąta zaznaczenia - bierzemy wiersz, w którym stoi kursor
    if (!rect) {
      const node = sel.anchorNode
      const line = node instanceof HTMLElement ? node : node?.parentElement
      if (line && line !== el) rect = line.getBoundingClientRect()
    }
  }
  const box = el.getBoundingClientRect()
  const top = rect ? rect.top : box.bottom - 24
  const bottom = rect ? rect.bottom : box.bottom
  const view = scroller.getBoundingClientRect()
  const vv = window.visualViewport
  const limit = Math.min(view.bottom, vv ? vv.offsetTop + vv.height : window.innerHeight) - 16
  if (bottom > limit) scroller.scrollTop += bottom - limit
  else if (top < view.top + 8) scroller.scrollTop -= view.top + 8 - top
}

/** Minimalny edytor notatek: pisze się jak w zwykłym polu, a pasek nad nim dodaje formatowanie. */
export function RichNotes({ id, value, onChange, placeholder }: { id: string; value: string; onChange: (notes: string) => void; placeholder: string }) {
  const box = useRef<HTMLDivElement>(null)
  // ostatnia wartość, którą sami wysłaliśmy - po niej poznajemy zmianę z zewnątrz (inne urządzenie)
  const sent = useRef(value)
  const [on, setOn] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const el = box.current
    if (!el) return
    if (value === sent.current && el.dataset.for === id) return
    el.innerHTML = notesToHtml(value)
    el.dataset.for = id
    sent.current = value
  }, [id, value])

  const marks = () => {
    if (document.activeElement !== box.current) return setOn({})
    const next: Record<string, boolean> = {}
    for (const t of TOOLS) {
      try {
        next[t.cmd] = document.queryCommandState(t.cmd)
      } catch {
        /* przeglądarka bez tej komendy */
      }
    }
    setOn(next)
  }
  useEffect(() => {
    document.addEventListener('selectionchange', marks)
    return () => document.removeEventListener('selectionchange', marks)
  }, [])

  const push = () => {
    const el = box.current
    if (!el) return
    const next = serialize(el)
    sent.current = next
    onChange(next)
  }

  return (
    <div className="rich">
      <div className="rich-tools" role="toolbar" aria-label={t('Formatowanie notatki')}>
        {TOOLS.map((t) => (
          <button
            key={t.cmd}
            type="button"
            aria-label={t.label}
            title={t.label}
            aria-pressed={!!on[t.cmd]}
            // zaznaczenie w edytorze nie może zniknąć po dotknięciu przycisku
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              box.current?.focus()
              document.execCommand(t.cmd)
              push()
              marks()
            }}
          >
            {t.mark}
          </button>
        ))}
      </div>
      <div
        ref={box}
        className="rich-box"
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label={t('Notatki')}
        data-placeholder={placeholder}
        data-noswipe
        onInput={() => {
          push()
          if (box.current) showCaret(box.current)
        }}
        onFocus={(e) => {
          // klawiatura wysuwa się chwilę po dotknięciu - gdy już stoi, dosuwamy notatkę nad nią
          const el = e.currentTarget
          const show = () => showCaret(el)
          const vv = window.visualViewport
          vv?.addEventListener('resize', show)
          el.addEventListener('blur', () => vv?.removeEventListener('resize', show), { once: true })
          setTimeout(show, 350)
        }}
        onBlur={push}
        onPaste={(e) => {
          // wklejamy sam tekst - bez stylów z innych stron
          e.preventDefault()
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
        }}
      />
    </div>
  )
}
