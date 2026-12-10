// 4 — The task that moves the goal is the hardest to start. Start the day with the star.
import { THREE, C, k, eo, io, back, mix, drop, tint, task, star, box, disc, pawn } from './core.js'

export default function (stage) {
  const { world } = stage
  stage.cam(18, 36)
  stage.zoom = 1.0
  world.position.set(0, 0, 1.3)

  // the road to the goal
  const steps = [0, 1, 2, 3, 4, 5].map((i) => { const d = disc(0.42, 0.1, C.pale); d.position.set(0, 0.05, 2.6 - i * 1.0); world.add(d); return d })
  const goal = star(1.0)
  goal.position.set(0, 1.7, -3.6)
  world.add(goal)

  const me = pawn()
  world.add(me)

  // the heavy one
  const heavy = new THREE.Group()
  const block = box(1.7, 1.7, 1.7, C.gold, 0.2)
  const mark = star(0.5, C.ink)
  mark.position.set(0, 0, 0.9)
  mark.scale.set(0.5, 0.5, 0.2)
  heavy.add(block, mark)
  world.add(heavy)

  // the pleasant ones
  const toys = [[-2.7, 2.3], [-3.3, 0.6], [2.9, 1.9]].map(([x, z], i) => { const c = box(0.75, 0.75, 0.75, i ? C.lilac : C.indigo, 0.14); c.userData.at = { x, z }; world.add(c); return c })

  // busywork pile
  const pile = Array.from({ length: 7 }, (_, i) => { const s = task(1.3, C.paper, 0.5); world.add(s); return s })

  const p = new THREE.Vector3(), v = new THREE.Vector3()
  return (t) => {
    const first = io(k(t, 17.7, 1.0)) // decision: star first
    const push = io(k(t, 18.9, 3.6)) // the block finally moves
    const hz = mix(1.15, -1.9, push)

    // pile of small done tasks (0–3.4 s), then it fades into the background
    pile.forEach((s, i) => {
      const a = drop(k(t, 0.25 + i * 0.36, 0.5))
      const gone = eo(k(t, 3.7, 0.5))
      s.position.set(2.9, mix(6, 0.14 + i * 0.28, a), 0.2)
      s.rotation.y = (i % 2 ? 0.12 : -0.1)
      s.scale.setScalar(Math.max(0.001, 1 - gone))
      s.visible = a > 0
      tint(s.userData.dot, C.pale, C.indigo, k(t, 0.25 + i * 0.36 + 0.45, 0.15))
    })

    // heavy block lands on the road
    const land = drop(k(t, 3.85, 0.6))
    const strain = Math.sin(k(t, 5.2, 2.2) * Math.PI * 3) * 0.035 * (t < 7.5 ? 1 : 0)
    heavy.visible = land > 0
    heavy.position.set(0, mix(8, 0.85, land), hz)
    heavy.scale.set(1 + strain, 1 - strain, 1 - strain)
    heavy.rotation.x = -Math.sin(k(t, 18.9, 0.8) * Math.PI) * 0.12

    // toys: spin, multiply at nine, go to sleep once the star goes first
    toys.forEach((c, i) => {
      const a = back(k(t, i === 0 ? 7.7 : 15.2 + i * 0.3, 0.5))
      const sleep = eo(k(t, 20.3 + i * 0.15, 0.6))
      const hop = Math.abs(Math.sin(t * 4 + i)) * 0.35 * (1 - sleep)
      c.position.set(c.userData.at.x, 0.38 + hop, c.userData.at.z)
      c.rotation.y = t * 2.5 * (1 - sleep) + i
      c.scale.setScalar(Math.max(0.001, a * mix(1, 0.7, sleep)))
      tint(c, i ? C.lilac : C.indigo, C.pale, sleep)
    })

    // me
    const toToy = io(k(t, 8.4, 1.2)) * (1 - first)
    const orbit = t * 2.2
    p.set(0, 0, 2.6) // start of the road
    if (t > 3.85) p.z = mix(2.6, 2.35, eo(k(t, 4.6, 0.5))) // leans on the block
    v.set(toys[0].userData.at.x + Math.cos(orbit) * 1.05, 0, toys[0].userData.at.z + Math.sin(orbit) * 0.8)
    p.lerp(v, toToy)
    p.z = mix(p.z, hz + 1.25, first * (1 - toToy))
    const bob = Math.abs(Math.sin(t * 6)) * 0.14 * (t < 3.4 || toToy > 0.5 ? 1 : 0) + Math.abs(Math.sin(t * 5)) * 0.1 * (push > 0 && push < 1 ? 1 : 0)
    me.position.set(p.x, bob, p.z)
    me.rotation.x = -0.22 * (k(t, 4.6, 0.4) * (1 - k(t, 7.6, 0.4)) + k(t, 18.6, 0.4) * (1 - k(t, 22.4, 0.4)))

    steps.forEach((d, i) => { tint(d, C.pale, C.gold, k(-(hz + 1.25), -d.position.z - 0.2, 0.4) * first) })
    stage.face(goal, Math.sin(t * 1.2) * 0.3)
    goal.position.y = 1.7 + Math.sin(t * 1.5) * 0.1
    goal.scale.setScalar(1.0 * (1 + eo(k(t, 21.8, 0.6)) * 0.25))

    stage.label('toy', 'Poprawić logo', v.set(toys[0].userData.at.x, 1.9, toys[0].userData.at.z), eo(k(t, 10.6, 0.3)) * (1 - k(t, 20.3, 0.4)))
    stage.label('heavy', 'Telefon do klienta', v.set(0, 2.45, hz), eo(k(t, 12.9, 0.3)))
    let text = 'cel: <b>stoi</b>', o = eo(k(t, 2.3, 0.3)) * (1 - k(t, 3.7, 0.3))
    if (t >= 15.1) { text = '<b>9:00</b>'; o = eo(k(t, 15.1, 0.3)) }
    if (t >= 17.6) { text = '<b>9:00</b> → najpierw <em>★</em>'; o = 1 }
    stage.chip(text, o)
  }
}
