// Version 6 of the three weekly-plan reels: new hook (no method name), a "priority, with a star" line,
// "every step is described in the plan" and a download CTA. Phase sentences and their audio are unchanged,
// so their times are the old ones shifted by the shorter hook.
import { WEEKS } from './weeks-data.js'

const STARS = 'W każdym tygodniu jedno zadanie priorytetowe, z gwiazdką. Od niego zaczynasz, bo to ono przesuwa Cię do celu.'
const STEPS = 'Wszystkie kroki są dokładnie opisane w planie.'
const STARS_DUR = 7.7061, REST = 5.6, GAP = 0.3, KLIKNIJ = 3.12

// h / hOld: new and old hook length, o: outro length, colon: when the hook reaches the plan's name,
// cut: phase index → silent cutaway clip (p = points at the screen, w = top-down shot, writes the plan on a sheet of paper)
const SPEC = {
  w1: { hook: 'Gotowy plan na dwadzieścia cztery tygodnie: firma usługowa, która zarabia.', cta: 'zbuduj firmę usługową, która zarabia', h: 5.2506, hOld: 7.6278, o: 8.1241, colon: 2.96, cut: { 1: 'p', 4: 'w' } },
  w2: { hook: 'Gotowy plan na dwanaście tygodni: pierwsi klienci dla firmy, która sprzedaje firmom.', cta: 'zdobądź pierwszych klientów dla swojej firmy', h: 5.5641, hOld: 8.1241, o: 8.1241, colon: 2.4, cut: { 1: 'p', 3: 'w' } },
  w3: { hook: 'Gotowy plan na dwadzieścia tygodni: z etatu na własną firmę.', cta: 'przejdź z etatu na swój biznes', h: 4.4408, hOld: 7.1576, o: 7.3927, colon: 2.44, cut: { 1: 'p', 3: 'w' } },
}
const CUT_LEN = 2.7

// VSL for the plan's sales page: same film, but after "every step is described" a voice-over gives the price
// and says what happens after the purchase (times from the take's word timestamps).
const VSL = { cut: 2.95, len: 10.4, caps: [['Cały plan kosztuje dziewiętnaście złotych.', 0], ['Po zakupie od razu ląduje w Planline,', 2.8], ['aplikacji, w której odhaczasz go tydzień po tygodniu.', 5.36], ['Kliknij przycisk pod filmem.', 8.64]] }

export const plan6 = (rid, vsl = false) => {
  const old = WEEKS[rid], s = SPEC[rid], P = old.phases.length, d = s.hOld - s.h
  const at = [0, ...old.at.slice(1, P + 2).map((t) => +(t - d).toFixed(3))] // hook, phases, stars
  const tStars = at[P + 1], tRest = tStars + REST, tSteps = tStars + STARS_DUR + GAP, tCta = tSteps + KLIKNIJ, tEnd = tSteps + s.o
  const mid = old.talk.find((x) => x.clip === 'm')
  const talk = [
    { a: s.colon - 0.1, b: s.h + 0.12, t0: 0, clip: 'h6' },
    { a: mid.a - d, b: mid.b - d, t0: mid.t0 - d, clip: 'm' },
    ...Object.entries(s.cut).map(([i, clip]) => ({ a: at[+i + 1], b: at[+i + 1] + CUT_LEN, t0: at[+i + 1], clip, silent: true })),
    { a: tSteps - 0.1, b: 999, t0: tSteps, clip: 'o' },
  ]
  if (vsl) {
    const tV = tSteps + VSL.cut + GAP
    talk[talk.length - 1].b = tSteps + VSL.cut
    return {
      ...old, hook: s.hook, cta: s.cta, at, talk, tStars, tRest, tSteps, tCta: tV, tEnd: tV + VSL.len, vsl: true,
      caps: [s.hook, ...old.phases.map((p) => p.say), STARS, STEPS, ...VSL.caps.map((c) => c[0])],
      capAt: [...at, tSteps, ...VSL.caps.map((c) => tV + c[1]), tV + VSL.len],
    }
  }
  return {
    ...old, hook: s.hook, cta: s.cta, at, talk, tStars, tRest, tSteps, tCta, tEnd,
    caps: [s.hook, ...old.phases.map((p) => p.say), STARS, STEPS, `Kliknij, pobierz taki gotowy plan i ${s.cta}.`],
    capAt: [...at, tSteps, tCta, tEnd],
  }
}
