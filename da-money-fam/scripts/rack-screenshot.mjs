import { chromium } from 'playwright'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.dirname(fileURLToPath(import.meta.url)) + '/..'
const outDir =
  process.env.RACK_SHOT_DIR ||
  'C:\\Users\\Pharp\\.grok\\agent-host-daemon\\projects\\c-Users-Pharp-Desktop-DMF-APPS-Site-2\\assets'

const url = process.env.RACK_URL || 'http://localhost:3005/rack?v=17'

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 1024, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
]

const browser = await chromium.launch()
const page = await browser.newPage()

for (const vp of viewports) {
  await page.setViewportSize({ width: vp.width, height: vp.height })
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 })
  await page.waitForTimeout(3500)
  await page.waitForSelector('.rack-piece', { timeout: 15_000 })
  const file = path.join(outDir, `rack-qa-${vp.name}.png`)
  await page.screenshot({ path: file, fullPage: false })
  console.log('wrote', file)
}

// Center item close-up after scroll settles
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 })
await page.waitForTimeout(2000)
const scroller = page.locator('.rack-scroller')
if (await scroller.count()) {
  const idx = 3
  await page.evaluate((i) => {
    const el = document.querySelector('.rack-scroller')
    if (!el) return
    const first = el.querySelector('.rack-piece')
  const w = first?.clientWidth ?? 240
    const gap = 10
    el.scrollLeft = i * (w + gap)
  }, idx)
  await page.waitForTimeout(800)
}
await page.screenshot({
  path: path.join(outDir, 'rack-qa-centered-item.png'),
  fullPage: false,
})
console.log('wrote centered')

const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await browser.close()
if (errors.length) {
  console.error('page errors:', errors)
  process.exit(1)
}