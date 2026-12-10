// 2 — Five goals pull in five directions. Pick the one that makes the rest easier.
import { THREE, C, k, eo, io, back, mix, tint, star, ball, rope, mat } from './core.js'

export default function (stage) {
  const { world } = stage
  stage.cam(0, 52)
  stage.zoom = 1.18

  const R = 3.1
  const me = ball(0.6, C.ink)
  world.add(me)
  const goals = [0, 1, 2, 3, 4].map((i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
    const s = star(0.72, C.soft)
    const r = rope(C.ink, 0.04)
    world.add(s, r)
    return { s, r, a, dir: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) }
  })
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 10, 60), mat(C.indigo))
  ring.rotation.x = -Math.PI / 2
  world.add(ring)

  const hops = [2, 3, 4, 1, 2, 3, 4, 1, 0]
  const queue = [-2.1, -0.7, 0.7, 2.1]
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()

  return (t) => {
    const none = eo(k(t, 2.1, 0.6))
    const tug = io(k(t, 3.6, 0.5)) * (1 - io(k(t, 7.2, 0.6)))
    const chosen = eo(k(t, 17.2, 0.7))
    const wait = io(k(t, 18.7, 1.1))
    const easier = eo(k(t, 14.9, 0.6)), needless = eo(k(t, 16.1, 0.6))

    // me: pulled everywhere → stuck; then free
    c.set(0, 0, 0)
    goals.forEach((g, i) => c.addScaledVector(g.dir, Math.sin(t * 7 + i * 1.9) * 0.16 * tug))
    const roll = io(k(t, 17.6, 3.2))
    me.position.set(c.x, 0.6, c.z - roll * 1.5)
    me.rotation.x = -roll * 3

    goals.forEach((g, i) => {
      const pop = back(k(t, 0.1 + i * 0.3, 0.5))
      const pull = Math.sin(t * 7 + i * 1.9) * 0.3 * tug + tug * 0.25
      let scale = 0.72, y = 1.0
      a.copy(g.dir).multiplyScalar(R + pull)
      if (i === 0) {
        scale = mix(0.72, 1.3, chosen)
        y = mix(1.0, 1.4, chosen) + Math.sin(t * 1.6) * 0.1 * chosen
        a.z -= chosen * 0.1
        tint(g.s, C.soft, C.grey, none * (1 - chosen))
        if (chosen > 0) tint(g.s, C.grey, C.gold, chosen)
      } else {
        scale *= mix(1, i < 3 ? 0.7 : 0.45, i < 3 ? easier : needless)
        scale = mix(scale, 0.42, wait)
        a.lerp(b.set(queue[i - 1], 0, 3.0), wait)
        y = mix(1.0, 0.5, wait)
        tint(g.s, C.soft, C.grey, none)
      }
      g.s.position.set(a.x, y, a.z)
      g.s.scale.setScalar(Math.max(0.001, scale * pop))
      stage.face(g.s, Math.sin(t * 1.3 + i) * 0.25)
      // rope
      const taut = pop * (i === 0 ? 1 : 1 - eo(k(t, 17.3, 0.4)))
      b.copy(me.position)
      c.set(a.x, y, a.z)
      g.r.userData.set(b, c, taut)
    })

    // the question goes round and lands on one
    const h = (t - 7.4) / 0.52
    const idx = hops[Math.min(hops.length - 1, Math.max(0, Math.floor(h)))]
    const on = back(k(t, 7.4, 0.4)) * (1 - eo(k(t, 17.2, 0.5)))
    const g = goals[idx]
    ring.position.set(g.dir.x * R, 0.08, g.dir.z * R)
    ring.scale.setScalar(Math.max(0.001, on * (1 + Math.sin(Math.min(1, h - Math.floor(h)) * Math.PI) * 0.12)))
  }
}
