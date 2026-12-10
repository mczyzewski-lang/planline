import { WEEKS, sentences } from './weeks-data.js'

const q = new URLSearchParams(location.search)
const plan = WEEKS[q.get('r') || 'w1']
const world = document.getElementById('world')
const cap = document.getElementById('cap')
const cta = document.getElementById('cta')
const P = plan.phases.length

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const k = (t, a, d) => clamp((t - a) / d)
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const mix = (a, b, x) => a + (b - a) * x

// ---- build ----
const all = plan.phases.flatMap((p) => p.weeks)
const tasks = all.flat()
const nWeeks = all.length, nKey = tasks.filter((t) => t[0] === '*').length
const maxLen = Math.max(...plan.title.map((l) => l.length))
const fs = Math.min(150, Math.floor(960 / (maxLen * 0.66)))
let w = 0
world.innerHTML = `<div class="cover">
  <div class="kicker">GOTOWY PLAN</div>
  <div class="title" style="font-size:${fs}px">${plan.title.join('<br>')}</div>
  <div class="len">${nWeeks} TYGODNI${nWeeks % 10 >= 2 && nWeeks % 10 <= 4 && (nWeeks < 10 || nWeeks > 20) ? 'E' : ''}</div>
  <div class="meta"><b>${tasks.length}</b> zadań · <span class="star">★</span> <b>${nKey}</b> kluczowych</div>
</div>
<div class="box start"><span class="tag">START</span>${plan.start}</div>` +
  plan.phases.map((ph, i) => {
    const from = w + 1
    const rows = ph.weeks.map((ts) => `<div class="week"><div class="wn"><small>TYDZIEŃ</small><b>${++w}</b></div><div class="tasks">${ts.map((t) =>
      t[0] === '*' ? `<div class="task key"><span class="star">★</span>${t.slice(1)}</div>` : `<div class="task">${t}</div>`).join('')}</div></div>`).join('')
    return `<div class="phase"><div class="ph"><span class="n">${i + 1}</span><span class="name">${ph.name}</span><span class="rng">TYDZIEŃ ${from}–${w}</span></div>${rows}</div>`
  }).join('') +
  `<div class="box goal"><span class="tag">CEL</span>${plan.goal}</div>`
const phases = [...world.querySelectorAll('.phase')]

// whole plan at a glance: one cell per week, one bar per task
const poster = document.getElementById('poster')
const cols = nWeeks <= 12 ? 3 : 4
poster.innerHTML = `<div class="pt">${plan.title.join('<br>')}</div><div class="pl">${nWeeks} TYG. · ${tasks.length} ZADAŃ · ★ ${nKey}</div>
<div class="grid" style="grid-template-columns:repeat(${cols},1fr)">${all.map((ts, i) => `<div class="cell"><small>TYDZIEŃ ${i + 1}</small>${ts.map((t) =>
  `<div class="bar${t[0] === '*' ? ' key' : ''}" style="width:${Math.min(100, 30 + t.length * 2)}%"></div>`).join('')}</div>`).join('')}</div>`
const pKeys = [...poster.querySelectorAll('.bar.key')], pPlain = [...poster.querySelectorAll('.bar:not(.key)')]

// ---- captions ----
const at = plan.at || (() => { // fallback before timings exist: spread by length
  const s = sentences(plan), tot = s.join(' ').length; let t = 0
  return [...s.map((x) => { const r = t; t += (x.length / tot) * 30; return r }), 30]
})()
const phrases = []
sentences(plan).forEach((s, i) => {
  const t0 = at[i], t1 = at[i + 1] - 0.15
  const parts = s.split(/(?<=[.:])\s+|(?<=,)\s+(?=(?:\S+\s+){2,}\S)/).filter(Boolean)
  const merged = []
  for (const p of parts) {
    if (merged.length && merged[merged.length - 1].split(' ').length < 2) merged[merged.length - 1] += ' ' + p
    else merged.push(p)
  }
  // keep captions to at most ~5 words per card
  const cards = merged.flatMap((p) => { const ws = p.split(' '); if (ws.length <= 6) return [p]; const h = Math.ceil(ws.length / 2); return [ws.slice(0, h).join(' '), ws.slice(h).join(' ')] })
  const total = cards.reduce((n, p) => n + p.length + 4, 0)
  let t = t0
  for (const p of cards) { const d = ((p.length + 4) / total) * (t1 - t0); phrases.push({ words: p.split(' '), a: t, b: t + d }); t += d }
})
let shown = -1
const setCap = (t) => {
  const i = phrases.findIndex((p) => t >= p.a && t < p.b)
  if (i !== shown) { shown = i; cap.innerHTML = i < 0 ? '' : phrases[i].words.map((x) => `<span>${x}</span>`).join('') }
  if (i < 0) return
  const p = phrases[i], lens = p.words.map((x) => x.length + 2), sum = lens.reduce((a, b) => a + b, 0)
  let acc = 0, x = ((t - p.a) / (p.b - p.a)) * sum, on = p.words.length - 1
  for (let j = 0; j < lens.length; j++) { acc += lens[j]; if (x < acc) { on = j; break } }
  ;[...cap.children].forEach((c, j) => c.classList.toggle('on', j === on))
}

// ---- camera: cover → one stop per phase → whole plan ----
let keys = []
const layout = () => {
  const H = world.offsetHeight, Z = 0.5625
  keys = [{ t: 0, s: 0.5, x: 0, y: 0, y1: -70, t1: at[1] }]
  phases.forEach((el, i) => {
    const top = el.offsetTop, h = el.offsetHeight
    const y0 = 70 - top * Z, y1 = Math.min(y0, 690 - (top + h) * Z) // drift only if the phase is taller than the free area
    keys.push({ t: at[i + 1] - 0.25, s: Z, x: -60 * Z, y: y0, y1, t1: at[i + 2] - 0.4 })
  })
}
const cam = (t) => {
  let c = { ...keys[0], y: mix(0, keys[0].y1, k(t, 0, keys[0].t1)) }
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i], x = io(k(t, b.t, 0.8))
    if (x <= 0) break
    const by = b.y1 !== undefined ? mix(b.y, b.y1, k(t, b.t + 0.8, Math.max(0.1, b.t1 - b.t - 0.8))) : b.y
    // interpolate the world point under the frame centre, so zooms travel straight
    const s = Math.exp(mix(Math.log(c.s), Math.log(b.s), x))
    const cxa = (270 - c.x) / c.s, cya = (480 - c.y) / c.s, cxb = (270 - b.x) / b.s, cyb = (480 - by) / b.s
    c = { s, x: 270 - mix(cxa, cxb, x) * s, y: 480 - mix(cya, cyb, x) * s }
  }
  return c
}

window.DUR = at[P + 3] + 1.6
window.setT = (t) => {
  const c = cam(t)
  world.style.transform = `translate(${c.x}px, ${c.y}px) scale(${c.s})`
  const starsT = at[P + 1], ctaT = at[P + 2]
  phases.forEach((el, i) => {
    const on = t < at[1] - 0.25 || (t >= at[i + 1] - 0.25 && t < at[i + 2] - 0.25)
    el.style.opacity = on ? 1 : 0.35
  })
  poster.style.opacity = io(k(t, starsT - 0.35, 0.5))
  const pulse = 1 + 0.25 * Math.sin(Math.PI * k(t, starsT + 0.3, 0.7))
  pKeys.forEach((el) => (el.style.transform = `scaleY(${pulse})`))
  const dim = io(k(t, starsT + (ctaT - starsT) * 0.6, 0.5))
  pPlain.forEach((el) => (el.style.opacity = 1 - 0.6 * dim))
  const up = io(k(t, ctaT - 0.1, 0.6))
  cta.style.transform = `translateY(${(1 - up) * 220}px)`
  cap.style.top = `${mix(716, 660, up)}px`
  setCap(t)
}
document.fonts.ready.then(() => { layout(); window.setT(Number(q.get('t') || 0)); window.READY = true })
