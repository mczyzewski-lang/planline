import { WEEKS, sentences } from './weeks-data.js'
import { LISTS } from './weeks-lists.js'

// Board reel: every week of the plan is a checklist card on one big board; the camera stops on what the voice talks about and a hand-drawn ring with a note marks it.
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

// ---- beats: what the voice is talking about right now. [first week, last week, handwritten note, words in the
// phase sentence where the beat starts]. The camera frames those weeks and a hand-drawn ring goes around them.
const BEATS = {
  w1: [
    [[1, 4, 'Miesiąc 1: oferta', ''], [1, 1, 'jedna usługa', 'wybierasz'], [2, 2, 'jeden typ klienta', 'jeden typ'], [3, 4, 'cena + oferta na 1 stronie', 'spisujesz']],
    [[5, 8, 'Miesiąc 2: pierwsi klienci', ''], [5, 7, '3 tyg.: 10 wiadomości dziennie', 'wysyłasz'], [8, 8, 'pierwsza zaliczka!', 'aż wpadnie']],
    [[9, 9, 'mierzysz efekt', ''], [10, 12, '3 realizacje na stronie', 'opisujesz']],
    [[13, 14, 'kroki + szablony', ''], [16, 16, 'realizacja krótsza o 1/5', 'skracasz']],
    [[17, 17, 'jeden kanał', ''], [18, 19, 'publikujesz co tydzień', 'publikujesz'], [20, 20, '5 zapytań tygodniowo', 'aż masz']],
    [[21, 22, 'pakiet dla 5 klientów', ''], [24, 24, 'rezerwa na 3 miesiące', 'odkładasz']],
  ],
  w2: [
    [[1, 3, 'Tygodnie 1–3: kto i co', ''], [1, 1, 'klient w 1 zdaniu', 'opisujesz'], [3, 3, 'oferta na 1 ekran', 'mieścisz']],
    [[4, 4, 'lista 100 firm', ''], [5, 6, '10 dziennie + przypomnienia', 'wysyłasz']],
    [[7, 8, 'rozmowy + oferta w 24 h', ''], [9, 9, 'płatny pilotaż dla 3 firm', 'płatny']],
    [[10, 10, 'raport z efektu', ''], [11, 12, 'polecenie + powtórka', 'prosisz']],
  ],
  w3: [
    [[1, 4, 'Miesiąc 1: po godzinach', ''], [2, 2, '10 rozmów z klientami', 'robisz'], [3, 3, 'sprawdź umowę o pracę', 'sprawdzasz']],
    [[5, 5, '20 znajomych', ''], [6, 7, 'pierwsze płatne zlecenie', 'bierzesz']],
    [[9, 9, 'Twoje minimum', ''], [10, 12, 'poduszka: 6 miesięcy', 'odkładasz']],
    [[13, 13, '3 klientów naraz', ''], [15, 16, 'przychód = pół pensji', 'aż przychód']],
    [[17, 17, 'forma działalności', ''], [18, 19, 'wypowiedzenie', 'składasz'], [20, 20, 'plan na 90 dni', 'masz plan']],
  ],
}[rid]

const AY = 475
let H = 0, geo = [], beats = []
const measure = () => {
  H = world.offsetHeight
  const off = (el) => { let x = 0, y = 0; for (let e = el; e && e !== world; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop } return { x, y } }
  geo = cards.map((c) => { const o = off(c.el); return { x0: o.x, y0: o.y, x1: o.x + c.el.offsetWidth, y1: o.y + c.el.offsetHeight } })
  beats = []
  plan.phases.forEach((ph, i) => {
    const t0 = at[i + 1], t1 = at[i + 2] - 0.15
    BEATS[i].forEach(([f, l, note, key], j) => {
      const g = geo.slice(f - 1, l)
      const x0 = Math.min(...g.map((r) => r.x0)), x1 = Math.max(...g.map((r) => r.x1))
      const y0 = Math.min(...g.map((r) => r.y0)), y1 = Math.max(...g.map((r) => r.y1))
      const pos = key ? ph.say.indexOf(key) : 0
      const s = Math.min(410 / (x1 - x0), 330 / (y1 - y0), 1.1)
      // every beat stays on screen long enough to be read
      const t = j === 0 ? t0 : Math.max(beats[beats.length - 1].t + 1.7, t0 + (pos / ph.say.length) * (t1 - t0) - 0.25)
      beats.push({ t, f, l, ph: i, note, x0, x1, y0, y1, pose: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s, ay: AY } })
    })
  })
  // a week gets ticked off while its ring is on screen; weeks nobody talks about are ticked as the phase ends
  slots.forEach((sl, w) => {
    const ph = spans.findIndex((sp) => w >= sp.w && w < sp.w + sp.n), end = at[ph + 2]
    let best = -1
    beats.forEach((b, j) => { if (b.ph === ph && w + 1 >= b.f && w + 1 <= b.l && b.l - b.f + 1 < spans[ph].n && (best < 0 || b.l - b.f < beats[best].l - beats[best].f)) best = j })
    if (best < 0) { sl.a = end - 0.9; sl.b = end - 0.1; return }
    const nx = beats[best + 1]
    sl.a = beats[best].t + 0.6; sl.b = Math.max(sl.a + 0.8, (nx && nx.ph === ph ? nx.t : end) - 0.2)
  })
}
const fit = () => Math.min(516 / W, 800 / H)
const overview = (z = 1) => ({ x: W / 2, y: 0, s: fit() * z, ay: 96 })
const blend = (A, B, e) => ({ x: mix(A.x, B.x, e), y: mix(A.y, B.y, e), s: Math.exp(mix(Math.log(A.s), Math.log(B.s), e)), ay: mix(A.ay, B.ay, e) })
const beatAt = (t) => { let i = -1; beats.forEach((b, j) => { if (t >= b.t - 0.3) i = j }); return i }
const held = (b, t) => ({ ...b.pose, s: b.pose.s * (1 + 0.035 * k(t, b.t, 5)) })
const pose = (t) => {
  const end = at[P + 1]
  const i = beatAt(Math.min(t, end - 0.2))
  if (t >= end - 0.1) return blend(held(beats[i], end), overview(1), io(k(t, end - 0.1, 1.6)))
  if (i < 0) return overview(1 + 0.06 * k(t, 0, beats[0].t))
  const b = beats[i]
  const prev = i === 0 ? overview(1.06) : held(beats[i - 1], b.t - 0.3)
  return blend(prev, held(b, t), io(k(t, b.t - 0.3, 0.9)))
}

// ---- hand-drawn ring, arrow and note for the current beat (screen space, follows the camera) ----
const ring = document.getElementById('ring'), arrow = document.getElementById('arrow'), note = document.getElementById('note')
const drawAnn = (t, c) => {
  const i = beatAt(t), b = beats[i]
  const next = i + 1 < beats.length ? beats[i + 1].t - 0.3 : at[P + 1] - 0.1
  if (!b || t < b.t + 0.3 || t >= next) { ring.setAttribute('d', ''); arrow.setAttribute('d', ''); note.textContent = ''; return }
  const sx = (x) => 270 + (x - c.x) * c.s, sy = (y) => c.ay + (y - c.y) * c.s
  const cx = (sx(b.x0) + sx(b.x1)) / 2, cy = (sy(b.y0) + sy(b.y1)) / 2
  const rx = Math.min(258, ((b.x1 - b.x0) * c.s) / 2 * 1.13 + 16), ry = ((b.y1 - b.y0) * c.s) / 2 * 1.16 + 16
  const n = 80, m = Math.round(n * io(k(t, b.t + 0.3, 0.6)))
  let d = ''
  for (let j = 0; j <= m; j++) {
    const u = j / n, th = -2.3 + u * Math.PI * 2 * 1.07
    const r = 0.965 + 0.07 * u + 0.022 * Math.sin(3 * th + i * 1.7) + 0.012 * Math.sin(7 * th + i)
    d += `${j ? 'L' : 'M'}${(cx + Math.cos(th) * rx * r).toFixed(1)} ${(cy + Math.sin(th) * ry * r).toFixed(1)}`
  }
  ring.setAttribute('d', d)
  // note above the ring, arrow curving from the note down to the ring; side alternates per beat
  const top = cy - ry, side = i % 2 ? -1 : 1
  const fsz = Math.min(52, Math.floor(500 / (b.note.length * 0.4)))
  const ny = Math.max(170, top - 58)
  const o = k(t, b.t + 0.75, 0.25)
  note.textContent = b.note
  note.setAttribute('font-size', fsz); note.setAttribute('x', 270); note.setAttribute('y', ny)
  note.setAttribute('transform', `rotate(${-2.5 * side} 270 ${ny})`); note.setAttribute('opacity', o)
  const ax = 270 + side * 150, ay0 = ny + 12, bx = cx + side * rx * 0.55, by = cy - ry * 0.8 - 8
  const e = io(k(t, b.t + 0.85, 0.35))
  const qx = ax + side * 46, qy = (ay0 + by) / 2
  const px = (u) => (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * qx + u * u * bx, py = (u) => (1 - u) * (1 - u) * ay0 + 2 * u * (1 - u) * qy + u * u * by
  let ad = ''
  if (e > 0 && by - ay0 > 14) {
    for (let j = 0; j <= 12; j++) { const u = (j / 12) * e; ad += `${j ? 'L' : 'M'}${px(u).toFixed(1)} ${py(u).toFixed(1)}` }
    if (e > 0.98) { const an = Math.atan2(by - qy, bx - qx); for (const da of [2.55, -2.55]) ad += `M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(an + da) * 17).toFixed(1)} ${(by + Math.sin(an + da) * 17).toFixed(1)}` }
  }
  arrow.setAttribute('d', ad)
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
  drawAnn(t, c)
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
Promise.all([document.fonts.ready, ready, document.fonts.load('700 40px Caveat', 'aąę–')]).then(async () => {
  measure()
  await window.setT(Number(q.get('t') || 0)); window.READY = true
})
