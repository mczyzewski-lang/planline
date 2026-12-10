// 1 — Sailors watched one star, not the waves. The sea is made of tasks.
import { THREE, C, k, eo, io, back, mix, rnd, tint, task, star, ball, mat } from './core.js'

function boat(hullColor, sailColor) {
  const g = new THREE.Group()
  const s = new THREE.Shape()
  s.moveTo(1.05, 0); s.quadraticCurveTo(0.5, 0.5, -0.8, 0.42); s.lineTo(-0.8, -0.42); s.quadraticCurveTo(0.5, -0.5, 1.05, 0)
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }), mat(hullColor))
  hull.rotation.x = -Math.PI / 2
  hull.castShadow = true
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 10), mat(hullColor))
  mast.position.set(0.05, 1.25, 0)
  const tri = new THREE.Shape()
  tri.moveTo(0, 0); tri.lineTo(0, 1.5); tri.lineTo(-0.95, 0); tri.closePath()
  const sail = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false }), mat(sailColor))
  sail.position.set(-0.03, 0.6, -0.025)
  sail.castShadow = true
  g.add(hull, mast, sail)
  g.userData = { hull, sail }
  return g
}

export default function (stage) {
  const { world } = stage
  stage.cam(45, 36)
  stage.zoom = 0.86

  const sea = []
  for (let i = -2; i <= 2; i++) for (let j = -5; j <= 5; j++) {
    const x = i * 3.0 + (j % 2 ? 0.75 : -0.75), z = j * 1.22
    const r = Math.hypot(x * 0.8, z * 0.8)
    if (r > 6.1) continue
    const s = task(2.55, C.paper, 0.86)
    s.userData.at = { x, z, edge: 1 - Math.pow(r / 6.1, 4), n: sea.length }
    world.add(s)
    sea.push(s)
  }
  const wave = (x, z, t, amp) => amp * (Math.sin(x * 0.75 + t * 1.9) * 0.5 + Math.sin(z * 0.6 - t * 1.3 + x * 0.2) * 0.38)

  const far = new THREE.Vector3(-1, 0, -1).normalize()
  const north = star(0.95)
  north.position.set(-2.3, 3.0, -2.3)
  world.add(north)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.035, 8, 64), mat(C.gold))
  north.add(halo)

  const me = boat(C.ink, C.indigo)
  world.add(me)
  const others = [0, 1, 2].map((i) => { const b = boat(C.grey, C.pale); world.add(b); return b })
  const spots = [[3.2, 1.8], [-3.4, 2.4], [1.2, 4.3]]

  const dots = Array.from({ length: 9 }, () => { const d = ball(0.085, C.gold); d.castShadow = false; world.add(d); return d })

  const p = new THREE.Vector3(), q = new THREE.Vector3()
  return (t) => {
    const amp = mix(mix(0.55, 1.05, io(k(t, 6.6, 1.2))), 0.4, io(k(t, 17.3, 1.5)))
    const flash = Math.sin(k(t, 4.5, 2) * Math.PI)
    const dull = eo(k(t, 17.4, 1.2))
    sea.forEach((s) => {
      const { x, z, edge, n } = s.userData.at
      const y = wave(x, z, t, amp)
      const inn = back(k(t, rnd(n) * 0.5 - 0.2, 0.6))
      s.position.set(x, y + 0.2, z)
      s.rotation.z = Math.cos(x * 0.75 + t * 1.9) * 0.2 * amp
      s.rotation.x = Math.cos(z * 0.6 - t * 1.3) * 0.12 * amp
      s.scale.setScalar(Math.max(0.001, edge * inn))
      tint(s.userData.body, C.paper, C.pale, dull * 0.8)
      tint(s.userData.dot, C.indigo, C.grey, dull)
      s.userData.dot.scale.setScalar(1 + flash * 0.9 * (0.5 + 0.5 * Math.sin(t * 9 + n)))
      s.userData.line.material.opacity = mix(0.55, 0.2, dull)
    })

    // the star
    const sIn = back(k(t, 2.3, 0.8))
    const pulse = 1 + Math.sin(k(t, 9.7, 1.6) * Math.PI) * 0.45 + eo(k(t, 15.3, 1)) * 0.15
    north.scale.setScalar(0.95 * sIn * pulse)
    stage.face(north, Math.sin(t * 1.1) * 0.35)
    north.position.y = 3.0 + Math.sin(t * 1.4) * 0.12
    halo.scale.setScalar(1 + ((t * 0.5) % 1) * 0.6)
    halo.material.opacity = 1 - ((t * 0.5) % 1)
    halo.material.transparent = true
    halo.visible = t > 9.7

    // my boat: drifts, wonders, then turns to the star and sails
    const go = io(k(t, 15.3, 1.3))
    const sail = io(k(t, 15.9, 7))
    const drift = 1 - go
    const wobble = Math.sin(t * 0.9) * 0.9 * drift + Math.sin(k(t, 12, 3) * Math.PI * 3) * 0.7 * drift
    p.set(1.3, 0, 1.6).addScaledVector(far, sail * 3.1)
    p.x += Math.sin(t * 0.6) * 0.35 * drift
    p.y = wave(p.x, p.z, t, amp) + 0.45
    me.position.copy(p)
    me.scale.setScalar(1.35)
    me.rotation.set(Math.cos(p.z * 0.6 - t * 1.3) * 0.14 * amp, mix(0.3 + wobble, Math.atan2(-far.z, far.x), go), Math.cos(p.x * 0.75 + t * 1.9) * 0.18 * amp)

    // dotted course to the star
    q.copy(north.position).sub(p)
    dots.forEach((d, i) => {
      const f = (i + 1) / (dots.length + 1.5)
      d.position.copy(p).addScaledVector(q, f).add(new THREE.Vector3(0, 0.6 * (1 - f), 0))
      d.scale.setScalar(back(k(t, 9.9 + i * 0.12, 0.35)) * (f > sail * 0.2 ? 1 : 0.001))
    })

    // everyone else fights the waves
    others.forEach((b, i) => {
      const [x, z] = spots[i]
      const a = back(k(t, 19.9 + i * 0.25, 0.6))
      b.scale.setScalar(Math.max(0.001, a * 1.05))
      b.position.set(x + Math.sin(t * 1.7 + i * 2) * 0.3, wave(x, z, t, amp) + 0.42, z + Math.cos(t * 1.3 + i) * 0.3)
      b.rotation.set(Math.sin(t * 2.2 + i) * 0.22, t * (i % 2 ? -1.5 : 1.2) + i * 2, Math.cos(t * 2.6 + i) * 0.22)
    })
  }
}
