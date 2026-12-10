import { WEEKS, sentences } from './weeks-data.js'

const q = new URLSearchParams(location.search)
const plan = WEEKS[q.get('r') || 'w1']
const world = document.getElementById('world')
const cap = document.getElementById('cap')
const cta = document.getElementById('cta')
const talk = document.getElementById('talk')
const rid = q.get('r') || 'w1'
let counts = {}
const P = plan.phases.length
const at = plan.at

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const k = (t, a, d) => clamp((t - a) / d)
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const mix = (a, b, x) => a + (b - a) * x

// ---- the board: title, then every week of the plan as one connected map ----
const all = plan.phases.flatMap((p) => p.weeks)
const tasks = all.flat()
const nWeeks = all.length, nKey = tasks.filter((t) => t[0] === '*').length
const maxLen = Math.max(...plan.title.map((l) => l.length))
const fs = Math.min(132, Math.floor(1000 / (maxLen * 0.64)))
const few = nWeeks % 10 >= 2 && nWeeks % 10 <= 4 && (nWeeks < 10 || nWeeks > 20)
let w = 0
world.innerHTML = `<div class="title" style="font-size:${fs}px">${plan.title.join('<br>')}</div>
<div class="sub"><span class="len">${nWeeks} ${few ? 'TYGODNIE' : 'TYGODNI'}</span><span>${tasks.length} zadań</span><span><b class="star">★</b> ${nKey} kluczowych</span></div>
<div class="board"><div class="startbox"><span class="tag">START</span>${plan.start}</div>` +
  plan.phases.map((ph, i) => {
    const from = w + 1
    const cards = ph.weeks.map((ts) => `<div class="wk"><small>TYDZIEŃ ${++w}</small>${ts.map((t) =>
      t[0] === '*' ? `<div class="t key"><span class="star">★</span> ${t.slice(1)}</div>` : `<div class="t">${t}</div>`).join('')}</div>`).join('')
    return `<div class="phase"><div class="ph"><span class="n">${i + 1}</span><span class="name">${ph.name}</span><span class="rng">TYDZIEŃ ${from}–${w}</span></div><div class="wgrid">${cards}</div></div>`
  }).join('') +
  `<div class="end${P % 2 ? '' : ' wide'}"><div class="term"><div>$ plan --status</div><div>tygodnie <i>${nWeeks}</i></div><div>zadania <i>${tasks.length}</i></div><div><b>★</b> kluczowe <i>${nKey}</i></div></div>
  <div class="goal"><span class="tag">CEL</span>${plan.goal}</div></div></div>`
const board = world.querySelector('.board')
const phases = [...world.querySelectorAll('.phase')]
const plain = [...world.querySelectorAll('.t:not(.key)')]

// connectors, measured in board coordinates once fonts have settled
const wire = () => {
  const b0 = board.getBoundingClientRect()
  const sc = b0.width / board.offsetWidth
  const R = (el) => { const r = el.getBoundingClientRect(); return { l: (r.left - b0.left) / sc, t: (r.top - b0.top) / sc, r: (r.right - b0.left) / sc, b: (r.bottom - b0.top) / sc, cx: (r.left + r.width / 2 - b0.left) / sc, cy: (r.top + r.height / 2 - b0.top) / sc } }
  let out = ''
  const path = (d, cls) => (out += `<path d="${d}" class="${cls}"/>`)
  const dot = (x, y, cls) => (out += `<circle cx="${x}" cy="${y}" r="${cls === 'pw' ? 5 : 3}" class="${cls}d"/>`)
  // a → b: straight across when side by side, otherwise down, across the gap, and down again
  const link = (a, b, cls, gap) => {
    if (Math.abs(a.cy - b.cy) < (a.b - a.t) / 2 && b.l > a.r) { path(`M ${a.r} ${a.cy} L ${b.l - 3} ${a.cy}`, cls); dot(a.r, a.cy, cls) }
    else { const y = a.b + gap; path(`M ${a.cx} ${a.b} L ${a.cx} ${y} L ${b.cx} ${y} L ${b.cx} ${b.t - 3}`, cls); dot(a.cx, a.b, cls) }
  }
  const boxes = phases.map(R), start = R(board.querySelector('.startbox')), end = R(board.querySelector('.end'))
  link({ ...start, cx: boxes[0].cx }, boxes[0], 'pw', 0)
  boxes.forEach((b, i) => link(b, i + 1 < boxes.length ? boxes[i + 1] : end, 'pw', 23))
  phases.forEach((ph) => { const ws = [...ph.querySelectorAll('.wk')].map(R); ws.forEach((a, j) => j + 1 < ws.length && link(a, ws[j + 1], 'ww', 7)) })
  // weekly review loop: from the goal back up to the start
  const x = board.offsetWidth + 18
  path(`M ${end.r} ${end.cy} L ${x} ${end.cy} L ${x} ${start.cy} L ${start.r + 3} ${start.cy}`, 'loop')
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'wires'); svg.setAttribute('width', board.offsetWidth); svg.setAttribute('height', board.offsetHeight)
  svg.innerHTML = `<defs><marker id="a1" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 z" fill="#5b5bf0"/></marker>
  <marker id="a2" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="#aab0dc"/></marker></defs>
  <style>.pw{fill:none;stroke:#5b5bf0;stroke-width:3;stroke-linejoin:round;marker-end:url(#a1)}.pwd{fill:#fff;stroke:#5b5bf0;stroke-width:2.5}
  .ww{fill:none;stroke:#aab0dc;stroke-width:1.6;stroke-linejoin:round;marker-end:url(#a2)}.wwd{fill:#aab0dc}
  .loop{fill:none;stroke:#f5a800;stroke-width:2.5;stroke-dasharray:7 7;stroke-linejoin:round;marker-end:url(#a2)}</style>${out}`
  board.appendChild(svg)
}

// ---- captions ----
const phrases = []
sentences(plan).forEach((s, i) => {
  const t0 = at[i], t1 = at[i + 1] - 0.15
  const parts = s.split(/(?<=[.:])\s+|(?<=,)\s+(?=(?:\S+\s+){2,}\S)/).filter(Boolean)
  const merged = []
  for (const p of parts) {
    if (merged.length && merged[merged.length - 1].split(' ').length < 2) merged[merged.length - 1] += ' ' + p
    else merged.push(p)
  }
  // at most ~4 words on screen at once
  const cards = merged.flatMap((p) => { const ws = p.split(' '); if (ws.length <= 4) return [p]; const h = Math.ceil(ws.length / 2); return [ws.slice(0, h).join(' '), ws.slice(h).join(' ')] })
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

// ---- camera: whole board → one stop per phase → whole board ----
let keys = []
const layout = () => {
  world.style.transform = 'none'
  // shorter plans get larger week cards, so the board always fills the cover
  for (let f = 1; f <= 1.6; f += 0.04) { world.style.setProperty('--f', f); if (world.offsetHeight > 1860) break }
  wire()
  const H = world.offsetHeight
  const s0 = Math.min(0.5, 960 / H)
  const over = { s: s0, x: (540 - 1080 * s0) / 2, y: 0 }
  keys = [{ t: 0, ...over }]
  phases.forEach((el, i) => {
    const bx = board.offsetLeft + el.offsetLeft, by = board.offsetTop + el.offsetTop
    const s = Math.min(540 / (el.offsetWidth + 36), 560 / (el.offsetHeight + 30))
    keys.push({ t: at[i + 1] - 0.25, s, x: 270 - (bx + el.offsetWidth / 2) * s, y: 340 - (by + el.offsetHeight / 2) * s })
  })
  keys.push({ t: at[P + 1] - 0.3, ...over })
}
const cam = (t) => {
  let c = keys[0]
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i], x = io(k(t, b.t, 0.8))
    if (x <= 0) break
    const s = Math.exp(mix(Math.log(c.s), Math.log(b.s), x))
    const cxa = (270 - c.x) / c.s, cya = (480 - c.y) / c.s, cxb = (270 - b.x) / b.s, cyb = (480 - b.y) / b.s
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
    const on = t < at[1] - 0.25 || t >= starsT - 0.3 || (t >= at[i + 1] - 0.25 && t < at[i + 2] - 0.25)
    el.style.opacity = on ? 1 : 0.4
  })
  const dim = io(k(t, starsT + (ctaT - starsT) * 0.45, 0.5))
  plain.forEach((el) => (el.style.opacity = 1 - 0.7 * dim))
  cta.style.transform = `translateY(${(1 - io(k(t, ctaT - 0.1, 0.6))) * 220}px)`
  setCap(t)
  // full-screen on-camera segment: one extracted frame per rendered frame
  const seg = plan.talk.find((s) => t >= s.a && t < s.b && counts[s.clip])
  talk.style.display = seg ? 'block' : 'none'
  if (!seg) return
  const f = Math.min(counts[seg.clip], Math.max(1, Math.floor((t - seg.t0) * 30) + 1))
  const src = `talk/${rid}-${seg.clip}/${String(f).padStart(4, '0')}.jpg`
  if (talk.dataset.src === src) return
  talk.dataset.src = src; talk.src = src
  return talk.decode().catch(() => {})
}
const ready = plan.talk.length ? fetch(`talk/${rid}.json`).then((r) => r.json()).then((c) => (counts = c)).catch(() => {}) : Promise.resolve()
Promise.all([document.fonts.ready, ready]).then(async () => { layout(); await window.setT(Number(q.get('t') || 0)); window.READY = true })
