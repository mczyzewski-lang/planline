import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export { THREE }
export const C = { ink: 0x1b1d4d, gold: 0xffc21a, soft: 0xffe7a3, indigo: 0x5b5bf0, lilac: 0xc9cbff, paper: 0xf4f5fb, pale: 0xe6e8f2, grey: 0xc3c6d8, red: 0xff5d5d }

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const k = (t, a, d = 0.5) => clamp((t - a) / d)
export const eo = (x) => 1 - Math.pow(1 - x, 3)
export const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const back = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2)
export const mix = (a, b, x) => a + (b - a) * x
export const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
// drop from above with a small bounce: returns height offset 0..1 → 1 = landed
export const drop = (x) => (x < 0.7 ? eo(x / 0.7) : 1 - Math.sin(((x - 0.7) / 0.3) * Math.PI) * 0.06)

const colA = new THREE.Color(), colB = new THREE.Color()
export const tint = (mesh, from, to, x) => { mesh.material.color.copy(colA.set(from)).lerp(colB.set(to), clamp(x)) }

export const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0 })
const shade = (m) => { m.castShadow = true; m.receiveShadow = true; return m }

export function box(w, h, d, color, r = 0.12) {
  return shade(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, h / 2, d / 2, w / 2)), mat(color)))
}
export function ball(r, color) { return shade(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), mat(color))) }
export function disc(r, h, color) { return shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), mat(color))) }

// A task: a white card with a checkbox dot and a line of "text"
export function task(w = 2.2, color = C.paper, d = 0.7) {
  const g = new THREE.Group()
  const body = box(w, 0.26, d, color, 0.11)
  const dot = disc(d * 0.2, 0.06, C.indigo)
  dot.position.set(-w / 2 + d * 0.5, 0.15, 0)
  const line = box(w - d * 1.5, 0.05, d * 0.17, C.ink, 0.02)
  line.position.set(d * 0.32, 0.14, 0)
  line.material.transparent = true
  line.material.opacity = 0.55
  g.add(body, dot, line)
  g.userData = { body, dot, line }
  return g
}

const starGeo = {}
export function star(R = 1, color = C.gold) {
  if (!starGeo.g) {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.5 : 1
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    s.closePath()
    starGeo.g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 5 })
    starGeo.g.center()
  }
  const m = shade(new THREE.Mesh(starGeo.g, mat(color)))
  m.material.roughness = 0.4
  m.scale.setScalar(R)
  return m
}

export function pawn(color = C.ink) {
  const g = new THREE.Group()
  const body = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 0.8, 32), mat(color)))
  body.position.y = 0.4
  const head = ball(0.27, color)
  head.position.y = 0.98
  g.add(body, head)
  return g
}

// rope / line between two points
export function rope(color = C.ink, r = 0.035) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), mat(color))
  m.castShadow = true
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3()
  m.userData.set = (a, b, thick = 1) => {
    dir.subVectors(b, a)
    const len = dir.length()
    m.position.copy(a).addScaledVector(dir, 0.5)
    m.quaternion.setFromUnitVectors(up, dir.normalize())
    m.scale.set(thick, Math.max(len, 0.001), thick)
    m.visible = thick > 0.01
  }
  return m
}

export function makeStage(reel) {
  const W = 10, H = (W * 16) / 9, TOP = H * 0.435
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(540, 960)
  renderer.setClearColor(0xffffff)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  document.getElementById('gl').appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, TOP, TOP - H, 0.1, 120)
  const cam = (az, el) => {
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180
    camera.position.set(Math.sin(a) * Math.cos(e) * 40, Math.sin(e) * 40, Math.cos(a) * Math.cos(e) * 40)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    fill.position.copy(camera.position)
  }
  const fill = new THREE.DirectionalLight(0xffffff, 0.85)
  scene.add(fill)
  cam(0, 40)

  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e8fa, 1.25))
  const sun = new THREE.DirectionalLight(0xffffff, 1.6)
  sun.position.set(-7, 16, 9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 7
  sun.shadow.bias = -0.0005
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 })
  scene.add(sun)

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: 0x1b1d4d, opacity: 0.16 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const world = new THREE.Group()
  scene.add(world)

  // closing card: one big star
  const end = star(1.9)
  end.castShadow = false
  end.visible = false
  scene.add(end)

  // overlay
  const ui = document.getElementById('ui')
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; ui.appendChild(d); return d }
  el('brand', '<i>★</i> Metoda Gwiazdy Północnej')
  const chipEl = el('chip')
  const cap = el('cap')
  const card = el('card', reel.card || '<h1>Osiąganie celów<br>metodą <b>Gwiazdy Północnej</b></h1><p>Link w opisie</p><span>Planline</span>')

  // captions: phrases of a few words, spoken words pop in, the current one is marked
  const phrases = []
  let cur = []
  reel.words.forEach((w, i) => {
    cur.push({ ...w, end: reel.words[i + 1] ? reel.words[i + 1].at : reel.dur })
    const stop = /[.?!:]$/.test(w.text), comma = /,$/.test(w.text)
    if (stop || (comma && cur.length >= 3) || cur.length >= 6) { phrases.push(cur); cur = [] }
  })
  const capEls = phrases.map((p) => {
    const d = document.createElement('p')
    p.forEach((w) => { const s = document.createElement('span'); s.textContent = w.text; d.appendChild(s); d.appendChild(document.createTextNode(' ')); w.el = s })
    cap.appendChild(d)
    return d
  })

  const labels = {}
  const v = new THREE.Vector3()
  const api = {
    THREE, scene, world, camera, cam, zoom: 1,
    chip(text, o) { if (chipEl.dataset.t !== text) { chipEl.innerHTML = text; chipEl.dataset.t = text } chipEl.style.opacity = clamp(o); chipEl.style.transform = `translate(-50%, ${(1 - clamp(o)) * 10}px)` },
    label(id, text, pos, o, dy = 0) {
      const d = labels[id] || (labels[id] = el('label'))
      if (d.dataset.t !== text) { d.innerHTML = text; d.dataset.t = text }
      v.copy(pos); world.localToWorld(v); v.project(camera)
      d.style.left = ((v.x + 1) / 2) * 540 + 'px'
      d.style.top = ((1 - v.y) / 2) * 960 + dy + 'px'
      d.style.opacity = clamp(o)
    },
    // make an upright object face the camera (yaw only)
    face(obj, extra = 0) { obj.rotation.set(0, Math.atan2(camera.position.x, camera.position.z) + extra, 0) },
  }

  api.render = (t, update) => {
    update(t)
    const e = eo(k(t, reel.cta - 0.1, 0.55))
    world.scale.setScalar(api.zoom * (1 - e))
    world.visible = e < 0.999
    const s = back(k(t, reel.cta + 0.1, 0.7))
    end.visible = s > 0.001
    end.quaternion.copy(camera.quaternion)
    end.rotateY(Math.sin((t - reel.cta) * 1.3) * 0.5)
    end.position.copy(camera.up).applyQuaternion(camera.quaternion).multiplyScalar(2.2)
    end.scale.setScalar(1.9 * s * (1 + Math.sin(t * 3) * 0.02))
    const c = eo(k(t, reel.cta + 0.35, 0.5))
    card.style.opacity = c
    card.style.transform = `translateY(${(1 - c) * 24}px)`
    if (t >= reel.cta - 0.1) chipEl.style.opacity = 0
    Object.values(labels).forEach((d) => { if (t >= reel.cta - 0.1) d.style.opacity = 0 })

    const on = t < reel.cta - 0.05
    let active = -1
    phrases.forEach((p, i) => { if (t >= p[0].at - 0.08) active = i })
    capEls.forEach((d, i) => {
      d.style.display = on && i === active ? 'block' : 'none'
      if (i !== active) return
      phrases[i].forEach((w) => {
        const a = eo(k(t, w.at - 0.06, 0.14))
        w.el.style.opacity = a
        w.el.style.transform = `translateY(${(1 - a) * 10}px)`
        w.el.className = t >= w.at - 0.06 && t < w.end - 0.06 ? 'now' : ''
      })
    })
    renderer.render(scene, camera)
  }
  return api
}
