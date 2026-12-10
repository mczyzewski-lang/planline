// Ten "tips" reels. Shared pieces first, then one scene per tip (t1…t10).
import { THREE, C, k, eo, io, back, mix, rnd, drop, tint, task, star, box, disc, ball, pawn } from './core.js'

const DAYS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd']
const dx = (d) => (d - 3) * 1.32
const pop = (o, s) => o.scale.setScalar(Math.max(0.001, s))
const V = new THREE.Vector3()

// a week: seven tiles with day names
function week(stage, z = 1.2, id = 'd', parent = stage.world) {
  const g = new THREE.Group()
  parent.add(g)
  const tiles = DAYS.map((_, d) => { const b = box(1.16, 0.12, 2.0, C.pale, 0.06); b.position.set(dx(d), 0.06, z); g.add(b); return b })
  return {
    g, tiles, z,
    show(t, at = 0.1, o = 1) {
      tiles.forEach((b, d) => {
        pop(b, back(k(t, at + d * 0.14, 0.45)))
        stage.label(id + d, '· ' + DAYS[d], V.set(dx(d) + g.position.x, 0, z + 1.55), eo(k(t, at + 0.2 + d * 0.14, 0.3)) * o)
      })
    },
  }
}

// a "star task": a chunky block with a star on top
function starBlock(w = 1.02, d = 1.5) {
  const g = new THREE.Group()
  const b = box(w, 0.55, d, C.soft, 0.16)
  const s = star(0.4, C.ink)
  s.rotation.x = -Math.PI / 2
  s.position.y = 0.34
  s.scale.set(0.4, 0.4, 0.15)
  g.add(b, s)
  g.userData = { b, s }
  return g
}

// the goal behind the week with stepping stones and a pawn
function road(stage, n = 3, z = -2.6) {
  const { world } = stage
  const step = 6.6 / (n + 1)
  const stones = Array.from({ length: n + 1 }, (_, i) => { const d = disc(0.36, 0.1, C.pale); d.position.set(-3.6 + i * step, 0.05, z); world.add(d); return d })
  const goal = star(0.85)
  const me = pawn()
  world.add(goal, me)
  return {
    goal, me, stones,
    set(t, prog) {
      me.position.set(-3.6 + prog * step, Math.abs(Math.sin(prog * Math.PI)) * 0.5, z)
      stones.forEach((s, i) => tint(s, C.pale, C.gold, k(prog, i - 0.4, 0.4)))
      goal.position.set(-3.6 + (n + 1) * step - 0.25, 1.7 + Math.sin(t * 1.5) * 0.1, z - 0.9)
      goal.scale.setScalar(0.85 * (1 + k(prog, n - 0.4, 0.4) * 0.3))
      stage.face(goal, Math.sin(t * 1.2) * 0.3)
    },
  }
}

// 1 — Plan the week in five minutes: one goal, three tasks, a day for each
export function t1(stage) {
  const { world } = stage
  stage.cam(28, 38); stage.zoom = 0.78
  const w = week(stage)
  const rd = road(stage)
  const cards = Array.from({ length: 10 }, (_, i) => { const s = task(1.0, C.paper, 0.46); world.add(s); return s })
  const PICK = [1, 4, 8], DAY = [0, 2, 4], LAND = [17.44, 18.4, 19.04]
  const big = PICK.map(() => { const g = starBlock(); world.add(g); return g })
  const noise = Array.from({ length: 12 }, () => { const s = task(0.9, C.paper, 0.4); world.add(s); return s })
  return (t) => {
    w.show(t)
    const goalIn = back(k(t, 4.2, 0.6))
    const done = (i) => eo(k(t, 22.3 + i * 0.35, 0.3))
    rd.set(t, done(0) + done(1) + done(2))
    rd.goal.scale.multiplyScalar(Math.max(0.001, goalIn))
    rd.me.scale.setScalar(Math.max(0.001, goalIn))
    rd.stones.forEach((s) => pop(s, goalIn))
    // ten candidate tasks float above the week, three get picked
    cards.forEach((s, i) => {
      const p = PICK.indexOf(i)
      const a = back(k(t, 8.4 + i * 0.1, 0.4))
      const out = p < 0 ? eo(k(t, 12.7 + i * 0.05, 0.5)) : eo(k(t, 15.6, 0.4))
      s.position.set((i % 5 - 2) * 1.25, 2.3 + Math.sin(t * 2 + i) * 0.06, -0.6 + Math.floor(i / 5) * 0.7)
      pop(s, a * (1 - out))
      if (p >= 0) tint(s.userData.body, C.paper, C.gold, k(t, 13.7 + p * 0.15, 0.3))
    })
    big.forEach((g, i) => {
      const a = drop(k(t, LAND[i] - 0.45, 0.5))
      g.visible = a > 0
      g.position.set(dx(DAY[i]), mix(6, 0.42, a), w.z)
      tint(g.userData.b, C.soft, C.gold, done(i))
      pop(g, 1 + Math.sin(k(t, 22.3 + i * 0.35, 0.4) * Math.PI) * 0.12)
    })
    // the rest of the list may fall apart
    noise.forEach((s, i) => {
      const a = drop(k(t, 19.9 + i * 0.07, 0.4)), sc = io(k(t, 20.9, 0.9))
      const d = [1, 3, 5, 6][i % 4]
      s.visible = a > 0
      s.position.set(dx(d) + (rnd(i) - 0.5) * 7 * sc, mix(6, 0.26 + Math.floor(i / 4) * 0.28, a) * (1 - sc * 0.8) + 0.1, w.z + (1.8 + rnd(i + 4) * 1.6) * sc)
      s.rotation.y = sc * rnd(i) * 4
      tint(s.userData.body, C.paper, 0xeef0f7, sc)
      tint(s.userData.dot, C.indigo, C.pale, sc)
    })
    let text = 'plan tygodnia w <b>5 min</b>', o = eo(k(t, 0.3, 0.3))
    if (t >= 4) { text = '<b>1</b> jeden cel'; o = eo(k(t, 4, 0.3)) }
    if (t >= 8.3) { text = '<b>2</b> trzy zadania'; o = eo(k(t, 8.3, 0.3)) }
    if (t >= 14.5) { text = '<b>3</b> każde ma swój dzień'; o = eo(k(t, 14.5, 0.3)) }
    if (t >= 21.8) { text = '<em>★★★</em> dobry tydzień'; o = eo(k(t, 21.8, 0.3)) }
    stage.chip(text, o)
  }
}

// 2 — Three questions: three yeses = star, two = waits, one or none = background
export function t2(stage) {
  const { world } = stage
  stage.cam(20, 40); stage.zoom = 1.2
  const pile = Array.from({ length: 12 }, () => { const s = task(2.0, C.paper, 0.66); world.add(s); return s })
  const X = [0, -2.7, 2.7], YES = [3, 2, 1], AT = [5.0, 16.7, 18.7]
  const cards = X.map((x) => {
    const g = new THREE.Group()
    const c = task(2.2, C.paper, 0.9)
    const lamps = [0, 1, 2].map((i) => { const l = ball(0.24, C.pale); l.position.set((i - 1) * 0.7, 1.35, 0); g.add(l); return l })
    const st = star(0.5)
    st.position.y = 2.3
    g.add(c, st)
    g.position.x = x
    g.userData = { c, lamps, st }
    world.add(g)
    return g
  })
  const Q = ['<b>1</b> Przybliża do celu?', '<b>2</b> Da duży efekt?', '<b>3</b> Nie może poczekać?']
  const QT = [5.2, 7.84, 10.32]
  return (t) => {
    pile.forEach((s, i) => {
      const a = drop(k(t, 0.1 + i * 0.12, 0.45)), out = eo(k(t, 4.2 + (11 - i) * 0.05, 0.4))
      s.visible = a > 0
      s.position.set((rnd(i) - 0.5) * 0.5, mix(7, 0.15 + i * 0.29, a), (rnd(i + 3) - 0.5) * 0.4)
      s.rotation.y = (rnd(i + 7) - 0.5) * 0.5
      pop(s, 1 - out)
    })
    cards.forEach((g, n) => {
      const { c, lamps, st } = g.userData
      const a = back(k(t, AT[n], 0.5))
      pop(g, a)
      g.position.y = 0.25 + (n === 0 ? Math.sin(t * 1.6) * 0.05 : 0)
      lamps.forEach((l, i) => {
        const on = n === 0 ? eo(k(t, QT[i] + 1.3, 0.3)) : i < YES[n] ? eo(k(t, AT[n] + 0.3 + i * 0.2, 0.25)) : 0
        tint(l, C.pale, C.indigo, on)
        pop(l, 1 + Math.sin(clamp01((t - (n === 0 ? QT[i] : 99)) / 1.3) * Math.PI) * 0.35)
      })
      const gold = n === 0 ? eo(k(t, 14.3, 0.5)) : 0
      const flat = n === 2 ? eo(k(t, 19.4, 0.6)) : 0
      tint(c.userData.body, C.paper, n === 2 ? 0xeef0f7 : C.gold, n === 2 ? flat : gold)
      c.scale.set(1, mix(1, 0.4, flat), 1)
      pop(st, n === 0 ? back(k(t, 15.0, 0.5)) * 0.5 : 0)
      stage.face(st, Math.sin(t * 1.4) * 0.4)
    })
    stage.label('wait', 'czeka', V.set(X[1], 0, 1.3), eo(k(t, 18.0, 0.3)))
    stage.label('bg', 'tło', V.set(X[2], 0, 1.3), eo(k(t, 20.1, 0.3)))
    stage.label('st', 'gwiazdka', V.set(X[0], 0, 1.3), eo(k(t, 15.2, 0.3)))
    let text = '<b>40</b> zadań → <b>3</b>', o = eo(k(t, 0.3, 0.3))
    QT.forEach((q, i) => { if (t >= q) { text = Q[i]; o = eo(k(t, q, 0.25)) } })
    if (t >= 13.6) { text = '3 × tak = <em>★</em>'; o = eo(k(t, 13.6, 0.3)) }
    if (t >= 16.7) { text = '2 × tak = czeka'; o = eo(k(t, 16.7, 0.3)) }
    if (t >= 18.7) { text = '1 × tak = tło'; o = eo(k(t, 18.7, 0.3)) }
    if (t >= 21) { text = 'poniedziałek, <b>rano</b>'; o = eo(k(t, 21, 0.3)) }
    stage.chip(text, o)
  }
}
const clamp01 = (x) => Math.min(1, Math.max(0, x))

// 3 — The first ninety minutes belong to the star task
export function t3(stage) {
  const { world } = stage
  stage.cam(24, 38); stage.zoom = 0.86
  const HOURS = [9, 10, 11, 12, 13, 14, 15, 16]
  const hx = (i) => (i - 3.5) * 1.02
  const tiles = HOURS.map((_, i) => { const b = box(0.9, 1, 1.8, C.pale, 0.06); world.add(b); return b })
  const blockG = starBlock(1.4, 1.5)
  world.add(blockG)
  const me = pawn()
  world.add(me)
  const wall = box(0.14, 1.5, 2.4, C.indigo, 0.06)
  wall.material.transparent = true; wall.material.opacity = 0.55; wall.castShadow = false
  world.add(wall)
  const NAMES = ['poczta', 'telefon', 'tylko sprawdzę'], IN = [9.28, 10.32, 11.52]
  const pests = NAMES.map(() => { const c = box(0.6, 0.6, 0.6, C.lilac, 0.12); world.add(c); return c })
  const ghost = starBlock(0.8, 1.2)
  world.add(ghost)
  const goal = star(0.8)
  world.add(goal)
  return (t) => {
    const energy = io(k(t, 16.9, 1.6))
    tiles.forEach((b, i) => {
      const h = mix(0.14, mix(1.5, 0.16, i / 7), energy)
      b.scale.set(1, h, 1)
      b.position.set(hx(i), h / 2, 0.6)
      b.visible = k(t, 0.1 + i * 0.12, 0.3) > 0
      const first = i < 2 ? eo(k(t, 5.3 + i * 0.2, 0.4)) : 0
      tint(b, C.pale, C.soft, first)
      stage.label('h' + i, '· ' + HOURS[i] + ':00', V.set(hx(i), 0, 2.0), eo(k(t, 0.3 + i * 0.12, 0.3)) * (i % 2 === 0 || i === 6 ? 1 : 0))
    })
    const top = mix(0.14, 1.5, energy)
    const a = drop(k(t, 5.5, 0.6))
    blockG.visible = a > 0
    blockG.position.set(hx(0.5), mix(7, top + 0.3, a), 0.6)
    tint(blockG.userData.b, C.soft, C.gold, a)
    me.position.set(hx(0.5), (a > 0.99 ? top + 0.58 : 0) + Math.abs(Math.sin(t * 5)) * 0.08 * (t > 6.4 && t < 14 ? 1 : 0), a > 0.99 ? 0.6 : 2.4)
    me.visible = t > 0.8
    // the wall after 10:30 keeps intruders out, then lowers
    const up = back(k(t, 8.6, 0.5)) * (1 - io(k(t, 14.0, 0.6)))
    wall.scale.set(1, Math.max(0.001, up), 1)
    wall.position.set(hx(1.55), 0.75 * up + top * 0.2, 0.6)
    pests.forEach((c, i) => {
      const inn = k(t, IN[i], 0.5), bounce = Math.sin(clamp01((t - IN[i] - 0.5) / 0.5) * Math.PI)
      const park = io(k(t, 14.2 + i * 0.2, 0.7))
      const x = mix(mix(5.2, hx(2.1) + i * 0.75, eo(inn)) + bounce * 0.5, hx(3 + i), park)
      const hgt = mix(0.14, mix(1.5, 0.16, (3 + i) / 7), energy)
      c.visible = inn > 0
      c.position.set(x, mix(0.5 + Math.abs(Math.sin(t * 6 + i)) * 0.25 * (1 - park), hgt + 0.32, park), mix(0.6 + (i - 1) * 0.7, 0.6, park))
      c.rotation.y = t * 2 * (1 - park)
      stage.label('p' + i, NAMES[i], V.set(x, 1.5, c.position.z), eo(k(t, IN[i] + 0.2, 0.25)) * (1 - k(t, 13.6, 0.4)))
    })
    // at three o'clock it no longer starts
    const g = back(k(t, 22.4, 0.4)) * (1 - eo(k(t, 23.5, 0.6)))
    pop(ghost, g * 0.9)
    ghost.position.set(hx(6), 1.6 - eo(k(t, 23.3, 0.6)) * 0.9, 0.6)
    tint(ghost.userData.b, C.soft, C.grey, k(t, 23.2, 0.5))
    goal.position.set(3.2, 2.3 + Math.sin(t * 1.5) * 0.1, -2.6)
    stage.face(goal, Math.sin(t * 1.2) * 0.3)
    pop(goal, 0.8 * (1 + eo(k(t, 7.2, 0.6)) * 0.2))
    let text = 'dzień pracy: <b>8 h</b>', o = eo(k(t, 0.4, 0.3))
    if (t >= 5.2) { text = 'pierwsze <b>90 min</b> = <em>★</em>'; o = eo(k(t, 5.2, 0.3)) }
    if (t >= 14) { text = 'potem reszta'; o = eo(k(t, 14, 0.3)) }
    if (t >= 16.9) { text = 'siła: rano <b>najwięcej</b>'; o = eo(k(t, 16.9, 0.3)) }
    if (t >= 22.4) { text = '<b>15:00</b> — już nie zaczniesz'; o = eo(k(t, 22.4, 0.3)) }
    stage.chip(text, o)
  }
}

// 4 — The "not this week" list
export function t4(stage) {
  const { world } = stage
  stage.cam(30, 40); stage.zoom = 0.95
  const L = -2.5, R = 2.5
  const trayL = box(2.9, 0.1, 3.2, C.soft, 0.08), trayR = box(2.9, 0.1, 3.2, C.pale, 0.08)
  trayL.position.set(L, 0.05, 0.6); trayR.position.set(R, 0.05, 0.6)
  world.add(trayL, trayR)
  const N = 12, PICK = [2, 6, 9]
  const cards = Array.from({ length: N }, () => { const s = task(2.2, C.paper, 0.56); world.add(s); return s })
  const me = pawn()
  world.add(me)
  const buzz = Array.from({ length: 9 }, () => { const b = ball(0.11, C.indigo); b.castShadow = false; world.add(b); return b })
  const rest = Array.from({ length: N }, (_, i) => i).filter((i) => !PICK.includes(i))
  return (t) => {
    pop(trayR, back(k(t, 3.7, 0.5)))
    pop(trayL, back(k(t, 8.4, 0.5)))
    cards.forEach((s, i) => {
      const a = drop(k(t, 0.15 + i * 0.1, 0.45))
      const p = PICK.indexOf(i), r = rest.indexOf(i)
      const mv = p >= 0 ? io(k(t, 8.7 + p * 0.3, 0.7)) : io(k(t, 10.2 + r * 0.38, 0.7))
      const x = mix(0, p >= 0 ? L : R, mv)
      const y = mix(mix(7, 0.15 + i * 0.29, a), p >= 0 ? 0.25 : 0.24 + r * 0.2, mv) + Math.sin(mv * Math.PI) * 1.2
      const z = mix(0.6, p >= 0 ? -0.3 + p * 0.9 : 0.6, mv)
      s.visible = a > 0
      s.position.set(x, y, z)
      s.rotation.y = (rnd(i + 2) - 0.5) * 0.3 * (1 - mv)
      if (p >= 0) tint(s.userData.body, C.paper, C.gold, mv)
      else { tint(s.userData.body, C.paper, 0xeef0f7, mv); tint(s.userData.dot, C.indigo, C.pale, mv); s.scale.set(1, mix(1, 0.7, mv), 1) }
    })
    // thoughts buzzing round the head leave one by one as cards are parked
    const walk = io(k(t, 21.1, 1.6))
    me.position.set(mix(0, L, walk), Math.abs(Math.sin(t * 6)) * 0.1 * (walk > 0 && walk < 1 ? 1 : 0), mix(3.0, 2.3, walk))
    buzz.forEach((b, i) => {
      const gone = eo(k(t, 10.6 + i * 0.38, 0.5))
      const a = t * (2.2 + rnd(i) * 1.5) + i * 0.7
      b.position.set(me.position.x + Math.cos(a) * (0.55 + rnd(i + 1) * 0.3), 1.35 + Math.sin(a * 1.3 + i) * 0.3, me.position.z + Math.sin(a) * 0.5)
      b.position.lerp(V.set(R, 1.2, 0.6), gone)
      pop(b, back(k(t, 0.6 + i * 0.1, 0.3)) * (1 - gone))
    })
    stage.label('r', 'nie w tym tygodniu', V.set(R, 0, 2.75), eo(k(t, 4.4, 0.3)))
    stage.label('l', 'ten tydzień', V.set(L, 0, 2.75), eo(k(t, 8.9, 0.3)))
    let text = 'lista zadań', o = eo(k(t, 0.4, 0.3))
    if (t >= 3.6) { text = 'druga lista: <b>nie w tym tygodniu</b>'; o = eo(k(t, 3.6, 0.3)) }
    if (t >= 8.4) { text = 'wybierz <b>3</b> <em>★</em>'; o = eo(k(t, 8.4, 0.3)) }
    if (t >= 10) { text = 'resztę <b>odłóż</b>'; o = eo(k(t, 10, 0.3)) }
    if (t >= 15) { text = 'nie usuwasz — odkładasz'; o = eo(k(t, 15, 0.3)) }
    if (t >= 17.7) { text = 'głowa ma spokój'; o = eo(k(t, 17.7, 0.3)) }
    stage.chip(text, o)
  }
}

// 5 — A goal in one sentence: what, how much, by when
export function t5(stage) {
  const { world } = stage
  stage.cam(0, 42); stage.zoom = 0.95
  const cloud = Array.from({ length: 14 }, (_, i) => { const b = ball(0.42 + rnd(i) * 0.3, C.pale); world.add(b); return b })
  const goal = star(1.25)
  world.add(goal)
  const X = [-2.7, 0, 2.7], KEY = ['CO', 'ILE', 'DO KIEDY'], VAL = ['nowi klienci', '10', 'do 31 marca'], AT = [5.2, 5.76, 6.32], FILL = [10.1, 10.7, 11.6]
  const slots = X.map((x) => { const b = box(2.35, 0.5, 1.3, C.pale, 0.14); b.position.set(x, 0.25, 2.3); world.add(b); return b })
  const queue = [0, 1].map(() => { const s = star(0.5, C.grey); world.add(s); return s })
  return (t) => {
    // sharp = 1 when all three are filled; drops when number and date are missing
    const filled = FILL.map((f) => eo(k(t, f, 0.4)))
    const blink = Math.sin(clamp01((t - 13.3) / 3.6) * Math.PI)
    const sharp = eo(k(t, 11.7, 0.9)) * (1 - blink * 0.95)
    cloud.forEach((b, i) => {
      const a = (i / 14) * Math.PI * 2
      b.position.set(Math.cos(a) * (1.1 + rnd(i + 3) * 0.6) * (1 - sharp * 0.6), 2.3 + Math.sin(a * 2 + i) * 0.45 + Math.sin(t * 1.3 + i) * 0.08, -1.2 + Math.sin(a) * 0.6)
      pop(b, back(k(t, 0.1 + i * 0.05, 0.4)) * (1 - sharp))
    })
    goal.position.set(0, 2.5 + Math.sin(t * 1.5) * 0.08, -1.2)
    pop(goal, 1.25 * back(clamp01(sharp)))
    stage.face(goal, Math.sin(t * 1.2) * 0.35)
    slots.forEach((b, i) => {
      pop(b, back(k(t, AT[i], 0.45)))
      const f = filled[i] * (i === 0 ? 1 : 1 - blink)
      tint(b, C.pale, C.gold, f)
      b.position.y = 0.25 + Math.sin(k(t, FILL[i], 0.4) * Math.PI) * 0.3
      stage.label('k' + i, f > 0.5 ? VAL[i] : KEY[i], V.set(X[i], 0.7, 2.3), eo(k(t, AT[i] + 0.15, 0.25)))
    })
    queue.forEach((s, i) => {
      const a = back(k(t, 18.4 + i * 0.5, 0.5)), wait = io(k(t, 19.7 + i * 0.3, 0.8))
      s.position.set(mix(i ? 2.6 : -2.6, i ? 3.6 : 2.9, wait), mix(2.4, 0.6, wait), mix(-1.2, -2.6 - i * 0.2, wait))
      pop(s, a * mix(0.8, 0.42, wait))
      tint(s, C.soft, C.grey, wait)
      stage.face(s, 0.2)
    })
    let text = 'wzór na <b>cel</b>', o = eo(k(t, 0.4, 0.3))
    if (t >= 3) { text = '1 zdanie · <b>3</b> elementy'; o = eo(k(t, 3, 0.3)) }
    if (t >= 7.3) { text = '✗ „rozwinąć firmę”'; o = eo(k(t, 7.3, 0.3)) }
    if (t >= 9.3) { text = '✓ <b>10</b> klientów do <b>31 marca</b>'; o = eo(k(t, 9.3, 0.3)) }
    if (t >= 13) { text = 'bez liczby i daty = <b>życzenie</b>'; o = eo(k(t, 13, 0.3)) }
    if (t >= 18.2) { text = '<b>1</b> cel naraz'; o = eo(k(t, 18.2, 0.3)) }
    stage.chip(text, o)
  }
}

// 6 — Ten minutes on Friday
export function t6(stage) {
  const { world } = stage
  stage.cam(28, 38); stage.zoom = 0.78
  const A = week(stage, 1.2, 'a'), B = week(stage, 1.2, 'b')
  const D = [0, 2, 4]
  const mk = (w) => D.map((d) => { const g = starBlock(); g.position.set(dx(d), 0.42, w.z); w.g.add(g); return g })
  const a = mk(A), b = mk(B)
  const snag = box(0.6, 0.6, 0.6, C.grey, 0.12)
  A.g.add(snag)
  const me = pawn()
  B.g.add(me)
  // a laptop that closes
  const lap = new THREE.Group()
  const base = box(1.9, 0.12, 1.3, C.ink, 0.05), lid = new THREE.Group(), screen = box(1.9, 1.25, 0.1, C.ink, 0.05), glow = box(1.6, 0.95, 0.04, C.lilac, 0.02)
  screen.position.y = 0.62; glow.position.set(0, 0.62, 0.06)
  lid.position.set(0, 0.06, -0.62); lid.add(screen, glow)
  lap.add(base, lid); lap.position.set(0, 0.06, -2.4)
  world.add(lap)
  return (t) => {
    const slide = io(k(t, 10.5, 1.2))
    A.g.position.x = -slide * 15; B.g.position.x = 15 - slide * 15
    A.show(t, 0.1, 1 - slide); B.show(t, 0.1, slide)
    tint(A.tiles[4], C.pale, C.lilac, eo(k(t, 0.9, 0.4)))
    a.forEach((g, i) => {
      const done = i === 1 ? 0 : eo(k(t, 5.7 + i * 0.3, 0.3))
      tint(g.userData.b, C.soft, C.gold, done)
      if (i === 1) tint(g.userData.b, C.soft, C.pale, eo(k(t, 6.6, 0.4)))
      pop(g, back(k(t, 1.2 + i * 0.2, 0.4)) * (1 + (i === 1 ? Math.sin(t * 14) * 0.03 * k(t, 7.7, 0.3) * (1 - k(t, 10, 0.3)) : 0)))
    })
    const s = back(k(t, 7.8, 0.4))
    pop(snag, s)
    snag.position.set(dx(2), 1.05 + Math.abs(Math.sin(t * 4)) * 0.12, A.z)
    snag.rotation.y = t
    stage.label('snag', 'co zatrzymało?', V.set(dx(2) + A.g.position.x, 2.3, A.z), eo(k(t, 7.9, 0.3)) * (1 - k(t, 10.3, 0.3)))
    b.forEach((g, i) => {
      const y = drop(k(t, 11.3 + i * 0.3, 0.5))
      g.visible = y > 0
      g.position.y = mix(6, 0.42, y)
      tint(g.userData.b, C.soft, C.gold, i === 0 ? eo(k(t, 21.3, 0.4)) : 0)
    })
    lid.rotation.x = mix(-0.25, Math.PI / 2 - 0.02, io(k(t, 14.7, 0.9)))
    pop(lap, back(k(t, 12.9, 0.5)))
    tint(B.tiles[0], C.pale, C.lilac, eo(k(t, 16.1, 0.4)))
    const up = io(k(t, 20.3, 0.8))
    me.position.set(dx(0), mix(0.12, 0.7, up) + Math.sin(up * Math.PI) * 0.6, mix(B.z + 1.25, B.z, up) - 0.0)
    pop(me, back(k(t, 16.2, 0.5)))
    let text = 'piątek · <b>10 min</b>', o = eo(k(t, 0.4, 0.3))
    if (t >= 5.5) { text = '<b>1</b> Co zrobiłem?'; o = eo(k(t, 5.5, 0.3)) }
    if (t >= 7.7) { text = '<b>2</b> Co mnie zatrzymało?'; o = eo(k(t, 7.7, 0.3)) }
    if (t >= 10.5) { text = '<b>3</b> Jakie trzy na przyszły?'; o = eo(k(t, 10.5, 0.3)) }
    if (t >= 13.3) { text = 'zapisz i <b>zamknij</b>'; o = eo(k(t, 13.3, 0.3)) }
    if (t >= 16) { text = 'poniedziałek: od razu <em>★</em>'; o = eo(k(t, 16, 0.3)) }
    stage.chip(text, o)
  }
}

// 7 — Too big to start: cut a fifteen-minute first step
export function t7(stage) {
  const { world } = stage
  stage.cam(18, 36); stage.zoom = 1.0
  world.position.set(0, 0, 1.3)
  const steps = [0, 1, 2, 3, 4, 5].map((i) => { const d = disc(0.42, 0.1, C.pale); d.position.set(0, 0.05, 2.6 - i * 1.0); world.add(d); return d })
  const goal = star(1.0)
  world.add(goal)
  const me = pawn()
  world.add(me)
  const slices = [0, 1, 2, 3, 4].map(() => { const b = box(1.7, 1.7, 0.3, C.gold, 0.1); world.add(b); return b })
  return (t) => {
    const cut = io(k(t, 4.6, 1.0))
    const go = io(k(t, 20.0, 1.6)), go2 = io(k(t, 21.8, 1.4))
    const land = drop(k(t, 0.2, 0.6))
    slices.forEach((b, i) => {
      // whole block: slices packed together around z = 1.1; cut: spread along the road
      const packed = 1.1 + (2 - i) * 0.31, spread = 1.5 - i * 0.78
      let z = mix(packed, spread, cut), x = 0, y = mix(8, 0.85, land), s = 1
      if (i === 0) { x = mix(0, 2.6, go); s = 1 - go * 0.5; y -= go * 0.4 }
      if (i === 1) { x = mix(0, -2.6, go2); s = 1 - go2 * 0.5; y -= go2 * 0.4 }
      b.position.set(x, y, z)
      b.rotation.y = (i === 0 ? go : i === 1 ? -go2 : 0) * 1.2
      pop(b, s)
      tint(b, C.gold, i === 0 ? C.gold : C.soft, cut)
      b.visible = land > 0
    })
    const strain = t < 4.4 ? Math.abs(Math.sin(t * 5)) * 0.06 : 0
    const mz = mix(mix(2.6, 2.35 - strain, k(t, 1.0, 0.4)), mix(2.3, mix(1.6, 0.8, go2), go), cut)
    me.position.set(0, Math.abs(Math.sin(t * 6)) * 0.1 * (go > 0 && go2 < 1 ? 1 : 0), mz)
    me.rotation.x = -0.22 * (k(t, 1.0, 0.4) * (1 - k(t, 4.4, 0.3)))
    steps.forEach((d, i) => tint(d, C.pale, C.gold, k(-(mz - 2.6), i - 0.3, 0.4) * k(t, 20, 0.3)))
    goal.position.set(0, 1.7 + Math.sin(t * 1.5) * 0.1, -3.6)
    stage.face(goal, Math.sin(t * 1.2) * 0.3)
    stage.label('big', '✗ Przygotować ofertę', V.set(0, 2.6, 0.3), eo(k(t, 8.8, 0.3)) * (1 - k(t, 10.9, 0.3)))
    stage.label('one', 'Wypisać 5 punktów · 15 min', V.set(mix(0, 2.6, go), 2.3, 1.5), eo(k(t, 11.1, 0.3)) * (1 - k(t, 21.4, 0.4)))
    stage.label('q', 'od czego zacząć?', V.set(0, 1.9, mz), eo(k(t, 17.2, 0.3)) * (1 - k(t, 19.6, 0.3)))
    let text = 'odkładasz <b>3.</b> tydzień', o = eo(k(t, 0.4, 0.3))
    if (t >= 4.5) { text = 'podziel na <b>kroki</b>'; o = eo(k(t, 4.5, 0.3)) }
    if (t >= 6.7) { text = 'pierwszy: <b>15 min</b>'; o = eo(k(t, 6.7, 0.3)) }
    if (t >= 14.4) { text = 'to nie lenistwo'; o = eo(k(t, 14.4, 0.3)) }
    if (t >= 19.9) { text = '<b>15 min</b> i ruszyło'; o = eo(k(t, 19.9, 0.3)) }
    stage.chip(text, o)
  }
}

// 8 — One task a day: even a bad day counts
export function t8(stage) {
  const { world } = stage
  stage.cam(28, 38); stage.zoom = 0.78
  const w = week(stage)
  const rd = road(stage, 5)
  const blocks = [0, 1, 2, 3, 4].map(() => { const g = starBlock(0.95, 1.1); world.add(g); return g })
  const bonus = [0, 1, 2].map(() => { const s = task(0.95, C.paper, 0.4); world.add(s); return s })
  const other = pawn(C.grey)
  world.add(other)
  const busy = Array.from({ length: 20 }, () => { const s = task(0.8, C.paper, 0.36); world.add(s); return s })
  const DONE = [10.3, 16.0, 16.7, 17.4, 18.1]
  return (t) => {
    w.show(t)
    const done = (i) => eo(k(t, DONE[i], 0.35))
    rd.set(t, done(0) + done(1) + done(2) + done(3) + done(4))
    blocks.forEach((g, i) => {
      const a = drop(k(t, 5.0 + i * 0.55, 0.5))
      g.visible = a > 0
      g.position.set(dx(i), mix(6, 0.42, a), w.z - 0.3)
      tint(g.userData.b, C.soft, C.gold, done(i))
      pop(g, 1 + Math.sin(k(t, DONE[i], 0.4) * Math.PI) * 0.14)
    })
    bonus.forEach((s, i) => {
      const a = drop(k(t, 13.4 + i * 0.3, 0.45))
      s.visible = a > 0
      s.position.set(dx(0), mix(6, 0.3, a), w.z + 0.45 + i * 0.0)
      s.position.y += i * 0.28
      tint(s.userData.body, C.paper, 0xeef0f7, 1)
    })
    // someone else: twenty things a day, no step
    const o2 = back(k(t, 19.4, 0.5))
    pop(other, o2)
    other.position.set(-3.6, Math.abs(Math.sin(t * 8)) * 0.12, 4.3)
    busy.forEach((s, i) => {
      const a = drop(k(t, 19.6 + i * 0.13, 0.35))
      s.visible = a > 0
      s.position.set(-2.4 + (i % 4) * 0.95, mix(6, 0.14 + Math.floor(i / 4) * 0.26, a), 4.3)
    })
    stage.label('o', 'krok: 0', V.set(-3.6, 1.9, 4.3), eo(k(t, 22.1, 0.3)))
    let text = 'zasada <b>1</b> zadania', o = eo(k(t, 0.4, 0.3))
    if (t >= 4.8) { text = 'codziennie <b>1</b> <em>★</em>'; o = eo(k(t, 4.8, 0.3)) }
    if (t >= 10) { text = 'zrobione = dzień <b>zaliczony</b>'; o = eo(k(t, 10, 0.3)) }
    if (t >= 13.2) { text = 'reszta to premia'; o = eo(k(t, 13.2, 0.3)) }
    if (t >= 15.7) { text = '<b>5</b> dni = <b>5</b> kroków'; o = eo(k(t, 15.7, 0.3)) }
    if (t >= 19.3) { text = '<b>20</b> rzeczy dziennie, <b>0</b> kroków'; o = eo(k(t, 19.3, 0.3)) }
    stage.chip(text, o)
  }
}

// 9 — Obligations get one fixed window
export function t9(stage) {
  const { world } = stage
  stage.cam(28, 38); stage.zoom = 0.78
  const w = week(stage)
  const rd = road(stage)
  const TH = 3
  const NAMES = ['faktury', 'ZUS', 'urząd', 'papiery', 'pismo', 'przelew']
  const START = [[0, 0.4], [2, -0.4], [4, 0.3], [1, -0.3], [0, -0.5], [1, 0.5]]
  const IN = [0.4, 0.8, 1.2, 1.6, 12.6, 13.0], MOVE = [10.4, 10.9, 11.3, 11.8, 13.9, 14.3]
  const chores = NAMES.map(() => { const c = box(0.58, 0.58, 0.58, C.grey, 0.12); world.add(c); return c })
  const frame = box(1.3, 0.5, 2.14, C.indigo, 0.08)
  frame.material.transparent = true; frame.material.opacity = 0.3; frame.castShadow = false
  world.add(frame)
  const stars = [0, 1, 2].map(() => { const g = starBlock(); world.add(g); return g })
  return (t) => {
    w.show(t)
    rd.set(t, 0)
    tint(w.tiles[TH], C.pale, C.lilac, eo(k(t, 6.0, 0.5)))
    pop(frame, back(k(t, 6.2, 0.5)))
    frame.position.set(dx(TH), 0.37, w.z)
    chores.forEach((c, i) => {
      const a = drop(k(t, IN[i], 0.45)), mv = io(k(t, MOVE[i], 0.8))
      const [d, oz] = START[i]
      const slot = [[-0.3, -0.6], [0.3, -0.6], [-0.3, 0.05], [0.3, 0.05], [-0.3, 0.7], [0.3, 0.7]][i]
      c.visible = a > 0
      c.position.set(mix(dx(d), dx(TH) + slot[0], mv), mix(7, 0.42, a) + Math.sin(mv * Math.PI) * 1.3 + Math.abs(Math.sin(t * 5 + i)) * 0.12 * (1 - mv) * (a > 0.99 ? 1 : 0), mix(w.z + oz, w.z + slot[1], mv))
      c.rotation.y = (1 - mv) * (t + i)
      pop(c, mix(1, 0.85, mv))
      stage.label('c' + i, NAMES[i], V.set(c.position.x, 1.5, c.position.z), (i < 4 ? eo(k(t, IN[i] + 0.4, 0.3)) * (1 - k(t, 5.4, 0.4)) + eo(k(t, MOVE[i] - 0.3, 0.2)) * (1 - k(t, MOVE[i] + 0.9, 0.3)) : 0))
    })
    stars.forEach((g, i) => {
      const a = drop(k(t, 15.9 + i * 0.35, 0.5))
      g.visible = a > 0
      g.position.set(dx(i), mix(6, 0.42, a), w.z)
      tint(g.userData.b, C.soft, C.gold, i === 0 ? eo(k(t, 21.4, 0.5)) : 0)
      pop(g, 1 + (i === 0 ? Math.sin(k(t, 21.4, 0.5) * Math.PI) * 0.15 : 0))
    })
    let text = 'faktury, ZUS, klienci…', o = eo(k(t, 0.4, 0.3))
    if (t >= 5.9) { text = 'obowiązki: <b>stałe okno</b>'; o = eo(k(t, 5.9, 0.3)) }
    if (t >= 9) { text = 'np. <b>czwartek</b> po południu'; o = eo(k(t, 9, 0.3)) }
    if (t >= 12.5) { text = 'wpadło? czeka do <b>czwartku</b>'; o = eo(k(t, 12.5, 0.3)) }
    if (t >= 15.8) { text = '<em>★★★</em> wcześniej w tygodniu'; o = eo(k(t, 15.8, 0.3)) }
    if (t >= 20.5) { text = 'poniedziałek rano = <em>★</em>'; o = eo(k(t, 20.5, 0.3)) }
    stage.chip(text, o)
  }
}

// 10 — Three signs you are working on the wrong goal
export function t10(stage) {
  const { world } = stage
  stage.cam(0, 42); stage.zoom = 0.95
  const old = star(1.15), fresh = star(1.15)
  world.add(old, fresh)
  const me = pawn()
  world.add(me)
  const X = [-2.4, 0, 2.4], AT = [5.3, 9.9, 14.2]
  const lamps = X.map((x) => { const g = new THREE.Group(); const p = disc(0.55, 0.3, C.pale); const l = ball(0.42, C.pale); l.position.y = 0.5; p.position.y = 0.15; g.add(p, l); g.position.set(x, 0, 2.4); g.userData = { l }; world.add(g); return g })
  const slots = [0, 1, 2].map((i) => { const s = task(1.6, C.pale, 0.5); s.position.set((i - 1) * 1.9, 0.14, 0.4); world.add(s); return s })
  const cal = Array.from({ length: 14 }, (_, i) => { const b = box(0.6, 0.1, 0.5, C.pale, 0.04); b.position.set((i % 7 - 3) * 0.72, 0.05, 0.1 + Math.floor(i / 7) * 0.62); world.add(b); return b })
  return (t) => {
    const sw = io(k(t, 18.3, 1.4))
    const relief = Math.sin(clamp01((t - 15.1) / 2.2) * Math.PI)
    old.position.set(mix(0, -3.3, sw), 2.6 + Math.sin(t * 1.5) * 0.08, mix(-1.6, -2.6, sw))
    pop(old, 1.15 * back(k(t, 0.2, 0.6)) * (1 - relief * 0.95) * mix(1, 0.4, sw))
    tint(old, C.gold, C.grey, Math.max(eo(k(t, 9.9, 3)) * 0.6, sw))
    stage.face(old, Math.sin(t * 1.2) * 0.3)
    fresh.position.set(0, 2.6 + Math.sin(t * 1.5) * 0.08, -1.6)
    pop(fresh, 1.15 * back(k(t, 19.5, 0.6)))
    stage.face(fresh, Math.sin(t * 1.2 + 1) * 0.3)
    const walk = io(k(t, 21.6, 2.2))
    me.position.set(0, Math.abs(Math.sin(relief * Math.PI * 2)) * 0.5 + Math.abs(Math.sin(t * 6)) * 0.1 * (walk > 0 && walk < 1 ? 1 : 0), mix(3.9, 1.4, walk))
    lamps.forEach((g, i) => {
      pop(g, back(k(t, 0.6 + i * 0.15, 0.4)))
      const on = eo(k(t, AT[i] + (i === 0 ? 2.6 : i === 1 ? 2.6 : 1.6), 0.3)) * (1 - eo(k(t, 19.6 + i * 0.15, 0.4)))
      tint(g.userData.l, C.pale, C.red, on)
      pop(g.userData.l, 1 + on * 0.15 + Math.sin(t * 8) * 0.04 * on)
    })
    // sign 1: three empty task slots
    slots.forEach((s, i) => { pop(s, back(k(t, 5.5 + i * 0.25, 0.4)) * (1 - eo(k(t, 9.4, 0.4)))); stage.label('s' + i, '?', V.set((i - 1) * 1.9, 0.6, 0.4), eo(k(t, 6.3 + i * 0.25, 0.25)) * (1 - k(t, 9.2, 0.3))) })
    // sign 2: two empty weeks
    cal.forEach((b, i) => { pop(b, back(k(t, 10.0 + i * 0.07, 0.3)) * (1 - eo(k(t, 13.8, 0.4)))) })
    let text = 'zły cel? <b>3</b> sygnały', o = eo(k(t, 0.4, 0.3))
    if (t >= 5.2) { text = '<b>1</b> nie znasz trzech zadań'; o = eo(k(t, 5.2, 0.3)) }
    if (t >= 9.9) { text = '<b>2</b> dwa tygodnie: zero'; o = eo(k(t, 9.9, 0.3)) }
    if (t >= 14.2) { text = '<b>3</b> zniknąłby — ulga'; o = eo(k(t, 14.2, 0.3)) }
    if (t >= 18.1) { text = '2 z 3: <b>zmień cel</b>'; o = eo(k(t, 18.1, 0.3)) }
    stage.chip(text, o)
  }
}
