import { REELS } from './words.js'
import { makeStage } from './core.js'
import r1 from './r1.js'
import r2 from './r2.js'
import r3 from './r3.js'
import r4 from './r4.js'
import r5 from './r5.js'

const q = new URLSearchParams(location.search)
const n = +(q.get('r') || 1)
const reel = REELS[n]
const stage = makeStage(reel)
const update = [r1, r2, r3, r4, r5][n - 1](stage, reel)

window.DUR = reel.dur + 1.3
window.setT = (t) => stage.render(t, update)
await document.fonts.load('800 40px Inter')
window.setT(+(q.get('t') || 0))
window.READY = true

// preview with sound: /reels/?r=1&play
if (q.has('play')) {
  const audio = new Audio(`./audio/r${n}.mp3`)
  addEventListener('click', () => { audio.currentTime = 0; audio.play(); const tick = () => { window.setT(audio.currentTime); requestAnimationFrame(tick) }; tick() }, { once: true })
}
