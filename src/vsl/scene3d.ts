import * as T from 'three'
import type { Scene } from './script'

/**
 * Tło filmu /vsl: jedna scena Three.js, która przechodzi przez kolejne obrazy opowieści —
 * chaos zadań, trzy rodzaje produktywności, droga z gwiazdek i lot do North Star.
 * `state()` podaje bieżącą scenę i czas od jej początku; wartości dochodzą do celu płynnie.
 */
export interface Frame {
  id: Scene['id']
  local: number
  /** sekundy od początku bieżącego napisu — rytm, w którym kamera i gwiazda „uderzają” */
  beat: number
}

const TASKS = 45
const WEEKS = 12
const COLORS = { wrong: 0xe0584f, idle: 0x8f93c9, strategic: 0x5fae84, useful: 0xc9a968, stimulating: 0xc97b5a }
const GROUPS = ['strategic', 'useful', 'stimulating'] as const

function starShape() {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.48 : 1
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  const geo = new T.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.1, bevelSegments: 3 })
  geo.center()
  return geo
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255, 226, 130, 0.95)')
  grad.addColorStop(0.25, 'rgba(255, 205, 70, 0.4)')
  grad.addColorStop(1, 'rgba(255, 200, 60, 0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}

/** deterministyczny „los” — układ zadań jest taki sam przy każdym odtworzeniu */
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function mountScene(canvas: HTMLCanvasElement, state: () => Frame): () => void {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
  renderer.setClearColor(0x0d0e2b)
  const scene = new T.Scene()
  scene.fog = new T.Fog(0x0d0e2b, 18, 70)
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 200)

  scene.add(new T.AmbientLight(0xffffff, 1.3))
  const key = new T.DirectionalLight(0xffffff, 2.4)
  key.position.set(-2, 3, 4)
  scene.add(key)

  // gwiazdy w tle
  const far = new Float32Array(1600 * 3)
  for (let i = 0; i < 1600; i++) {
    far[i * 3] = (rnd(i) - 0.5) * 70
    far[i * 3 + 1] = (rnd(i + 0.3) - 0.5) * 50
    far[i * 3 + 2] = 12 - rnd(i + 0.7) * 90
  }
  const farGeo = new T.BufferGeometry()
  farGeo.setAttribute('position', new T.BufferAttribute(far, 3))
  const sky = new T.Points(farGeo, new T.PointsMaterial({ color: 0xc9cbff, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false }))
  scene.add(sky)

  // North Star — cel na końcu drogi
  const goal = new T.Vector3(0, 2.4, -42)
  const starGeo = starShape()
  const gold = new T.MeshStandardMaterial({ color: 0xffc81f, metalness: 0.25, roughness: 0.3, emissive: 0xb37400, emissiveIntensity: 0.6, fog: false })
  const north = new T.Mesh(starGeo, gold)
  north.position.copy(goal)
  scene.add(north)
  const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }))
  glow.position.copy(goal)
  scene.add(glow)

  // droga: kolejne tygodnie jako małe gwiazdy
  const path = new T.CatmullRomCurve3([new T.Vector3(0, 0, 8), new T.Vector3(1.6, -0.4, -2), new T.Vector3(-1.8, 0.6, -14), new T.Vector3(1.2, 1.4, -27), goal.clone().add(new T.Vector3(0, -0.4, 7))])
  const weekMat = new T.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.2, roughness: 0.35, emissive: 0xb37400, emissiveIntensity: 0.5 })
  const weeks = new T.InstancedMesh(starGeo, weekMat, WEEKS)
  scene.add(weeks)
  const weekPos = Array.from({ length: WEEKS }, (_, i) => path.getPoint(0.14 + (i / (WEEKS - 1)) * 0.72).add(new T.Vector3(0, -0.9, 0)))
  const weekOn = new Float32Array(WEEKS)

  // zadania: karty, które wirują w chaosie albo układają się w trzy grupy
  const taskMat = new T.MeshStandardMaterial({ metalness: 0.1, roughness: 0.5 })
  const tasks = new T.InstancedMesh(new T.BoxGeometry(0.46, 0.15, 0.05), taskMat, TASKS)
  scene.add(tasks)
  const colorNow = Array.from({ length: TASKS }, () => new T.Color(COLORS.idle))

  // trzy gwiazdki tygodnia: pojawiają się przed kamerą i odlatują drogą do celu
  const heroes = new T.InstancedMesh(starGeo, gold, 3)
  heroes.visible = false
  scene.add(heroes)
  const heroOn = new Float32Array(3)
  const side = new T.Vector3()

  const dummy = new T.Object3D()
  const tmp = new T.Color()
  const look = new T.Vector3()
  // wartości, które płynnie gonią swój cel
  const v = { tasks: 0, cluster: 0, path: 0, travel: 0, north: 0.5, focus: -1 }
  let raf = 0
  let last = performance.now()
  let clock = 0
  let spin = 0
  let speed = 1
  let wide = 1

  const resize = () => {
    const w = canvas.clientWidth || 1
    const h = canvas.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // wąski ekran: grupy zadań stoją bliżej siebie, żeby zmieścić się w kadrze
    wide = Math.min(1, camera.aspect / 1.2)
  }
  const watch = new ResizeObserver(resize)
  watch.observe(canvas)
  resize()

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    clock += dt
    const { id, local, beat } = state()
    const kick = Math.exp(-Math.max(0, beat) * 5)
    // zadania wirują szybciej, kiedy mowa o tym, co przyjemne, i zwalniają, kiedy stoją w miejscu
    speed += ((id === 'me' ? (local >= 8.08 ? 3.2 : 0.6) : id === 'hook' && local >= 2.2 && local < 6.4 ? 0.25 : 1) - speed) * (1 - Math.exp(-dt * 3))
    spin += dt * speed
    const ease = 1 - Math.exp(-dt * 2.6)

    const want = {
      tasks: id === 'hook' || id === 'me' || id === 'trap' ? 1 : 0,
      cluster: id === 'trap' && local > 1.6 ? 1 : 0,
      path: id === 'method' ? Math.min(1, Math.max(0, (local - 1.8) / 7)) : id === 'cta' ? 1 : 0,
      travel: id === 'method' ? 0.04 + Math.min(1, Math.max(0, (local - 8.4) / 7)) * 0.4 : id === 'cta' ? 0.44 + Math.min(1, local / 16) * 0.44 : 0,
      north: id === 'hook' ? 0.8 : id === 'method' ? 1.1 : id === 'cta' ? 1.15 : 0.5,
    }
    v.tasks += (want.tasks - v.tasks) * ease
    v.cluster += (want.cluster - v.cluster) * ease
    v.path += (want.path - v.path) * ease
    v.travel += (want.travel - v.travel) * (1 - Math.exp(-dt * 1.4))
    v.north += (want.north - v.north) * ease
    // w scenie o pułapce wyróżniamy tę grupę zadań, o której właśnie mowa
    const focus = id !== 'trap' || local >= 8.64 ? -1 : local >= 5.76 ? 2 : local >= 1.84 ? 0 : -1

    // kamera leci po drodze i patrzy w stronę celu
    const eye = path.getPoint(Math.min(0.98, v.travel))
    camera.position.set(eye.x + Math.sin(clock * 0.33) * 0.7, eye.y + Math.cos(clock * 0.27) * 0.3, eye.z)
    // każdy nowy napis to krótkie „dobicie” kamery
    camera.fov = 50 - kick * 4.5
    camera.updateProjectionMatrix()
    look.copy(path.getPoint(Math.min(1, v.travel + 0.12))).lerp(goal, 0.35 + v.travel * 0.5)
    if (v.travel < 0.02) look.set(0, 0.4, 0).lerp(goal, id === 'hook' ? 0.5 : 0.06)
    camera.lookAt(look)

    // zadania
    const wrong = id === 'hook' && local >= 6.48
    const fun = id === 'me' && local >= 8.08
    const drop = id === 'trap' ? Math.max(0, local - 17.6) : 0
    for (let i = 0; i < TASKS; i++) {
      const g = i % 3
      const a = rnd(i) * Math.PI * 2 + spin * (0.25 + rnd(i + 1) * 0.5)
      const r = 1.2 + rnd(i + 2) * 2.4
      const cx = Math.cos(a) * r * (0.55 + 0.45 * wide)
      const cy = Math.sin(a * 1.3 + i) * 1.7
      const cz = Math.sin(a) * r * 0.8
      const gx = (g - 1) * 2.5 * wide + (rnd(i + 3) - 0.5) * 1.2 * wide
      const gy = (rnd(i + 4) - 0.5) * 2.2 + Math.sin(clock * 0.8 + i) * 0.06
      const gz = (rnd(i + 5) - 0.5) * 1.2
      const k = v.cluster
      dummy.position.set(cx + (gx - cx) * k, cy + (gy - cy) * k, cz + (gz - cz) * k)
      // początek filmu: zadania sypią się z góry jedno po drugim
      const born = id === 'hook' ? Math.min(1, Math.max(0, (local - 0.2 - (i / TASKS) * 1.7) / 0.4)) : 1
      dummy.position.y += (1 - born) * (1 - born) * 7
      // „robisz złe zadania”: lista drży
      if (wrong) dummy.position.x += Math.sin(clock * 38 + i * 2.1) * 0.05 * Math.exp(-(local - 6.48) * 1.6)
      // „długa lista zawsze przegra”: wszystko spada
      if (drop > 0) dummy.position.y -= drop * drop * (5 + rnd(i + 7) * 9)
      dummy.rotation.set(a * (1 - k) * 0.6, a * (1 - k), (rnd(i + 6) - 0.5) * 0.5 * (1 - k) + drop * (rnd(i + 8) - 0.5) * 9)
      const lit = focus < 0 || focus === g ? 1 : 0.45
      dummy.scale.setScalar(Math.max(0.0001, v.tasks * lit * born * (focus === g ? 1.25 : 1)))
      dummy.updateMatrix()
      tasks.setMatrixAt(i, dummy.matrix)
      tmp.set(wrong ? COLORS.wrong : fun ? COLORS.stimulating : k > 0.5 ? COLORS[GROUPS[g]] : COLORS.idle)
      colorNow[i].lerp(tmp, ease)
      tasks.setColorAt(i, colorNow[i])
    }
    tasks.instanceMatrix.needsUpdate = true
    if (tasks.instanceColor) tasks.instanceColor.needsUpdate = true
    tasks.visible = v.tasks > 0.01

    // tygodnie zapalają się po kolei
    for (let i = 0; i < WEEKS; i++) {
      const on = v.path * WEEKS > i ? 1 : 0
      weekOn[i] += (on - weekOn[i]) * (1 - Math.exp(-dt * 6))
      dummy.position.copy(weekPos[i])
      dummy.position.y += Math.sin(clock * 1.2 + i) * 0.08
      dummy.rotation.set(0.15, clock * 0.9 + i, 0)
      dummy.scale.setScalar(Math.max(0.0001, weekOn[i] * 0.3))
      dummy.updateMatrix()
      weeks.setMatrixAt(i, dummy.matrix)
    }
    weeks.instanceMatrix.needsUpdate = true

    // trzy gwiazdki tygodnia
    const heroTime = id === 'method' ? local : -1
    const away = Math.max(0, heroTime - 8.4)
    side.set(1, 0, 0).applyQuaternion(camera.quaternion)
    camera.getWorldDirection(look)
    for (let i = 0; i < 3; i++) {
      const on = heroTime >= 3.1 + i * 0.45 && away < 2.2 ? 1 : 0
      heroOn[i] += (on - heroOn[i]) * (1 - Math.exp(-dt * 7))
      const mark = heroTime >= 6.72 ? Math.exp(-(heroTime - 6.72 - i * 0.18) * 4) * (heroTime >= 6.72 + i * 0.18 ? 1 : 0) : 0
      dummy.position
        .copy(camera.position)
        .addScaledVector(look, 5 + away * away * (14 + i * 5))
        .addScaledVector(side, (i - 1) * 1.25 * (0.6 + 0.4 * wide))
      dummy.position.y += -1.15 + Math.sin(clock * 2 + i * 2) * 0.08 + away * 0.6
      dummy.rotation.set(0.2, clock * 1.6 + i * 2 + mark * 6, 0)
      dummy.scale.setScalar(Math.max(0.0001, heroOn[i] * (0.34 + mark * 0.22)))
      dummy.updateMatrix()
      heroes.setMatrixAt(i, dummy.matrix)
    }
    heroes.instanceMatrix.needsUpdate = true
    heroes.visible = heroOn[0] + heroOn[1] + heroOn[2] > 0.01

    // cel pulsuje z każdym napisem, a na końcu rozbłyskuje
    const burst = id === 'cta' ? Math.max(0, local - 14.64) : 0
    north.rotation.set(0.15, clock * 0.5 + burst * 2, 0)
    north.scale.setScalar(1.6 * v.north * (1 + kick * 0.14 + burst * 0.25))
    glow.scale.setScalar(9 * v.north * (1 + Math.sin(clock * 1.7) * 0.06 + kick * 0.25 + burst * 1.4))
    sky.rotation.z = clock * 0.004

    renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    watch.disconnect()
    renderer.dispose()
  }
}
