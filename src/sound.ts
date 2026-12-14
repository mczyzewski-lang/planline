import { getState } from './store'

/** Krótkie dźwięki interfejsu (pliki w public/sfx). Wyłączane w Ustawieniach. */
const FILES = { star: './sfx/star.mp3', done: './sfx/done.mp3', starDone: './sfx/star-done.mp3', weekDone: './sfx/week-done.mp3', dayDone: './sfx/day-done.mp3' }
const VOLUME = { star: 0.5, done: 0.4, starDone: 0.55, weekDone: 0.6, dayDone: 0.5 }
const cache: Partial<Record<keyof typeof FILES, HTMLAudioElement>> = {}

export function playSound(name: keyof typeof FILES) {
  if (getState().settings.sounds === false) return
  try {
    const a = (cache[name] ??= new Audio(FILES[name]))
    a.volume = VOLUME[name]
    a.currentTime = 0
    a.play().catch(() => {})
  } catch {
    /* brak dźwięku nie może przeszkadzać w pracy */
  }
}
