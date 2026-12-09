/**
 * Mała gwiazda 3D przy zadaniach North Star. Jeden wspólny renderer WebGL
 * rysuje wszystkie gwiazdy i kopiuje klatki na ich płótna 2D.
 * Dotyk: powolny obrót 360°. Mysz: delikatne odchylenie w stronę kursora.
 */
type Item = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; rx: number; ry: number; tx: number; ty: number; drawn: boolean }

const items = new Set<Item>()
const SIZE = 28
let engine: Promise<((it: Item) => void) | null> | null = null
let draw: ((it: Item) => void) | null = null
let raf = 0
let last = 0
let bound = false

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const spins = () => matchMedia('(hover: none)').matches

async function build() {
  try {
    const T = await import('three')
    const px = SIZE * Math.min(devicePixelRatio || 1, 2)
    const gl = document.createElement('canvas')
    gl.width = gl.height = px
    const renderer = new T.WebGLRenderer({ canvas: gl, alpha: true, antialias: true })
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 20)
    camera.position.z = 5.2
    scene.add(new T.AmbientLight(0xffffff, 1.5))
    const key = new T.DirectionalLight(0xffffff, 2.6)
    key.position.set(-0.6, 0.9, 1.2)
    scene.add(key)
    const rim = new T.DirectionalLight(0xfff1c2, 1.2)
    rim.position.set(0.8, -0.4, -1)
    scene.add(rim)

    const shape = new T.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.48 : 1
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const geo = new T.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.1, bevelSegments: 4 })
    geo.center()
    const star = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0xffc81f, metalness: 0.25, roughness: 0.3, emissive: 0xb37400, emissiveIntensity: 0.35 }))
    scene.add(star)

    return (it: Item) => {
      if (it.canvas.width !== px) it.canvas.width = it.canvas.height = px
      star.rotation.set(it.rx, it.ry, 0)
      renderer.render(scene, camera)
      it.ctx.clearRect(0, 0, px, px)
      it.ctx.drawImage(gl, 0, 0)
      if (!it.drawn) {
        it.drawn = true
        it.canvas.classList.add('is-ready')
      }
    }
  } catch {
    return null
  }
}

function frame(now: number) {
  raf = 0
  if (!draw || document.hidden) return
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  const spin = spins() && !reduced()
  let busy = false
  for (const it of items) {
    if (!it.canvas.isConnected) continue
    if (spin) {
      it.ry = (it.ry + dt * 1.1) % (Math.PI * 2)
      it.rx = 0.18
      busy = true
    } else {
      const dx = it.tx - it.rx
      const dy = it.ty - it.ry
      if (Math.abs(dx) + Math.abs(dy) > 0.002 || !it.drawn) busy = true
      const k = Math.min(1, dt * 7)
      it.rx += dx * k
      it.ry += dy * k
    }
    draw(it)
  }
  if (busy) kick()
}

function kick() {
  if (!raf && draw) {
    if (!last) last = performance.now()
    raf = requestAnimationFrame((t) => {
      if (t - last > 200) last = t
      frame(t)
    })
  }
}

function onMove(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || reduced()) return
  for (const it of items) {
    const r = it.canvas.getBoundingClientRect()
    if (!r.width) continue
    const nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 420))
    const ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 420))
    it.ty = nx * 0.75
    it.tx = ny * 0.5
  }
  kick()
}

export function mountStar(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  const it: Item = { canvas, ctx, rx: 0, ry: 0, tx: 0.12, ty: -0.35, drawn: false }
  items.add(it)
  if (!bound) {
    bound = true
    addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', () => !document.hidden && kick())
  }
  ;(engine ??= build()).then((d) => {
    draw = d
    kick()
  })
  return () => {
    items.delete(it)
  }
}
