/**
 * Wpisane „->”, „-->”, „<-”, „<--” zamieniają się w strzałki → i ← we wszystkich polach tekstowych aplikacji
 * (zadania, notatki, czat, przestrzenie). Pomijamy pola techniczne: hasła, adresy, liczby, panel administratora.
 */
const swap = (text: string) =>
  text
    .replace(/<-{1,2}(?!>)/g, '←')
    .replace(/←-/g, '←')
    .replace(/-{1,2}>/g, '→')
    .replace(/\u2014/g, '-')

const skip = (el: Element) => /^\/admin\/?$/i.test(location.pathname) || !!el.closest('[data-noarrows], .login-config')

function fixField(el: HTMLInputElement | HTMLTextAreaElement) {
  if (el instanceof HTMLInputElement && !['text', 'search', ''].includes(el.type)) return
  const caret = el.selectionStart ?? el.value.length
  const before = swap(el.value.slice(0, caret))
  const next = before + el.value.slice(caret)
  if (next === el.value) return
  // React pilnuje wartości pól - ustawiamy ją natywnie i zgłaszamy zmianę, żeby stan aplikacji poszedł za nią
  const proto = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, next)
  el.setSelectionRange(before.length, before.length)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function fixEditable() {
  const sel = getSelection()
  const node = sel?.anchorNode
  if (!sel || !sel.isCollapsed || !(node instanceof Text)) return
  const at = sel.anchorOffset
  const before = swap(node.data.slice(0, at))
  if (before === node.data.slice(0, at)) return
  node.data = before + node.data.slice(at)
  sel.collapse(node, before.length)
  node.parentElement?.closest('[contenteditable]')?.dispatchEvent(new Event('input', { bubbles: true }))
}

document.addEventListener('input', (e) => {
  if ((e as InputEvent).isComposing) return
  const el = e.target
  if (!(el instanceof Element) || skip(el)) return
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) fixField(el)
  else if ((el as HTMLElement).isContentEditable) fixEditable()
})

export {}
