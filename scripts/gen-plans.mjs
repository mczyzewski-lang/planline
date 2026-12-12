// Buduje dane gotowych planów (src/shop/plan*.ts) z list tygodni w reels/.
// Uruchom: node scripts/gen-plans.mjs
import { writeFileSync } from 'node:fs'
import { LISTS } from '../reels/weeks-lists.js'
import * as DATA from '../reels/weeks-data.js'

const src = Object.values(DATA).find((v) => v && v.w1 && v.w3)
const OUT = {
  w1: { file: 'planFirma', name: 'PLAN_FIRMA', id: 'plan-firma', title: 'Firma usługowa, która zarabia' },
  w2: { file: 'planB2B', name: 'PLAN_B2B', id: 'plan-b2b', title: 'Pierwsi klienci B2B' },
  w3: { file: 'planEtat', name: 'PLAN_ETAT', id: 'plan-etat', title: 'Z etatu na własną firmę' },
}
for (const [key, o] of Object.entries(OUT)) {
  const d = src[key]
  const plan = {
    id: o.id,
    title: o.title,
    start: d.start,
    goal: d.goal,
    phases: d.phases.map((p) => ({ name: p.name, weeks: p.weeks.length })),
    weeks: LISTS[key].map(([name, ...tasks]) => ({ name: name.replace(/^#/, ''), tasks })),
  }
  if (plan.phases.reduce((n, p) => n + p.weeks, 0) !== plan.weeks.length) throw new Error(`${key}: liczba tygodni się nie zgadza`)
  writeFileSync(
    new URL(`../src/shop/${o.file}.ts`, import.meta.url),
    `// Wygenerowane z reels/weeks-lists.js (plan „${o.title}”). „*” na początku = zadanie priorytetowe tygodnia.\nexport const ${o.name} = ${JSON.stringify(plan, null, 2)} as const\n`,
  )
  console.log(o.file, plan.weeks.length, 'tyg.', plan.weeks.reduce((n, w) => n + w.tasks.length, 0), 'zadań')
}
