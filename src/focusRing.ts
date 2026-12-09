/** Trójwymiarowa tarcza minutnika (three.js, ładowane leniwie): pierścień postępu, orbitująca gwiazda i żyroskopowe obręcze. */

export interface RingState {
  /** ile sesji już minęło, 0–1 */
  elapsed: number
  running: boolean
  mode: 'focus' | 'break'
}

const ARC_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vP;
varying vec3 vLocal;
void main() {
  vLocal = position;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`

// Łuk liczony zgodnie z ruchem wskazówek od godziny 12: zostaje tylko część, której jeszcze nie „zużyto”.
const ARC_FRAG = /* glsl */ `
precision highp float;
uniform float uElapsed;
uniform vec3 uColor;
uniform float uGlow;
varying vec3 vN;
varying vec3 vP;
varying vec3 vLocal;
void main() {
  float a = atan(vLocal.x, vLocal.y);
  float turn = a < 0.0 ? a + 6.2831853 : a;
  float t = turn / 6.2831853;
  if (t < uElapsed) discard;
  vec3 n = normalize(vN);
  vec3 v = normalize(-vP);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 2.0);
  float diff = max(dot(n, normalize(vec3(0.3, 0.6, 0.8))), 0.0);
  float head = smoothstep(0.06, 0.0, t - uElapsed);
  vec3 col = uColor * (0.75 + 0.45 * diff) + vec3(1.0) * (fres * 0.5 + head * 0.6);
  float soft = pow(max(dot(n, v), 0.0), 3.0);
  gl_FragColor = vec4(mix(col, uColor, uGlow), mix(1.0, soft * (0.2 + head * 0.3), uGlow));
}`

const COLORS: Record<'focus' | 'break', [number, number, number]> = { focus: [1.0, 0.82, 0.25], break: [0.44, 0.88, 0.65] }
const R = 1.5

/** Montuje tarczę na płótnie; zwraca funkcję sprzątającą. Rzuca, gdy WebGL jest niedostępny. */
export async function mountRing(canvas: HTMLCanvasElement, getState: () => RingState): Promise<() => void> {
  const THREE = await import('three')
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0x000000, 0)
  const scene = new THREE.Scene()
  // płótno jest o 40% większe od tarczy (miejsce na poświatę), stąd kąt widzenia
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 50)
  camera.position.z = 6

  const dial = new THREE.Group()
  scene.add(dial)

  const color = new THREE.Color(...COLORS.focus)
  const elapsed = { value: 0 }
  const colorU = { value: color }

  // tor: delikatna, szklana obręcz
  const track = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.022, 12, 160),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16 }),
  )
  dial.add(track)

  // łuk postępu + szersza poświata
  const arcGeo = new THREE.TorusGeometry(R, 0.04, 20, 240)
  const arcMat = (glow: number, extra: object = {}) =>
    new THREE.ShaderMaterial({
      uniforms: { uElapsed: elapsed, uColor: colorU, uGlow: { value: glow } },
      vertexShader: ARC_VERT,
      fragmentShader: ARC_FRAG,
      transparent: true,
      ...extra,
    })
  const arc = new THREE.Mesh(arcGeo, arcMat(0))
  const glowGeo = new THREE.TorusGeometry(R, 0.15, 12, 200)
  const glow = new THREE.Mesh(glowGeo, arcMat(1, { blending: THREE.AdditiveBlending, depthWrite: false }))
  dial.add(glow, arc)

  // podziałka: 60 kresek, co piąta dłuższa
  const tickGeo = new THREE.BoxGeometry(0.012, 0.07, 0.012)
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34 })
  const ticks = new THREE.InstancedMesh(tickGeo, tickMat, 60)
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const zAxis = new THREE.Vector3(0, 0, 1)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const big = i % 5 === 0
    const r = R + (big ? 0.2 : 0.17)
    q.setFromAxisAngle(zAxis, -a)
    m4.compose(new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, 0), q, new THREE.Vector3(big ? 1.6 : 1, big ? 1.7 : 1, 1))
    ticks.setMatrixAt(i, m4)
  }
  dial.add(ticks)

  // żyroskop: dwie cienkie obręcze obracające się wokół tarczy
  const gyroMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 })
  const gyroGeo = new THREE.TorusGeometry(R * 1.2, 0.007, 8, 160)
  const gyroA = new THREE.Mesh(gyroGeo, gyroMat)
  const gyroB = new THREE.Mesh(gyroGeo, gyroMat)
  gyroA.rotation.set(1.1, 0, 0.4)
  gyroB.rotation.set(-0.9, 0.5, 0)
  scene.add(gyroA, gyroB)

  // gwiazda na czole łuku
  const halo = document.createElement('canvas')
  halo.width = halo.height = 128
  const g = halo.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.18, 'rgba(255,255,255,0.75)')
  grad.addColorStop(0.45, 'rgba(255,255,255,0.16)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const haloTex = new THREE.CanvasTexture(halo)
  const spriteMat = new THREE.SpriteMaterial({ map: haloTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })
  const star = new THREE.Sprite(spriteMat)
  star.scale.setScalar(0.62)
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }))
  dial.add(star, core)

  // iskry ciągnące się za gwiazdą
  const N = 70
  const sparkPos = new Float32Array(N * 3)
  const sparkVel = new Float32Array(N * 3)
  const sparkLife = new Float32Array(N)
  const sparkGeo = new THREE.BufferGeometry()
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3))
  const sparkMat = new THREE.PointsMaterial({
    map: haloTex,
    color,
    size: 0.11,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const sparks = new THREE.Points(sparkGeo, sparkMat)
  sparks.frustumCulled = false
  dial.add(sparks)
  for (let i = 0; i < N; i++) sparkPos[i * 3 + 2] = 99 // poza kadrem, dopóki się nie narodzą

  const resize = () => {
    const s = canvas.clientWidth || 300
    renderer.setSize(s, s, false)
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)

  // paralaksa: tarcza lekko podąża za kursorem
  const tilt = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => {
    tilt.x = (e.clientY / window.innerHeight - 0.5) * 0.3
    tilt.y = (e.clientX / window.innerWidth - 0.5) * 0.4
  }
  window.addEventListener('pointermove', onMove)

  const target = new THREE.Color()
  let speed = 0
  let t = 0
  let shown = getState().elapsed
  let next = 0
  let last = performance.now()
  let raf = 0
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const s = getState()
    speed += ((s.running ? 1 : 0) - speed) * Math.min(1, dt * 2)
    t += dt * speed
    // postęp przychodzi co sekundę — wygładzamy go między klatkami
    shown += (s.elapsed - shown) * Math.min(1, dt * 6)
    elapsed.value = Math.min(0.9995, Math.max(0, shown))
    color.lerp(target.setRGB(...COLORS[s.mode]), Math.min(1, dt * 3))

    const a = elapsed.value * Math.PI * 2
    const sx = Math.sin(a) * R
    const sy = Math.cos(a) * R
    star.position.set(sx, sy, 0)
    core.position.set(sx, sy, 0)
    star.scale.setScalar(0.62 + 0.08 * Math.sin(t * 3) * speed)

    dial.rotation.x += (-0.3 + tilt.x + Math.sin(t * 0.5) * 0.05 - dial.rotation.x) * Math.min(1, dt * 4)
    dial.rotation.y += (tilt.y + Math.sin(t * 0.37) * 0.09 - dial.rotation.y) * Math.min(1, dt * 4)
    gyroA.rotation.z += dt * 0.25 * speed
    gyroA.rotation.y += dt * 0.12 * speed
    gyroB.rotation.z -= dt * 0.18 * speed
    gyroB.rotation.x += dt * 0.1 * speed

    if (s.running && now > next) {
      next = now + 45
      for (let i = 0; i < N; i++) {
        if (sparkLife[i] > 0) continue
        sparkLife[i] = 0.8 + Math.random() * 0.8
        sparkPos.set([sx, sy, 0], i * 3)
        // iskry zostają z tyłu, po stronie już zużytego łuku
        sparkVel.set(
          [-Math.cos(a) * (0.15 + Math.random() * 0.35) + (Math.random() - 0.5) * 0.3, Math.sin(a) * (0.15 + Math.random() * 0.35) + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.5],
          i * 3,
        )
        break
      }
    }
    for (let i = 0; i < N; i++) {
      if (sparkLife[i] <= 0) continue
      sparkLife[i] -= dt
      if (sparkLife[i] <= 0) {
        sparkPos[i * 3 + 2] = 99
        continue
      }
      for (let k = 0; k < 3; k++) sparkPos[i * 3 + k] += sparkVel[i * 3 + k] * dt
    }
    sparkGeo.attributes.position.needsUpdate = true
    renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    window.removeEventListener('pointermove', onMove)
    ;[track.geometry, arcGeo, glowGeo, tickGeo, gyroGeo, core.geometry, sparkGeo].forEach((x) => x.dispose())
    ;[track.material, arc.material, glow.material, tickMat, gyroMat, spriteMat, core.material, sparkMat].forEach((x) => (x as { dispose(): void }).dispose())
    haloTex.dispose()
    renderer.dispose()
  }
}
