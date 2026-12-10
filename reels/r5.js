// 5 — A good week is three stars done, not fifty ticks.
import { THREE, C, k, eo, io, back, mix, rnd, drop, tint, task, star, box, disc, pawn } from './core.js'

export default function (stage) {
  const { world } = stage
  stage.cam(28, 38)
  stage.zoom = 0.78

  const DAYS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd']
  const dx = (d) => (d - 3) * 1.32
  const days = DAYS.map((_, d) => { const b = box(1.16, 0.12, 2.0, C.pale, 0.06); b.position.set(dx(d), 0.06, 1.2); world.add(b); return b })

  // fifty small ticks
  const counts = [7, 8, 7, 7, 8, 7, 6]
  const ticks = []
  counts.forEach((n, d) => { for (let i = 0; i < n; i++) { const s = task(0.98, C.paper, 0.44); s.userData.at = { d, i, n: ticks.length }; world.add(s); ticks.push(s) } })

  // three stars of the week
  const big = [0, 2, 4].map((d) => {
    const g = new THREE.Group()
    const b = box(1.02, 0.55, 1.5, C.soft, 0.16)
    const s = star(0.4, C.ink)
    s.rotation.x = -Math.PI / 2
    s.position.y = 0.34
    s.scale.set(0.4, 0.4, 0.15)
    g.add(b, s)
    g.userData = { b, d }
    world.add(g)
    return g
  })

  // the goal and the way to it, behind the week
  const zr = -2.6
  const goal = star(0.85)
  world.add(goal)
  const me = pawn()
  world.add(me)
  const stones = [0, 1, 2, 3].map((i) => { const d = disc(0.36, 0.1, C.pale); d.position.set(-3.6 + i * 1.65, 0.05, zr); world.add(d); return d })

  const v = new THREE.Vector3()
  return (t) => {
    const simpler = eo(k(t, 9.4, 0.8)) * (1 - io(k(t, 18.0, 0.6)))
    const scatter = io(k(t, 15.1, 1.2)) * (1 - io(k(t, 17.6, 0.6)))
    const bye = eo(k(t, 21.6, 1.0))
    const done = (i) => eo(k(t, 12.6 + i * 0.3, 0.3)) * (1 - eo(k(t, 17.0 + i * 0.12, 0.3))) + eo(k(t, 21.9 + i * 0.2, 0.3))

    days.forEach((b, d) => { b.scale.setScalar(Math.max(0.001, back(k(t, 0.1 + d * 0.2, 0.45)))) ; stage.label('d' + d, '· ' + DAYS[d], v.set(dx(d), 0, 2.75), eo(k(t, 0.3 + d * 0.2, 0.3))) })

    ticks.forEach((s) => {
      const { d, i, n } = s.userData.at
      const a = drop(k(t, 4.25 + n * 0.068, 0.4))
      const h = mix(0.3, 0.07, simpler)
      const fx = (rnd(n) - 0.5) * 9, fz = 2.0 + rnd(n + 9) * 1.8
      s.visible = a > 0
      s.position.set(dx(d) + fx * scatter, mix(7, 0.26 + i * h, a) * (1 - scatter * 0.9) + 0.14 * scatter, 1.2 + fz * scatter)
      s.rotation.y = (rnd(n + 5) - 0.5) * 0.25 + scatter * rnd(n) * 4
      s.scale.set(1, mix(1, 0.3, simpler), 1).multiplyScalar(Math.max(0.001, 1 - bye))
      tint(s.userData.body, C.paper, 0xeef0f7, simpler)
      tint(s.userData.dot, C.indigo, C.pale, simpler)
      s.userData.line.material.opacity = mix(0.55, 0.12, simpler)
    })

    big.forEach((g, i) => {
      const a = drop(k(t, 11.05 + i * 0.22, 0.5))
      g.visible = a > 0
      g.position.set(dx(g.userData.d), mix(7, 0.42 + 0.6 * (1 - simpler) * (1 - bye), a), 1.2)
      const q = done(i)
      tint(g.userData.b, C.soft, C.gold, q)
      if (t > 16.9 && t < 21.9) tint(g.userData.b, C.pale, C.gold, q)
      g.scale.setScalar(1 + Math.sin(clampPulse(t, 12.6 + i * 0.3)) * 0.12)
    })

    // progress towards the goal = stars done
    const prog = done(0) + done(1) + done(2)
    const x = -3.6 + prog * 1.65
    me.position.set(x, Math.abs(Math.sin(prog * Math.PI)) * 0.5 + Math.abs(Math.sin(t * 7)) * 0.1 * k(t, 4.3, 0.3) * (1 - k(t, 8.6, 0.3)), zr)
    stones.forEach((s, i) => tint(s, C.pale, C.gold, k(prog, i - 0.4, 0.4)))
    goal.position.set(3.05, 1.7 + Math.sin(t * 1.5) * 0.1, zr - 0.9)
    goal.scale.setScalar(0.85 * (1 + k(prog, 2.6, 0.4) * 0.3))
    stage.face(goal, Math.sin(t * 1.2) * 0.3)

    let text = '', o = 0
    if (t >= 4.2) { text = `✓ <b>${Math.min(50, Math.max(0, Math.floor((t - 4.25) / 0.068)))}</b>`; o = eo(k(t, 4.2, 0.3)) * (1 - k(t, 9.3, 0.3)) }
    if (t >= 11) { text = '<b>3</b> <em>★</em> na tydzień'; o = eo(k(t, 11, 0.3)) }
    if (t >= 13.4) { text = '<em>★★★</em> dobry tydzień'; o = eo(k(t, 13.4, 0.3)) }
    if (t >= 16.9) { text = '☆☆☆ zły tydzień · ✓ <b>50</b>'; o = eo(k(t, 16.9, 0.3)) }
    if (t >= 21.6) { text = 'licz <em>★</em>, nie zadania'; o = eo(k(t, 21.6, 0.3)) }
    stage.chip(text, o)
  }
}
const clampPulse = (t, at) => Math.min(1, Math.max(0, (t - at) / 0.4)) * Math.PI
