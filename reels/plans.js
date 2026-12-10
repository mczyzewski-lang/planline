import { PLANS, sentences } from './plans-data.js'

const q = new URLSearchParams(location.search)
const id = q.get('r') || 'p1'
const plan = PLANS[id]
const at = plan.at
const world = document.getElementById('world')
const cap = document.getElementById('cap')
const cta = document.getElementById('cta')

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const k = (t, a, d) => clamp((t - a) / d)
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const back = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2)
const mix = (a, b, x) => a + (b - a) * x

// ---- build the diagram ----
const CW = 464, CH = 300, X = [60, 556], Y = [500, 832, 1164]
const pos = (i) => ({ x: X[i % 2], y: Y[Math.floor(i / 2)] })
const el = (cls, html, style = '') => {
  const d = document.createElement('div')
  d.className = cls; d.innerHTML = html; d.style.cssText = style
  world.appendChild(d); return d
}
el('brandrow', `<img src="/logo.svg" alt="">Planline<span class="legend"><span class="star">★</span> zadanie, które przesuwa cel</span>`)
el('kicker', plan.kicker)
el('title', plan.title.join('<br>'))
el('box start', `<span class="tag">START</span>${plan.start}`)

let wires = ''
const arrow = (d) => (wires += `<path d="${d}" fill="none" stroke="#b3b7d8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#ah)"/>`)
arrow(`M 292 468 L 292 492`)
for (let i = 0; i < 5; i++) {
  const a = pos(i), b = pos(i + 1)
  if (i % 2 === 0) arrow(`M ${a.x + CW + 4} ${a.y + 150} L ${b.x - 8} ${b.y + 150}`)
  else arrow(`M ${a.x + CW / 2} ${a.y + CH + 4} L ${a.x + CW / 2} ${a.y + CH + 16} L ${b.x + CW / 2} ${a.y + CH + 16} L ${b.x + CW / 2} ${b.y - 8}`)
}
arrow(`M 788 1468 L 788 1492`)
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
svg.setAttribute('class', 'wires')
svg.innerHTML = `<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0 0 L7 4 L0 8 z" fill="#b3b7d8"/></marker></defs>${wires}`
world.appendChild(svg)

const cards = plan.phases.map((ph, i) => {
  const p = pos(i)
  const card = el('card', `<div class="unit">${plan.unit(i + 1)}</div><div class="name">${ph.name}</div><div class="num">${i + 1}</div>` +
    ph.tasks.map((t, j) => `<div class="task${j === 0 ? ' key' : ''}"><span class="dot">${j === 0 ? '★' : '•'}</span><span>${t}</span></div>`).join(''),
    `left:${p.x}px;top:${p.y}px`)
  return { card, key: card.querySelector('.task.key'), rest: [...card.querySelectorAll('.task:not(.key)')], ...p }
})
const goal = el('box goal', `<span class="big">★</span><span class="tag">CEL</span>${plan.goal}`)
el('term', `<div>$ plan --podsumowanie</div><div><b>★</b> zadania kluczowe <span class="r">6</span></div><div>• zadania w tle <span class="r">12</span></div><div>jedno kluczowe na etap <span class="r">tak</span></div>`)

// ---- captions: split each sentence into phrases, spread time by length ----
const phrases = []
sentences(plan).forEach((s, i) => {
  const t0 = at[i], t1 = Math.min(at[i + 1], at[i + 1] - 0.15)
  // second outro sentence pair is one entry; split on sentence ends, colons and longer comma clauses
  const parts = s.split(/(?<=[.:])\s+|(?<=,)\s+(?=(?:\S+\s+){2,}\S)/).filter(Boolean)
  const merged = []
  for (const p of parts) {
    if (merged.length && merged[merged.length - 1].split(' ').length < 2) merged[merged.length - 1] += ' ' + p
    else merged.push(p)
  }
  const total = merged.reduce((n, p) => n + p.length + 4, 0)
  let t = t0
  for (const p of merged) {
    const d = ((p.length + 4) / total) * (t1 - t0)
    phrases.push({ words: p.split(' '), a: t, b: t + d }); t += d
  }
})
let shown = -1
const setCap = (t) => {
  const i = phrases.findIndex((p) => t >= p.a && t < p.b)
  if (i !== shown) {
    shown = i
    cap.innerHTML = i < 0 ? '' : phrases[i].words.map((w) => `<span>${w}</span>`).join('')
  }
  if (i < 0) return
  const p = phrases[i], lens = p.words.map((w) => w.length + 2), sum = lens.reduce((a, b) => a + b, 0)
  let acc = 0, x = ((t - p.a) / (p.b - p.a)) * sum, on = p.words.length - 1
  for (let j = 0; j < lens.length; j++) { acc += lens[j]; if (x < acc) { on = j; break } }
  ;[...cap.children].forEach((c, j) => c.classList.toggle('on', j === on))
}

// ---- camera ----
const OVER = { s: 0.5, x: 0, y: 0 }
const focus = (i) => { const c = cards[i]; return { s: 1, x: 270 - (c.x + CW / 2), y: 372 - (c.y + CH / 2) } }
const keys = [{ t: 0, c: OVER }]
for (let i = 0; i < 6; i++) keys.push({ t: at[i + 1] - 0.2, c: focus(i) })
keys.push({ t: at[7] - 0.25, c: OVER })
const cam = (t) => {
  let c = keys[0].c
  for (let i = 1; i < keys.length; i++) {
    const x = io(k(t, keys[i].t, 0.7))
    if (x <= 0) break
    const a = c, b = keys[i].c
    // interpolate the visible centre so the zoom feels straight
    const s = mix(a.s, b.s, x)
    const cxa = (270 - a.x) / a.s, cya = (480 - a.y) / a.s, cxb = (270 - b.x) / b.s, cyb = (480 - b.y) / b.s
    c = { s, x: 270 - mix(cxa, cxb, x) * s, y: 480 - mix(cya, cyb, x) * s }
  }
  return c
}

const DUR = at[9] + 1.6
window.DUR = DUR
window.setT = (t) => {
  const c = cam(t)
  world.style.transform = `translate(${c.x}px, ${c.y}px) scale(${c.s})`
  const starsT = at[7], ctaT = at[8]
  cards.forEach((cd, i) => {
    const inn = back(k(t, 0.25 + i * 0.16, 0.45))
    const a = at[i + 1], b = at[i + 2]
    const active = t >= a - 0.2 && t < b - 0.2 && t < starsT - 0.25
    const zoomed = t >= at[1] - 0.2 && t < starsT - 0.25
    cd.card.style.opacity = clamp(inn * 1.4) * (zoomed && !active ? 0.45 : 1)
    cd.card.style.transform = `scale(${0.8 + 0.2 * inn})`
    cd.card.style.borderColor = active ? '#5b5bf0' : '#d9dcf3'
    cd.card.style.boxShadow = active ? '0 18px 44px rgba(91, 91, 240, 0.28)' : '0 10px 24px rgba(27, 29, 77, 0.08)'
    // the key task pops while its sentence is spoken, and again in the "stars" beat
    const pop = Math.sin(Math.PI * k(t, a + 0.9, 0.6)) * 0.07 + Math.sin(Math.PI * k(t, starsT + 0.15 + i * 0.22, 0.5)) * 0.12
    cd.key.style.transform = `scale(${1 + pop})`
    const dim = k(t, starsT + 2.0, 0.5)
    cd.rest.forEach((r) => (r.style.opacity = 1 - 0.6 * dim))
  })
  goal.style.transform = `scale(${1 + Math.sin(Math.PI * k(t, starsT + 1.5, 0.6)) * 0.05})`
  const up = io(k(t, ctaT - 0.1, 0.6))
  cta.style.transform = `translateY(${(1 - up) * 260}px)`
  cap.style.top = `${mix(716, 612, up)}px`
  setCap(t)
}
window.setT(Number(q.get('t') || 0))
document.fonts.ready.then(() => (window.READY = true))
