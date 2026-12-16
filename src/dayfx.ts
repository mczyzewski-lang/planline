/** Mini-świętowanie zamkniętego dnia: numer dnia podskakuje, a z nagłówka rozsypują się kolorowe kropki. */
const COLORS = ['#5b5bf0', '#7fd6f2', '#ffd23f', '#2fb673', '#5b7fe0']

export function dayFx(origin: Element | null) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const col = origin?.closest('.col')
  const num = col?.querySelector<HTMLElement>('.col-num') ?? (origin as HTMLElement | null)
  if (!num?.isConnected) return
  const r = num.getBoundingClientRect()
  if (!r.width) return
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2

  num.animate(
    [
      { transform: 'scale(1)', color: '#2fb673' },
      { transform: 'scale(1.35) rotate(-6deg)', color: '#2fb673', offset: 0.3 },
      { transform: 'scale(0.95)', color: '#2fb673', offset: 0.6 },
      { transform: 'scale(1)' },
    ],
    { duration: 900, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' },
  )

  // pierścień rozchodzący się spod numeru
  const ring = document.createElement('i')
  ring.className = 'dayfx-ring'
  ring.style.left = `${cx}px`
  ring.style.top = `${cy}px`
  document.body.append(ring)
  ring.animate([{ transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0.9 }, { transform: 'translate(-50%, -50%) scale(2.6)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => ring.remove()

  const N = 18
  for (let i = 0; i < N; i++) {
    const dot = document.createElement('i')
    dot.className = `dayfx-dot ${i % 3 === 0 ? 'dayfx-dot--bar' : ''}`
    const size = 5 + Math.random() * 5
    dot.style.cssText = `left:${cx}px;top:${cy}px;width:${size}px;height:${i % 3 === 0 ? size * 2.2 : size}px;background:${COLORS[i % COLORS.length]}`
    document.body.append(dot)
    const a = (i / N) * Math.PI * 2 + Math.random() * 0.4
    const d = 46 + Math.random() * 54
    const x = Math.cos(a) * d
    const y = Math.sin(a) * d - 18
    const spin = (Math.random() - 0.5) * 540
    dot.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 1 },
        { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${spin * 0.6}deg) scale(1)`, opacity: 1, offset: 0.55, easing: 'ease-in' },
        { transform: `translate(calc(-50% + ${x * 1.15}px), calc(-50% + ${y + 46}px)) rotate(${spin}deg) scale(0.6)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(0.15, 0.8, 0.3, 1)' },
    ).onfinish = () => dot.remove()
  }
}

/** Lekkie confetti wokół kółka odhaczenia - przy każdym ukończonym zadaniu, na liście i w panelu. */
export function checkFx(origin: Element | null) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const dot = (origin?.querySelector('span') ?? origin) as HTMLElement | null
  if (!dot?.isConnected) return
  const r = dot.getBoundingClientRect()
  if (!r.width) return
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const N = 10
  for (let i = 0; i < N; i++) {
    const p = document.createElement('i')
    p.className = `dayfx-dot ${i % 3 === 0 ? 'dayfx-dot--bar' : ''}`
    const size = 4 + Math.random() * 3
    p.style.cssText = `left:${cx}px;top:${cy}px;width:${size}px;height:${i % 3 === 0 ? size * 2 : size}px;background:${COLORS[i % COLORS.length]}`
    document.body.append(p)
    const a = (i / N) * Math.PI * 2 + Math.random() * 0.5
    const d = 22 + Math.random() * 20
    const x = Math.cos(a) * d
    const y = Math.sin(a) * d - 6
    const spin = (Math.random() - 0.5) * 480
    p.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${spin * 0.6}deg) scale(1)`, opacity: 1, offset: 0.6, easing: 'ease-in' },
        { transform: `translate(calc(-50% + ${x * 1.1}px), calc(-50% + ${y + 16}px)) rotate(${spin}deg) scale(0.5)`, opacity: 0 },
      ],
      { duration: 620 + Math.random() * 180, easing: 'cubic-bezier(0.15, 0.8, 0.3, 1)' },
    ).onfinish = () => p.remove()
  }
}
