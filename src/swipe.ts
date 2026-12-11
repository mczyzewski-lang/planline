import { useEffect, useRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'

/**
 * Przesuwanie palcem w poziomie (telefon): element jedzie za palcem, a po puszczeniu albo wraca,
 * albo wyjeżdża i z drugiej strony wjeżdża następna zawartość. `onStep(1)` = dalej (palec w lewo).
 * Zwrócenie `false` z `onStep` oznacza, że nie ma dokąd przejść — element tylko wraca na miejsce.
 * `movers` — selektor elementów wewnątrz, które mają jechać (reszta stoi w miejscu); domyślnie cały element.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, onStep: (delta: 1 | -1) => boolean | void, movers?: string) {
  const step = useRef(onStep)
  step.current = onStep
  const bound = useRef<{ el: HTMLElement; off: () => void } | null>(null)
  useEffect(() => () => bound.current?.off(), [])
  // bez listy zależności: element pojawia się dopiero po zalogowaniu, a ref ustawia się po renderze,
  // więc sprawdzamy po każdym renderze, czy podpięty element jest wciąż tym samym
  useEffect(() => {
    const el = ref.current
    if (bound.current?.el === el) return
    bound.current?.off()
    bound.current = null
    if (!el) return
    const phone = matchMedia('(max-width: 959px)')
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let start: { x: number; y: number; t: number } | null = null
    let axis: 'x' | 'y' | null = null
    let dx = 0
    let busy = false
    let moved: HTMLElement[] = []
    const place = (x: number, animate: number) => {
      const targets = movers ? Array.from(el.querySelectorAll<HTMLElement>(movers)) : [el]
      // po zmianie zawartości jadą już inne elementy — poprzednie wracają na miejsce
      for (const t of moved) if (!targets.includes(t)) t.style.transition = t.style.transform = t.style.opacity = ''
      moved = x ? targets : []
      for (const t of targets) {
        t.style.transition = animate ? `transform ${animate}ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity ${animate}ms` : 'none'
        t.style.transform = x ? `translateX(${x}px)` : ''
        t.style.opacity = x ? String(Math.max(0.35, 1 - Math.abs(x) / (el.offsetWidth * 1.4))) : ''
      }
    }
    const onStart = (e: TouchEvent) => {
      if (busy || !phone.matches || e.touches.length !== 1) return
      // pola tekstowe i suwaki mają własne przesuwanie
      if ((e.target as HTMLElement).closest('input, textarea, select, [data-noswipe]')) return
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp }
      axis = null
      dx = 0
    }
    const onMove = (e: TouchEvent) => {
      if (!start) return
      const mx = e.touches[0].clientX - start.x
      const my = e.touches[0].clientY - start.y
      if (!axis) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return
        axis = Math.abs(mx) > Math.abs(my) * 1.2 ? 'x' : 'y'
      }
      if (axis !== 'x') return
      dx = mx
      if (!calm.matches) place(dx, 0)
    }
    const onEnd = (e: TouchEvent) => {
      const s = start
      start = null
      if (!s || axis !== 'x') return
      const fast = Math.abs(dx) / Math.max(1, e.timeStamp - s.t) > 0.45
      const go = Math.abs(dx) > el.offsetWidth * 0.28 || (fast && Math.abs(dx) > 24)
      const dir = dx < 0 ? 1 : -1
      if (!go) return place(0, 180)
      if (calm.matches) return void step.current(dir)
      busy = true
      const w = el.offsetWidth
      place(-dir * w, 140)
      setTimeout(() => {
        // od razu w dokumencie, żeby nowe elementy dało się ustawić przed wjazdem
        let ok = true
        flushSync(() => void (ok = step.current(dir) !== false))
        // nowa zawartość wjeżdża z przeciwnej strony (albo stara wraca, gdy nie było dokąd przejść)
        place((ok ? dir : -dir) * w * 0.6, 0)
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            place(0, 200)
            setTimeout(() => (busy = false), 200)
          }),
        )
      }, 140)
    }
    const onCancel = () => {
      if (start && axis === 'x') place(0, 180)
      start = null
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: true })
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', onCancel)
    const off = () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onCancel)
    }
    bound.current = { el, off }
  })
}

/**
 * Zmiana zawartości z przesunięciem: stara odlatuje w stronę przeciwną do kierunku (dir 1 = dalej, w lewo),
 * nowa wjeżdża z drugiej strony. `apply` podmienia zawartość (stan Reacta).
 */
export function slideSwap(pick: () => (HTMLElement | null)[], dir: 1 | -1, apply: () => void) {
  const get = () => pick().filter((el): el is HTMLElement => !!el)
  const list = get()
  if (!list.length || matchMedia('(prefers-reduced-motion: reduce)').matches || !list[0].animate) return apply()
  const far = (_el?: HTMLElement) => Math.min(140, innerWidth * 0.3)
  const out = list.map((el) => el.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * far(el)}px)`, opacity: 0 }], { duration: 110, easing: 'ease-in', fill: 'forwards' }))
  out[0].finished
    .catch(() => {})
    .then(() => {
      flushSync(apply)
      out.forEach((a) => a.cancel())
      get().forEach((el) => el.animate([{ transform: `translateX(${dir * far(el)}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 190, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }))
    })
}

/** Sama nowa zawartość wjeżdża z boku (gdy starą wyprowadził już gest). */
export function slideIn(els: HTMLElement[], dir: 1 | -1) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const el of els) el.animate?.([{ transform: `translateX(${dir * Math.min(140, innerWidth * 0.3)}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' })
}
