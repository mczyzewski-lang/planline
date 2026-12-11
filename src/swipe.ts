import { useEffect, useRef, type RefObject } from 'react'

/**
 * Przesuwanie palcem w poziomie (telefon): element jedzie za palcem, a po puszczeniu albo wraca,
 * albo wyjeżdża i z drugiej strony wjeżdża następna zawartość. `onStep(1)` = dalej (palec w lewo).
 * Zwrócenie `false` z `onStep` oznacza, że nie ma dokąd przejść — element tylko wraca na miejsce.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, onStep: (delta: 1 | -1) => boolean | void) {
  const step = useRef(onStep)
  step.current = onStep
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const phone = matchMedia('(max-width: 959px)')
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let start: { x: number; y: number; t: number } | null = null
    let axis: 'x' | 'y' | null = null
    let dx = 0
    let busy = false
    const place = (x: number, animate: number) => {
      el.style.transition = animate ? `transform ${animate}ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity ${animate}ms` : 'none'
      el.style.transform = x ? `translateX(${x}px)` : ''
      el.style.opacity = x ? String(Math.max(0.35, 1 - Math.abs(x) / (el.offsetWidth * 1.4))) : ''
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
        const moved = step.current(dir) !== false
        // nowa zawartość wjeżdża z przeciwnej strony (albo stara wraca, gdy nie było dokąd przejść)
        place((moved ? dir : -dir) * w * 0.6, 0)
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
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onCancel)
    }
    // element pojawia się dopiero po zalogowaniu, więc podpinamy się, gdy faktycznie jest w dokumencie
  }, [ref, ref.current])
}
