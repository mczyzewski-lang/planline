import { WEEKS, sentences } from './weeks-data.js'
import { LISTS } from './weeks-lists.js'

// Board reel: every week of the plan is a checklist card on one big board; the camera flies over it phase by phase.
const q = new URLSearchParams(location.search)
const rid = q.get('r') || 'w1'
const plan = WEEKS[rid]
const weeks = LISTS[rid]
const world = document.getElementById('world')
const cap = document.getElementById('cap')
const cta = document.getElementById('cta')
const talk = document.getElementById('talk')
const P = plan.phases.length
const at = plan.at
let counts = {}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const k = (t, a, d) => clamp((t - a) / d)
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const mix = (a, b, e) => a + (b - a) * e

const N = weeks.length
const nTasks = weeks.reduce((n, w) => n + w.length - 1, 0)
const few = N % 10 >= 2 && N % 10 <= 4 && (N < 10 || N > 20)
const CHECK = '<svg viewBox="0 0 14 14"><path d="M2.5 7.4 5.8 10.5 11.5 3.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const per = Math.max(...plan.phases.map((p) => p.weeks.length))
const W = per * 300 + (per - 1) * 26 + 48 + 120
world.style.width = `${W}px`
const maxLen = Math.max(...plan.title.map((l) => l.length))
const fs = Math.min(96, Math.floor((W - 120) / (maxLen * 0.62)))
let w0 = 0
const cardHtml = (w) => {
  const [name, ...ts] = weeks[w]
  return `<div class="card"><div class="chead"><span class="wk">Tydzień ${w + 1}</span><span class="nm">${name.slice(1)}</span><span class="cnt">0/${ts.length}</span></div>` +
    ts.map((x) => x[0] === '*'
      ? `<div class="task star"><div class="ck"><span>${CHECK}</span></div><div class="tt">${x.slice(1)}</div><div class="sm">★</div></div>`
      : `<div class="task"><div class="ck"><span>${CHECK}</span></div><div class="tt">${x}</div></div>`).join('') + '</div>'
}
world.innerHTML = `<div class="kick">GOTOWY PLAN · METODA PÓŁNOCNEJ GWIAZDY</div>
<div class="title" style="font-size:${fs}px">${plan.title.join('<br>')}</div>
<div class="meta"><b>${N} ${few ? 'tygodnie' : 'tygodni'}</b> · <b>${nTasks}</b> zadań do odhaczenia</div>
<div class="node start"><small>START</small>${plan.start}</div>` +
  plan.phases.map((ph, i) => {
    const n = ph.weeks.length, from = w0 + 1
    let cards = ''
    for (let j = 0; j < n; j++) cards += cardHtml(w0 + j)
    w0 += n
    return `<div class="link"></div><div class="band"><div class="bhead"><div class="bnum">${i + 1}</div><div class="bname">${ph.name}</div><div class="bwk">TYGODNIE ${from}–${w0}</div></div><div class="row">${cards}</div></div>`
  }).join('') +
  `<div class="link"></div><div class="node goal"><small>CEL ★</small>${plan.goal}</div>`
const cards = [...world.querySelectorAll('.card')].map((el) => ({ el, rows: [...el.querySelectorAll('.task')], cnt: el.querySelector('.cnt'), done: -1 }))
const bands = [...world.querySelectorAll('.band')]

// ---- timeline: each phase's weeks share the part of its sentence that is not covered by the presenter ----
const slots = []
const spans = []
w0 = 0
plan.phases.forEach((ph, i) => {
  let a = at[i + 1], b = at[i + 2]
  for (const s of plan.talk) if (s.a < b && s.b > a) { if (s.a <= a + 0.05) a = Math.min(b, s.b); else b = s.a }
  const n = ph.weeks.length, d = (b - a) / n
  spans.push({ a, b, w: w0, n })
  for (let j = 0; j < n; j++) slots.push({ w: w0 + j, a: a + j * d, b: a + (j + 1) * d })
  w0 += n
})

// ---- camera: poses are {x, y, s} = world point shown at screen (270, AY) and the zoom ----
const ZOOM = 1.22, AY = 190
let H = 0, geo = []
const measure = () => {
  H = world.offsetHeight
  const off = (el) => { let x = 0, y = 0; for (let e = el; e && e !== world; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop } return { x, y } }
  geo = cards.map((c) => { const o = off(c.el); return { x: o.x + 150, y: o.y } })
}
const fit = () => Math.min(516 / W, 800 / H)
const overview = (z = 1) => ({ x: W / 2, y: 0, s: fit() * z, ay: 96 })
const phasePose = (sp, t) => {
  const u = clamp((t - sp.a) / (sp.b - sp.a)) * sp.n - 0.5
  const f = clamp(u, 0, sp.n - 1), i = Math.floor(f), j = Math.min(sp.n - 1, i + 1), e = f - i
  const A = geo[sp.w + i], B = geo[sp.w + j]
  return { x: mix(A.x, B.x, e), y: mix(A.y, B.y, e) - 16, s: ZOOM, ay: AY }
}
const blend = (A, B, e) => ({ x: mix(A.x, B.x, e), y: mix(A.y, B.y, e), s: Math.exp(mix(Math.log(A.s), Math.log(B.s), e)), ay: mix(A.ay, B.ay, e) })
const pose = (t) => {
  const end = at[P + 1]
  if (t >= end) return blend(phasePose(spans[P - 1], end), overview(1), io(k(t, end - 0.1, 1.6)))
  let i = 0
  for (let j = 0; j < P; j++) if (t >= spans[j].a - 0.35) i = j
  const sp = spans[i]
  if (t < sp.a - 0.35) return overview(1 + 0.06 * k(t, 0, sp.a))
  const prev = i === 0 ? overview(1.06) : phasePose(spans[i - 1], sp.a - 0.35)
  // dip the zoom a little while travelling between phases so the move reads as a flight over the board
  const e = io(k(t, sp.a - 0.35, 1.1)), p = blend(prev, phasePose(sp, t), e)
  if (i > 0) p.s *= 1 - 0.3 * Math.sin(Math.PI * e)
  return p
}

// ---- captions (same rules as the other reels) ----
const phrases = []
sentences(plan).forEach((s, i) => {
  const t0 = at[i], t1 = at[i + 1] - 0.15
  const parts = s.split(/(?<=[.:])\s+|(?<=,)\s+(?=(?:\S+\s+){2,}\S)/).filter(Boolean)
  const merged = []
  for (const p of parts) {
    if (merged.length && merged[merged.length - 1].split(' ').length < 2) merged[merged.length - 1] += ' ' + p
    else merged.push(p)
  }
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

window.DUR = at[P + 3] + 1.6
window.setT = (t) => {
  let cur = -1
  cards.forEach((c, w) => {
    const s = slots[w], p = clamp((t - s.a) / (s.b - s.a))
    const done = Math.min(c.rows.length, Math.floor((p / 0.8) * (c.rows.length + 0.999)))
    if (t >= s.a && t < s.b) cur = w
    if (done !== c.done) {
      c.done = done
      c.rows.forEach((r, i) => r.classList.toggle('done', i < done))
      c.cnt.textContent = `${done}/${c.rows.length}`
      c.el.classList.toggle('all', done === c.rows.length)
    }
  })
  cards.forEach((c, w) => c.el.classList.toggle('now', w === cur))
  const c = pose(t)
  world.style.transform = `translate(${270 - c.x * c.s}px, ${c.ay - c.y * c.s}px) scale(${c.s})`
  cta.style.transform = `translateY(${(1 - io(k(t, at[P + 2] - 0.1, 0.6))) * 220}px)`
  setCap(t)
  // the closing clip starts a moment later so the zoom-out to the whole ticked board is seen first
  const seg = plan.talk.find((x) => t >= x.a + (x.clip === 'e' ? 2.3 : 0) && t < x.b && counts[x.clip])
  cap.style.top = seg ? '636px' : '790px'
  talk.style.display = seg ? 'block' : 'none'
  if (!seg) return
  const f = Math.min(counts[seg.clip], Math.max(1, Math.floor((t - seg.t0) * 30) + 1))
  const src = `talk/${rid}-${seg.clip}/${String(f).padStart(4, '0')}.jpg`
  if (talk.dataset.src === src) return
  talk.dataset.src = src; talk.src = src
  return talk.decode().catch(() => {})
}
const ready = fetch(`talk/${rid}.json`).then((r) => r.json()).then((c) => (counts = c)).catch(() => {})
Promise.all([document.fonts.ready, ready]).then(async () => {
  measure()
  await window.setT(Number(q.get('t') || 0)); window.READY = true
})
