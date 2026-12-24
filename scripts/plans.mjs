// Sprawdza gotowe plany (src/shop/plans/*.json) i treści reklam (src/shop/ads/*.json),
// a potem zapisuje lekki katalog src/shop/catalog.json dla strony i serwera.
// Użycie: node scripts/plans.mjs [id ...]   (bez argumentów: wszystkie + zapis katalogu)
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'shop')
const only = process.argv.slice(2)
const ids = (only.length ? only : readdirSync(path.join(root, 'plans')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))).sort()
const errors = []
const bad = (id, msg) => errors.push(`${id}: ${msg}`)
const str = (v, min, max) => typeof v === 'string' && v.trim() === v && v.length >= min && v.length <= max
const list = (v, min, max) => Array.isArray(v) && v.length >= min && v.length <= max
// długie myślniki, cudzysłowy maszynowe zamiast polskich i wielokropek z trzech kropek zdradzają tekst pisany na szybko
const noDash = (id, where, text) => {
  if (/[\u2013\u2014]/.test(text)) bad(id, `${where}: długi myślnik (użyj zwykłego "-")`)
  if (/\s-\s.*\s-\s.*\s-\s/.test(text)) bad(id, `${where}: za dużo myślników w jednym zdaniu`)
}
const walk = (id, where, v) => {
  if (typeof v === 'string') noDash(id, where, v)
  else if (Array.isArray(v)) v.forEach((x, i) => walk(id, `${where}[${i}]`, x))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(id, `${where}.${k}`, x)
}
const read = (id, file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    bad(id, `${path.basename(path.dirname(file))}/${path.basename(file)}: ${e.message}`)
    return null
  }
}

const catalog = []
for (const id of ids) {
  const p = read(id, path.join(root, 'plans', `${id}.json`))
  if (!p) continue
  walk(id, 'plan', p)
  if (p.id !== id) bad(id, `id "${p.id}" różni się od nazwy pliku`)
  if (!/^\/[a-z0-9-]+$/.test(p.path ?? '')) bad(id, 'path: małe litery, cyfry i myślniki, zaczyna się od /')
  for (const [k, min, max] of [['title', 8, 60], ['head', 3, 40], ['em', 3, 40], ['start', 10, 80], ['goal', 10, 90], ['lead', 60, 260], ['note', 40, 320], ['category', 3, 30], ['productName', 10, 90]])
    if (!str(p[k], min, max)) bad(id, `${k}: tekst ${min}-${max} znaków (jest ${typeof p[k] === 'string' ? p[k].length : typeof p[k]})`)
  for (const [k, n, m, min, max] of [['pains', 3, 3, 30, 140], ['outcomes', 4, 4, 25, 140], ['forWho', 3, 3, 25, 140], ['notFor', 2, 2, 25, 140]])
    if (!list(p[k], n, m) || !p[k].every((x) => str(x, min, max))) bad(id, `${k}: ${n === m ? n : `${n}-${m}`} pozycji po ${min}-${max} znaków`)
  if (!list(p.faq, 4, 5) || !p.faq.every((f) => str(f?.q, 10, 110) && str(f?.a, 40, 420))) bad(id, 'faq: 4-5 pytań {q, a}')
  if (!list(p.phases, 3, 6) || !p.phases.every((f) => str(f?.name, 3, 30) && Number.isInteger(f?.weeks) && f.weeks > 0)) bad(id, 'phases: 3-6 etapów {name, weeks}')
  if (!list(p.weeks, 8, 26)) {
    bad(id, 'weeks: 8-26 tygodni')
    continue
  }
  if (Array.isArray(p.phases) && p.phases.reduce((n, f) => n + (f.weeks || 0), 0) !== p.weeks.length) bad(id, 'suma tygodni w etapach różni się od liczby tygodni')
  const seen = new Set()
  let tasks = 0
  p.weeks.forEach((w, i) => {
    const at = `tydzień ${i + 1}`
    if (!str(w?.name, 3, 40)) bad(id, `${at}: name 3-40 znaków`)
    if (!list(w?.tasks, 2, 8)) return bad(id, `${at}: 2-8 zadań`)
    w.tasks.forEach((t, j) => {
      tasks++
      if (!str(t?.t, 6, 70)) bad(id, `${at}, zadanie ${j + 1}: t 6-70 znaków`)
      if (!str(t?.d, 60, 300)) bad(id, `${at}, zadanie ${j + 1}: d 60-300 znaków (jest ${typeof t?.d === 'string' ? t.d.length : 'brak'})`)
      if (t?.steps !== undefined && !(list(t.steps, 2, 5) && t.steps.every((x) => str(x, 8, 120)))) bad(id, `${at}, zadanie ${j + 1}: steps to 2-5 kroków po 8-120 znaków`)
      if (t?.tpl !== undefined && !str(t.tpl, 80, 900)) bad(id, `${at}, zadanie ${j + 1}: tpl 80-900 znaków (jest ${typeof t.tpl === 'string' ? t.tpl.length : 'zły typ'})`)
      if ((j === 0) !== (t?.star === true)) bad(id, `${at}: gwiazdkę (star: true) ma dokładnie pierwsze zadanie tygodnia`)
      if (t?.t && seen.has(t.t)) bad(id, `${at}: powtórzony tytuł „${t.t}”`)
      seen.add(t?.t)
    })
  })
  catalog.push({ id, path: p.path, category: p.category, title: p.title, productName: p.productName, head: p.head, em: p.em, start: p.start, goal: p.goal, weeks: p.weeks.length, tasks, order: p.order ?? 100 })

  const adsFile = path.join(root, 'ads', `${id}.json`)
  if (!existsSync(adsFile)) {
    bad(id, 'brak pliku ads')
    continue
  }
  const a = read(id, adsFile)
  if (!a) continue
  walk(id, 'ads', a)
  if (!str(a.audience, 30, 300)) bad(id, 'ads.audience: 30-300 znaków')
  if (!list(a.hooks, 8, 10) || !a.hooks.every((h) => str(h?.angle, 3, 30) && str(h?.text, 15, 130))) bad(id, 'ads.hooks: 8-10 pozycji {angle, text 15-130}')
  if (!list(a.ads, 3, 3) || !a.ads.every((x) => str(x?.angle, 3, 30) && str(x?.primary, 150, 900) && str(x?.headline, 10, 40) && str(x?.description, 10, 60) && str(x?.cta, 3, 25))) bad(id, 'ads.ads: 3 reklamy {angle, primary 150-900, headline 10-40, description 10-60, cta}')
  if (!list(a.video, 4, 7) || !a.video.every((s) => str(s?.shot, 10, 160) && str(s?.line, 0, 160))) bad(id, 'ads.video: 4-7 ujęć {shot, line}')
}
const paths = new Set()
for (const c of catalog) {
  if (paths.has(c.path)) bad(c.id, `adres ${c.path} jest już zajęty`)
  paths.add(c.path)
}
if (errors.length) {
  console.error(errors.join('\n'))
  console.error(`\nBłędów: ${errors.length}`)
  process.exit(1)
}
if (!only.length) {
  catalog.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'pl'))
  writeFileSync(path.join(root, 'catalog.json'), JSON.stringify(catalog.map(({ order, ...c }) => c), null, 1) + '\n')
}
console.log(`OK: ${ids.length} ${only.length ? 'sprawdzonych' : 'planów, katalog zapisany'}`)
