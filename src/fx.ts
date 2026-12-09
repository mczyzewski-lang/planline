/**
 * Animacje North Star w three.js, na przezroczystym płótnie nad całą aplikacją.
 * Biblioteka ładuje się leniwie — nie obciąża startu aplikacji.
 */
let lib: Promise<typeof import('three')> | null = null
export const preloadFx = () => (lib ??= import('three'))

let running = false

const COLORS = [0xffd23f, 0xffd23f, 0xffe58a, 0x7fd6f2, 0x5b7fe0, 0x5b5bf0]
const easeOutBack = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2)
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

const center = (el: Element | null | undefined, fallback: [number, number]): [number, number] => {
  if (!el?.isConnected) return fallback
  const r = el.getBoundingClientRect()
  return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : fallback
}

/**
 * mark     — gwiazda wyskakuje z zadania i leci do paska North Star,
 * complete — gwiazda wzlatuje na środek ekranu i rozpryskuje się w deszcz gwiazdek.
 */
export async function starFx(kind: 'mark' | 'complete', origin: Element | null) {
  if (running || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  running = true
  const w = innerWidth
  const h = innerHeight
  const from = center(origin, [w / 2, h / 2])
  let canvas: HTMLCanvasElement | null = null
  let dispose = () => {}
  try {
    const T = await preloadFx()
    canvas = document.createElement('canvas')
    canvas.className = 'fx-canvas'
    document.body.appendChild(canvas)
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)

    // Kamera ortograficzna w pikselach ekranu: (x, -y) = pozycja na stronie.
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(0, w, 0, -h, -2000, 2000)
    camera.position.z = 1000
    scene.add(new T.AmbientLight(0xffffff, 1.6))
    const key = new T.DirectionalLight(0xffffff, 2.4)
    key.position.set(-0.5, 0.9, 1)
    scene.add(key)

    const shape = new T.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.46 : 1
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const starGeo = new T.ExtrudeGeometry(shape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.1,
      bevelSegments: 4,
    })
    starGeo.center()
    const starMat = new T.MeshStandardMaterial({
      color: 0xffd23f,
      metalness: 0.3,
      roughness: 0.28,
      emissive: 0xb37400,
      emissiveIntensity: 0.3,
    })
    const star = new T.Mesh(starGeo, starMat)
    scene.add(star)

    // Iskry: płaskie gwiazdki w kolorach logo.
    const MAX = 220
    const sparkGeo = new T.ShapeGeometry(shape)
    const sparkMat = new T.MeshBasicMaterial({ side: T.DoubleSide })
    const sparks = new T.InstancedMesh(sparkGeo, sparkMat, MAX)
    sparks.frustumCulled = false
    scene.add(sparks)
    const P = Array.from({ length: MAX }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 0, rot: 0, spin: 0 }))
    const dummy = new T.Object3D()
    const color = new T.Color()
    let next = 0
    const emit = (x: number, y: number, speed: number, size: number, life: number) => {
      const p = P[next]
      const a = Math.random() * Math.PI * 2
      const v = speed * (0.35 + Math.random() * 0.65)
      Object.assign(p, {
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life,
        max: life,
        size: size * (0.5 + Math.random()),
        rot: Math.random() * 6,
        spin: (Math.random() - 0.5) * 12,
      })
      sparks.setColorAt(next, color.setHex(COLORS[Math.floor(Math.random() * COLORS.length)]))
      next = (next + 1) % MAX
    }
    const gravity = kind === 'complete' ? 900 : 260

    dispose = () => {
      renderer.dispose()
      starGeo.dispose()
      starMat.dispose()
      sparkGeo.dispose()
      sparkMat.dispose()
    }

    const bar = document.querySelector('.stars')
    const to: [number, number] =
      kind === 'mark' ? center(document.querySelector('.stars-head svg'), [w / 2, 90]) : [w / 2, h * 0.42]
    const lift = kind === 'mark' ? 110 : 60
    const ctrl: [number, number] = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - lift]
    const flight = kind === 'mark' ? 1050 : 800
    const total = kind === 'mark' ? 1900 : 2900
    const big = Math.min(84, Math.min(w, h) * 0.13)

    await new Promise<void>((resolve) => {
      const t0 = performance.now()
      let last = t0
      let landed = false
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        const ms = now - t0
        const t = clamp01(ms / flight)
        const e = easeInOut(t)
        const x = (1 - e) * (1 - e) * from[0] + 2 * (1 - e) * e * ctrl[0] + e * e * to[0]
        const y = (1 - e) * (1 - e) * from[1] + 2 * (1 - e) * e * ctrl[1] + e * e * to[1]

        let scale: number
        if (kind === 'mark') {
          scale = 30 * easeOutBack(clamp01(t / 0.3)) * (1 - 0.6 * clamp01((t - 0.7) / 0.3))
          star.rotation.set(0.25, t * Math.PI * 4, Math.sin(t * Math.PI) * 0.6)
          if (t < 1) for (let i = 0; i < 2; i++) emit(x, y, 70, 5, 0.6)
        } else {
          const hold = clamp01((ms - flight) / 450) // obrót na środku przed wybuchem
          scale = (14 + (big - 14) * easeOutBack(t)) * (1 + 0.25 * hold)
          star.rotation.set(0.3, t * Math.PI * 3 + hold * Math.PI * 4, Math.sin(ms / 160) * 0.15)
          if (t < 1) emit(x, y, 90, 6, 0.7)
        }
        star.position.set(x, -y, 0)
        star.scale.setScalar(Math.max(0.001, scale))

        const burstAt = kind === 'mark' ? flight : flight + 450
        if (!landed && ms >= burstAt) {
          landed = true
          star.visible = false
          const n = kind === 'mark' ? 26 : 170
          for (let i = 0; i < n; i++)
            emit(to[0], to[1], kind === 'mark' ? 260 : 820, kind === 'mark' ? 6 : 11, kind === 'mark' ? 0.75 : 1.5)
          if (kind === 'mark' && bar) {
            bar.classList.remove('stars--pulse')
            void (bar as HTMLElement).offsetWidth
            bar.classList.add('stars--pulse')
          }
        }

        for (let i = 0; i < MAX; i++) {
          const p = P[i]
          if (p.life > 0) {
            p.life -= dt
            p.vy += gravity * dt
            p.vx *= 1 - 1.2 * dt
            p.x += p.vx * dt
            p.y += p.vy * dt
            p.rot += p.spin * dt
          }
          const k = Math.max(0, p.life / p.max)
          dummy.position.set(p.x, -p.y, 10)
          dummy.rotation.set(p.rot * 0.7, p.rot * 0.4, p.rot)
          dummy.scale.setScalar(Math.max(0.0001, p.size * Math.sqrt(k)))
          dummy.updateMatrix()
          sparks.setMatrixAt(i, dummy.matrix)
        }
        sparks.instanceMatrix.needsUpdate = true
        if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true

        renderer.render(scene, camera)
        if (ms < total) requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
  } catch {
    /* brak WebGL — po prostu bez animacji */
  } finally {
    dispose()
    canvas?.remove()
    running = false
  }
}
