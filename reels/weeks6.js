import { plan6 } from './weeks6-data.js'
import { LISTS } from './weeks-lists.js'

// Board reel, version 6: every week of the plan is a checklist card on one big board. The camera stops on
// what the voice talks about and a hand-drawn ring with a note marks it. Nothing gets ticked off.
// Full-screen clips of the presenter (talking, or silently working on the plan) cut in between.
const q = new URLSearchParams(location.search)
const rid = q.get('r') || 'w1'
const plan = plan6(rid, q.get('vsl') === '1')
const weeks = LISTS[rid]
const world = document.getElementById('world')
const cap = document.getElementById('cap')
const cta = document.getElementById('cta')
const talk = document.getElementById('talk')
const P = plan.phases.length
const at = plan.at
let counts = {}
document.getElementById('cta2').textContent = `i ${plan.cta}`
if (plan.vsl) {
  cta.querySelector('.l1').innerHTML = 'Cały plan: <em>19 zł</em>'
  document.getElementById('cta2').textContent = 'Po zakupie od razu w Planline'
}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const k = (t, a, d) => clamp((t - a) / d)
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const mix = (a, b, e) => a + (b - a) * e

const N = weeks.length
const nTasks = weeks.reduce((n, w) => n + w.length - 1, 0)
const few = N % 10 >= 2 && N % 10 <= 4 && (N < 10 || N > 20)
const per = Math.max(...plan.phases.map((p) => p.weeks.length))
const W = per * 300 + (per - 1) * 26 + 48 + 120
world.style.width = `${W}px`
const maxLen = Math.max(...plan.title.map((l) => l.length))
const fs = Math.min(96, Math.floor((W - 120) / (maxLen * 0.62)))
let w0 = 0
const cardHtml = (w) => {
  const [name, ...ts] = weeks[w]
  return `<div class="card"><div class="chead"><span class="wk">Tydzień ${w + 1}</span><span class="nm">${name.slice(1)}</span></div>` +
    ts.map((x) => x[0] === '*'
      ? `<div class="task star"><div class="ck"><span></span></div><div class="tt">${x.slice(1)}</div><div class="sm">★</div></div>`
      : `<div class="task"><div class="ck"><span></span></div><div class="tt">${x}</div></div>`).join('') + '</div>'
}
world.innerHTML = `<div class="kick">GOTOWY PLAN · TYDZIEŃ PO TYGODNIU</div>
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
const cards = [...world.querySelectorAll('.card')]

// ---- beats: what the voice is talking about. [first week, last week, handwritten note, words in the phase
// sentence where the beat starts]. A phase shows as many of its last beats as fit at BEAT seconds each.
const BEATS = {
  w1: [
    [[1, 4, 'Miesiąc 1: oferta', ''], [1, 2, 'jedna usługa, jeden klient', 'wybierasz'], [4, 4, 'oferta na 1 stronie', 'spisujesz']],
    [[5, 7, '3 tyg.: 10 wiadomości dziennie', 'wysyłasz'], [8, 8, 'pierwsza zaliczka!', 'aż wpadnie']],
    [[9, 9, 'mierzysz efekt', ''], [10, 12, '3 realizacje na stronie', 'opisujesz']],
    [[13, 14, 'kroki + szablony', ''], [16, 16, 'realizacja krótsza o 1/5', 'skracasz']],
    [[17, 17, 'jeden kanał', ''], [18, 20, 'co tydzień, aż 5 zapytań', 'publikujesz']],
    [[21, 24, 'Miesiąc 6: stabilność', ''], [21, 22, 'pakiet dla 5 klientów', 'proponujesz'], [24, 24, 'rezerwa na 3 miesiące', 'odkładasz']],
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
const BEAT = 2.3, AY = 475

// ---- camera: a pose is the world point shown at screen (270, ay) and the zoom ----
let geo = [], beats = []
const off = (el) => { let x = 0, y = 0; for (let e = el; e && e !== world; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop } return { x0: x, y0: y, x1: x + el.offsetWidth, y1: y + el.offsetHeight } }
const frame = (b) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, s: Math.min(410 / (b.x1 - b.x0), 330 / (b.y1 - b.y0), 1.1), ay: AY })
const measure = () => {
  geo = cards.map(off)
  beats = []
  plan.phases.forEach((ph, i) => {
    const a0 = at[i + 1], b0 = at[i + 2]
    let a = a0
    for (const s of plan.talk) if (s.a <= a0 + 0.05 && s.b > a0) a = Math.min(b0, s.b)
    const n = clamp(Math.floor((b0 - a) / BEAT), 1, BEATS[i].length), list = BEATS[i].slice(-n)
    list.forEach(([f, l, note, key], j) => {
      const g = geo.slice(f - 1, l)
      const box = { x0: Math.min(...g.map((r) => r.x0)), x1: Math.max(...g.map((r) => r.x1)), y0: Math.min(...g.map((r) => r.y0)), y1: Math.max(...g.map((r) => r.y1)) }
      const kt = a0 + ((key ? ph.say.indexOf(key) : 0) / ph.say.length) * (b0 - 0.15 - a0) - 0.25
      const t = j === 0 ? a : clamp(kt, beats[beats.length - 1].t + BEAT, b0 - BEAT * (n - j))
      beats.push({ t, note, box, pose: frame(box), end: b0 })
    })
  })
  // the stars line: one card, ring around its starred task
  const c = cards[0], cb = off(c), rb = off(c.querySelector('.task.star'))
  beats.push({ t: plan.tStars, note: 'priorytet tygodnia', box: rb, pose: frame(cb), end: plan.tRest - 0.2 })
}
const overview = (z = 1) => ({ x: W / 2, y: 0, s: (540 / (W - 70)) * z, ay: 104 })
const blend = (A, B, e) => ({ x: mix(A.x, B.x, e), y: mix(A.y, B.y, e), s: Math.exp(mix(Math.log(A.s), Math.log(B.s), e)), ay: mix(A.ay, B.ay, e) })
const beatAt = (t) => { let i = -1; beats.forEach((b, j) => { if (t >= b.t - 0.3) i = j }); return i }
const held = (b, t) => ({ ...b.pose, s: b.pose.s * (1 + 0.03 * k(t, b.t, 5)) })
const pose = (t) => {
  const i = beatAt(Math.min(t, plan.tRest - 0.2))
  if (t >= plan.tRest - 0.1) return blend(held(beats[i], plan.tRest), overview(1), io(k(t, plan.tRest - 0.1, 1.3)))
  if (i < 0) return overview(1 + 0.07 * k(t, 0, beats[0].t))
  const b = beats[i]
  const prev = i === 0 ? overview(1.07) : held(beats[i - 1], b.t - 0.3)
  return blend(prev, held(b, t), io(k(t, b.t - 0.3, 1.0)))
}

// ---- hand-drawn ring, arrow and note for the current beat (screen space, follows the camera) ----
const ring = document.getElementById('ring'), arrow = document.getElementById('arrow'), note = document.getElementById('note')
const drawAnn = (t, c) => {
  const i = beatAt(t), b = beats[i]
  const next = b ? Math.min(b.end - 0.1, i + 1 < beats.length ? beats[i + 1].t - 0.3 : 999) : 0
  if (!b || t < b.t + 0.4 || t >= next) { ring.setAttribute('d', ''); arrow.setAttribute('d', ''); note.textContent = ''; return }
  const sx = (x) => 270 + (x - c.x) * c.s, sy = (y) => c.ay + (y - c.y) * c.s
  const cx = (sx(b.box.x0) + sx(b.box.x1)) / 2, cy = (sy(b.box.y0) + sy(b.box.y1)) / 2
  const rx = Math.min(258, ((b.box.x1 - b.box.x0) * c.s) / 2 * 1.13 + 16), ry = ((b.box.y1 - b.box.y0) * c.s) / 2 * 1.16 + 16
  const n = 80, m = Math.round(n * io(k(t, b.t + 0.4, 0.7)))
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
  note.textContent = b.note
  note.setAttribute('font-size', fsz); note.setAttribute('x', 270); note.setAttribute('y', ny)
  note.setAttribute('transform', `rotate(${-2.5 * side} 270 ${ny})`); note.setAttribute('opacity', k(t, b.t + 0.9, 0.25))
  const ax = 270 + side * 150, ay0 = ny + 12, bx = cx + side * rx * 0.55, by = cy - ry * 0.8 - 8
  const e = io(k(t, b.t + 1.0, 0.35))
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
plan.caps.forEach((s, i) => {
  const t0 = plan.capAt[i], t1 = plan.capAt[i + 1] - 0.15
  const parts = s.split(/(?<=[.:])\s+|(?<=,)\s+(?=(?:\S+\s+){2,}\S)/).filter(Boolean)
  const merged = []
  for (const p of parts) {
    if (merged.length && merged[merged.length - 1].split(' ').length < 2) merged[merged.length - 1] += ' ' + p
    else merged.push(p)
  }
  const cs = merged.flatMap((p) => { const ws = p.split(' '); if (ws.length <= 4) return [p]; const h = Math.ceil(ws.length / 2); return [ws.slice(0, h).join(' '), ws.slice(h).join(' ')] })
  const total = cs.reduce((n, p) => n + p.length + 4, 0)
  let t = t0
  for (const p of cs) { const d = ((p.length + 4) / total) * (t1 - t0); phrases.push({ words: p.split(' '), a: t, b: t + d }); t += d }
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

window.DUR = plan.tEnd + 1.2
window.setT = (t) => {
  const c = pose(t)
  world.style.transform = `translate(${270 - c.x * c.s}px, ${c.ay - c.y * c.s}px) scale(${c.s})`
  drawAnn(t, c)
  cta.style.transform = `translateY(${(1 - io(k(t, plan.tCta - 0.1, 0.6))) * 260}px)`
  setCap(t)
  const seg = plan.talk.find((x) => t >= x.a && t < x.b && counts[x.clip])
  cap.style.top = seg || (plan.vsl && t >= plan.tCta - 0.1) ? '636px' : '790px'
  talk.style.display = seg ? 'block' : 'none'
  if (!seg) return
  const f = Math.min(counts[seg.clip], Math.max(1, Math.floor((t - seg.t0) * 30) + 1))
  const src = `talk/${rid}-${seg.clip}/${String(f).padStart(4, '0')}.jpg`
  if (talk.dataset.src === src) return
  talk.dataset.src = src; talk.src = src
  return talk.decode().catch(() => {})
}
const ready = fetch(`talk/${rid}v6.json`).then((r) => r.json()).then((c) => (counts = c)).catch(() => {})
Promise.all([document.fonts.ready, ready, document.fonts.load('700 40px Caveat', 'aąę–')]).then(async () => {
  measure()
  await window.setT(Number(q.get('t') || 0)); window.READY = true
})
