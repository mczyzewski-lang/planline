// Sprawdza, że zadanie dodane przy otwartej klawiaturze (symulowanej) jest widoczne między paskiem dni a paskiem dodawania.
// Uruchom: npx vite --port 5210, potem: node scripts/check-keyboard-add.cjs /tmp/zrzut.png
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.goto('http://localhost:5210/'); await p.waitForTimeout(2000)
  await p.getByText('Kontynuuj bez logowania').click(); await p.waitForTimeout(1000)
  const input = p.locator('.composer input').first()
  for (let i = 1; i <= 12; i++) { await input.fill('Zadanie ' + i); await p.keyboard.press('Enter'); await p.waitForTimeout(80) }
  await p.evaluate(() => { document.documentElement.classList.add('kb-open'); document.documentElement.style.setProperty('--kb-inset', '336px'); window.scrollTo(0, 0) })
  await p.waitForTimeout(300)
  const check = async (title) => {
    await input.fill(title); await p.keyboard.press('Enter'); await p.waitForTimeout(900)
    console.log(title, await p.evaluate((t) => {
      const el = [...document.querySelectorAll('.col--active [data-task-id]')].find((e) => e.textContent.includes(t.replace(/^[0-9:]+ /, '')))
      const r = el.getBoundingClientRect(), c = document.querySelector('.composer').getBoundingClientRect(), s = document.querySelector('.strip').getBoundingClientRect()
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), stripBottom: Math.round(s.bottom), composerTop: Math.round(c.top), visible: r.top >= s.bottom && r.bottom <= c.top }
    }, title))
  }
  await check('Nowe na końcu')
  await p.screenshot({ path: process.argv[2] })
  await check('07:00 Wczesne na górze')
  await check('Jeszcze jedno na końcu')
  await b.close()
})()
