/**
 * iOS: „Wyzeruj” w selektorze daty/godziny przywraca wartość z atrybutu `value`, a React trzyma w nim
 * bieżącą wartość — więc nic się nie zmieniało. Pusty atrybut sprawia, że zerowanie naprawdę czyści pole.
 * Użycie: <input type="time" ref={clearable} … />
 */
export function clearable(el: HTMLInputElement | null) {
  if (!el) return
  const strip = () => {
    if (el.defaultValue) el.defaultValue = ''
  }
  strip()
  // React ustawia atrybut ponownie przy każdej zmianie wartości
  const watch = new MutationObserver(strip)
  watch.observe(el, { attributes: true, attributeFilter: ['value'] })
  return () => watch.disconnect()
}
