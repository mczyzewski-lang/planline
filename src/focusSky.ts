/** Tło trybu skupienia: powoli płynąca mgławica, gwiazdy i Gwiazda Polarna (three.js, ładowane leniwie). */

export interface SkyState {
  running: boolean
  mode: 'focus' | 'break'
}

const NEBULA = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uA;
uniform vec3 uB;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.035;
  vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 4.0));
  float n = fbm(p * 1.7 + q * 1.6 + vec2(0.0, t));
  vec3 col = vec3(0.035, 0.04, 0.125);
  col += uA * pow(n, 2.4) * 1.25;
  col += uB * pow(q.x, 3.2) * 0.7;
  col += uA * exp(-dot(p, p) * 2.4) * 0.22;
  col *= 1.0 - 0.38 * dot(p, p);
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}`

const STAR_VERT = /* glsl */ `
attribute vec2 aPos;
attribute float aSize;
attribute float aPhase;
attribute float aDepth;
uniform float uTime;
uniform float uDrift;
uniform float uPx;
varying float vAlpha;
void main() {
  float x = mod(aPos.x + uDrift * aDepth + 1.0, 2.0) - 1.0;
  float tw = 0.65 + 0.35 * sin(uTime * (0.6 + aDepth) + aPhase);
  vAlpha = tw * (0.35 + 0.65 * aDepth);
  gl_Position = vec4(x, aPos.y, 0.0, 1.0);
  gl_PointSize = aSize * uPx * (0.8 + 0.2 * tw);
}`

const STAR_FRAG = /* glsl */ `
precision highp float;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vec3(0.86, 0.9, 1.0), a * a * vAlpha);
}`

const POLE_VERT = /* glsl */ `
uniform float uPx;
uniform float uTime;
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
  gl_PointSize = 150.0 * uPx * (0.94 + 0.06 * sin(uTime * 0.9));
}`

const POLE_FRAG = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3 uColor;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  float core = exp(-d * d * 900.0);
  float halo = exp(-d * 9.0) * 0.35;
  float rays = exp(-abs(p.x) * 90.0) * exp(-abs(p.y) * 9.0) + exp(-abs(p.y) * 90.0) * exp(-abs(p.x) * 9.0);
  float a = (core + halo + rays * (0.55 + 0.15 * sin(uTime * 1.3))) * smoothstep(0.5, 0.3, d);
  gl_FragColor = vec4(mix(uColor, vec3(1.0), core), a);
}`

const PALETTE = {
  focus: { a: [0.3, 0.27, 0.95], b: [0.2, 0.62, 0.95], pole: [1.0, 0.85, 0.3] },
  break: { a: [0.08, 0.55, 0.5], b: [0.3, 0.5, 0.95], pole: [0.55, 1.0, 0.75] },
}

/** Uruchamia tło na podanym płótnie; zwraca funkcję sprzątającą. */
export async function mountSky(canvas: HTMLCanvasElement, getState: () => SkyState): Promise<() => void> {
  const THREE = await import('three')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' })
  const px = Math.min(window.devicePixelRatio || 1, 1.5)
  renderer.setPixelRatio(px)
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()

  const time = { value: 0 }
  const pxU = { value: px }
  const res = { value: new THREE.Vector2(1, 1) }
  const colA = { value: new THREE.Vector3(...PALETTE.focus.a) }
  const colB = { value: new THREE.Vector3(...PALETTE.focus.b) }
  const colPole = { value: new THREE.Vector3(...PALETTE.focus.pole) }
  const drift = { value: 0 }

  const nebula = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { uTime: time, uRes: res, uA: colA, uB: colB },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.0,1.0);}',
      fragmentShader: NEBULA,
      depthTest: false,
      depthWrite: false,
    }),
  )
  nebula.frustumCulled = false
  nebula.renderOrder = 0
  scene.add(nebula)

  const N = 520
  const pos = new Float32Array(N * 2)
  const size = new Float32Array(N)
  const phase = new Float32Array(N)
  const depth = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    pos[i * 2] = Math.random() * 2 - 1
    pos[i * 2 + 1] = Math.random() * 2 - 1
    depth[i] = Math.pow(Math.random(), 2.2)
    size[i] = 1.6 + depth[i] * 4.2
    phase[i] = Math.random() * 6.283
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  starGeo.setAttribute('aPos', new THREE.BufferAttribute(pos, 2))
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
  starGeo.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1))
  const additive = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }
  const stars = new THREE.Points(
    starGeo,
    new THREE.ShaderMaterial({ uniforms: { uTime: time, uDrift: drift, uPx: pxU }, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, ...additive }),
  )
  stars.frustumCulled = false
  stars.renderOrder = 1
  scene.add(stars)

  const poleGeo = new THREE.BufferGeometry()
  poleGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.62, 0.58, 0]), 3))
  const pole = new THREE.Points(
    poleGeo,
    new THREE.ShaderMaterial({ uniforms: { uTime: time, uPx: pxU, uColor: colPole }, vertexShader: POLE_VERT, fragmentShader: POLE_FRAG, ...additive }),
  )
  pole.frustumCulled = false
  pole.renderOrder = 2
  scene.add(pole)

  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    renderer.setSize(w, h, false)
    res.value.set(w * px, h * px)
    // na wąskim ekranie gwiazda chowa się w rogu, żeby nie wchodzić na tarczę
    const p = poleGeo.getAttribute('position') as InstanceType<typeof THREE.BufferAttribute>
    if (w < h) p.setXY(0, -0.74, 0.9)
    else p.setXY(0, -0.62, 0.58)
    p.needsUpdate = true
  }
  resize()
  window.addEventListener('resize', resize)

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const tA = new THREE.Vector3()
  const tB = new THREE.Vector3()
  const tP = new THREE.Vector3()
  let speed = 0.2
  let last = performance.now()
  let raf = 0
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const s = getState()
    // gdy minutnik biegnie, niebo płynie żywiej; w pauzie prawie stoi
    speed += ((s.running ? 1 : 0.2) - speed) * Math.min(1, dt * 1.5)
    time.value += dt * (0.4 + speed * 0.6)
    drift.value += dt * 0.012 * speed
    const pal = PALETTE[s.mode]
    const k = Math.min(1, dt * 2)
    colA.value.lerp(tA.set(pal.a[0], pal.a[1], pal.a[2]), k)
    colB.value.lerp(tB.set(pal.b[0], pal.b[1], pal.b[2]), k)
    colPole.value.lerp(tP.set(pal.pole[0], pal.pole[1], pal.pole[2]), k)
    renderer.render(scene, camera)
    if (!still) raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
    starGeo.dispose()
    poleGeo.dispose()
    nebula.geometry.dispose()
    ;[nebula, stars, pole].forEach((o) => (o.material as { dispose(): void }).dispose())
    renderer.dispose()
  }
}
