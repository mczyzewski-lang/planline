import { WEEKS, sentences } from './weeks-data.js'
import { LISTS } from './weeks-lists.js'

// Planline-style reel: one week on screen at a time, tasks get ticked off, the strip above shows every week.
const q = new URLSearchParams(location.search)
const rid = q.get('r') || 'w1'
const plan = WEEKS[rid]
const weeks = LISTS[rid]
const head = document.getElementById('head')
const card = document.getElementById('card')
const cap = document.getElementById('cap')
const cta = document.getElementById('cta')
const talk = document.getElementById('talk')
const P = plan.phases.length
const at = plan.at
let counts = {}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const k = (t, a, d) => clamp((t - a) / d)
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

const N = weeks.length
const nTasks = weeks.reduce((n, w) => n + w.length - 1, 0)
const maxLen = Math.max(...plan.title.map((l) => l.length))
const fs = Math.min(50, Math.floor(492 / (maxLen * 0.62)))
const cols = N <= 12 ? N : Math.ceil(N / 2)
const few = N % 10 >= 2 && N % 10 <= 4 && (N < 10 || N > 20)
head.innerHTML = `<div class="kick">GOTOWY PLAN · TYDZIEŃ PO TYGODNIU</div>
<div class="title" style="font-size:${fs}px">${plan.title.join('<br>')}</div>
<div class="meta"><b>${N} ${few ? 'tygodnie' : 'tygodni'}</b> · <b>${nTasks}</b> zadań do odhaczenia</div>
<div id="strip" style="grid-template-columns:repeat(${cols},1fr)">${weeks.map((_, i) => `<i>${i + 1}</i>`).join('')}</div>`
const cells = [...head.querySelectorAll('#strip i')]

// which phase a week belongs to
const phaseOf = []
plan.phases.forEach((ph, i) => ph.weeks.forEach(() => phaseOf.push(i)))

// ---- timeline: each phase's weeks share the part of its sentence that is not covered by the presenter ----
const slots = []
let w0 = 0
plan.phases.forEach((ph, i) => {
  let a = at[i + 1], b = at[i + 2]
  for (const s of plan.talk) if (s.a < b && s.b > a) { if (s.a <= a + 0.05) a = Math.min(b, s.b); else b = s.a }
  const n = ph.weeks.length, d = (b - a) / n
  for (let j = 0; j < n; j++) slots.push({ w: w0 + j, a: a + j * d, b: a + (j + 1) * d })
  w0 += n
})
const slotAt = (t) => {
  if (t < slots[0].a) return { w: 0, p: 0, a: -9 }
  let s = slots[0]
  for (const x of slots) if (t >= x.a) s = x
  return { w: s.w, p: clamp((t - s.a) / (s.b - s.a)), a: s.a }
}

const CHECK = '<svg viewBox="0 0 14 14"><path d="M2.5 7.4 5.8 10.5 11.5 3.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
let shownW = -1, rows = [], cnt = null
const drawWeek = (w) => {
  shownW = w
  const [name, ...ts] = weeks[w]
  card.innerHTML = `<div class="phase">ETAP ${phaseOf[w] + 1} · ${plan.phases[phaseOf[w]].name.toUpperCase()}</div>
  <div class="chead"><span class="wk">Tydzień ${w + 1}</span><span class="nm">${name.slice(1)}</span><span class="cnt"></span></div>` +
    ts.map((x) => x[0] === '*'
      ? `<div class="task star"><div class="ck"><span>${CHECK}</span></div><div class="tt">${x.slice(1)}</div><div class="sm">★</div></div>`
      : `<div class="task"><div class="ck"><span>${CHECK}</span></div><div class="tt">${x}</div></div>`).join('')
  rows = [...card.querySelectorAll('.task')]
  cnt = card.querySelector('.cnt')
  cells.forEach((c, i) => { c.className = i < w ? 'done' : i === w ? 'now' : '' })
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

let cardTop = 300
window.DUR = at[P + 3] + 1.6
window.setT = (t) => {
  const s = slotAt(t)
  if (s.w !== shownW) drawWeek(s.w)
  // tasks get ticked one by one; all done at 80% of the week's time
  const done = Math.min(rows.length, Math.floor((s.p / 0.8) * (rows.length + 0.999)))
  rows.forEach((r, i) => r.classList.toggle('done', i < done))
  cnt.textContent = `${done}/${rows.length}`
  const e = io(k(t, s.a, 0.22))
  card.style.top = `${cardTop}px`
  card.style.transform = `translateX(${(1 - e) * 46}px)`
  card.style.opacity = 0.25 + 0.75 * e
  cta.style.transform = `translateY(${(1 - io(k(t, at[P + 2] - 0.1, 0.6))) * 220}px)`
  setCap(t)
  const seg = plan.talk.find((x) => t >= x.a && t < x.b && counts[x.clip])
  cap.style.top = seg ? '636px' : '822px'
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
  cardTop = head.offsetHeight + 22
  await window.setT(Number(q.get('t') || 0)); window.READY = true
})
