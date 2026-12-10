// 3 — Forty tasks, three questions, three stars.
import { THREE, C, k, eo, io, back, mix, rnd, drop, tint, task, star, box } from './core.js'

export default function (stage) {
  const { world } = stage
  stage.cam(45, 40)
  stage.zoom = 0.93

  const WIN = [8, 22, 35], FOURTH = 17
  const rank = (i) => (WIN.includes(i) ? 0 : i === FOURTH ? 0.01 : 0.05 + rnd(i + 3) * 0.95)
  const order = Array.from({ length: 40 }, (_, i) => i).sort((x, y) => rank(x) - rank(y))
  const level = Array(40).fill(0) // how many questions it passes
  order.forEach((i, n) => { level[i] = n < 3 ? 3 : n < 7 ? 2 : n < 15 ? 1 : 0 })

  const tasks = []
  for (let i = 0; i < 40; i++) {
    const col = i % 5, row = Math.floor(i / 5)
    const s = task(1.55, C.paper, 0.56)
    const st = star(0.34)
    st.position.y = 0.75
    s.add(st)
    s.userData.at = { x: (col - 2) * 1.8, z: (row - 3.5) * 0.78, st }
    world.add(s)
    tasks.push(s)
  }
  const scan = box(0.16, 1.3, 7.2, C.indigo, 0.07)
  scan.material.transparent = true
  scan.material.opacity = 0.5
  scan.castShadow = false
  world.add(scan)

  const PASS = [6.75, 8.35, 10.05]
  const Q = ['<b>1</b> Przybliża do celu?', '<b>2</b> Da duży efekt?', '<b>3</b> Nie może czekać?']
  const home = [new THREE.Vector3(0, 0, -2.4), new THREE.Vector3(0, 0, -0.8), new THREE.Vector3(0, 0, 0.8)]

  return (t) => {
    // scanner position for each pass
    let sx = -99
    PASS.forEach((p) => { const f = k(t, p, 1.25); if (f > 0 && f < 1) sx = mix(-5.6, 5.6, f) })
    scan.position.set(sx, 0.75, 0)
    scan.visible = sx > -50

    const starred = eo(k(t, 11.6, 0.6))
    const rest = eo(k(t, 13.7, 0.7))
    const gather = io(k(t, 15.0, 1.0))
    const four = back(k(t, 17.5, 0.5)) * (1 - io(k(t, 18.6, 0.5)))
    const shake = Math.sin(k(t, 18.4, 0.5) * Math.PI) * Math.sin(t * 50) * 0.08

    tasks.forEach((s, i) => {
      const { x, z, st } = s.userData.at
      const land = drop(k(t, 0.05 + rnd(i) * 0.9, 0.7))
      // out = how many passes have knocked it out (0..1)
      let out = 0
      PASS.forEach((p, n) => { if (level[i] <= n) out = Math.max(out, eo(k(t, p + ((x + 5.6) / 11.2) * 1.25, 0.35))) })
      const w = WIN.indexOf(i)
      let y = mix(7, 0.14, land), px = x, pz = z, sc = 1, gold = 0
      if (w >= 0) {
        gold = starred
        y += starred * 0.9 + Math.sin(t * 2 + w) * 0.06 * starred
        px = mix(x, home[w].x, gather); pz = mix(z, home[w].z, gather)
        sc = 1 + starred * 0.25 + gather * 0.35
      } else {
        sc = mix(1, 0.86, out)
        y -= out * 0.02
        if (i === FOURTH) { gold = four; y += four * 0.9; px = mix(x, 0, four) + shake; pz = mix(z, 2.4, four); sc = mix(sc, 1.2, four) }
        else if (gather > 0) { // make room in the middle
          const d = Math.hypot(x, z * 0.8)
          const push = gather * Math.max(0, 1 - d / 3.6) * 1.6
          px += Math.sign(x || (i % 2 ? 1 : -1)) * push * 1.6
        }
      }
      s.position.set(px, y, pz)
      s.scale.set(sc, sc * mix(1, 0.45, out * (1 - gold)), sc)
      s.visible = land > 0
      const fade = out * mix(0.75, 1, rest) * (1 - gold)
      tint(s.userData.body, C.paper, 0xeef0f7, fade)
      if (gold > 0) tint(s.userData.body, C.paper, C.gold, gold)
      tint(s.userData.dot, C.indigo, C.pale, fade)
      if (gold > 0) tint(s.userData.dot, C.indigo, C.ink, gold)
      s.userData.line.material.opacity = mix(0.55, 0.1, fade)
      st.scale.setScalar(Math.max(0.001, 0.34 * back(k(t, 12.6 + Math.max(0, w) * 0.15, 0.45)) * (w >= 0 ? 1 : i === FOURTH ? four : 0)))
      st.rotation.y = Math.PI / 4 + Math.sin(t * 1.5 + i) * 0.4
    })

    // chips
    let text = '<b>40</b> zadań', o = eo(k(t, 0.3, 0.4)) * (1 - k(t, 4.3, 0.3))
    if (t >= 4.5) { text = '<b>3</b> pytania'; o = eo(k(t, 4.56, 0.3)) }
    PASS.forEach((p, n) => { if (t >= p) { text = Q[n]; o = eo(k(t, p, 0.25)) } })
    if (t >= 11.5) { text = '3 × tak = <em>★</em>'; o = eo(k(t, 11.5, 0.3)) }
    if (t >= 14.9) { text = 'max <b>3</b> <em>★</em> na tydzień'; o = eo(k(t, 14.9, 0.3)) }
    if (t >= 17.5) { text = '<b>4</b> <em>★</em>? Jeszcze nie wybrałeś'; o = eo(k(t, 17.5, 0.3)) }
    stage.chip(text, o)
  }
}
