// Run from the repository root or pass a local page path.
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const {chromium} = require(require.resolve('playwright', {paths:[process.cwd(), __dirname]}))

async function check(browser, width) {
  const reduce = width === 320
  const page = await browser.newPage({
    viewport: {width, height: 900}, reducedMotion: reduce ? 'reduce' : 'no-preference'
  })
  page.setDefaultTimeout(7500)
  await page.goto(pathToFileURL(process.argv[2] || 'skillhub/index.html').href)
  const buttons = page.locator('.demo-picker button')
  const preview = page.locator('.demo-open video')
  const playing = () => page.waitForFunction(() => {
    const v = document.querySelector('.demo-open video')
    return v.readyState >= 2 && !v.paused
  })
  const items = await buttons.evaluateAll(list => list.map(el => ({...el.dataset, title:el.textContent.trim()})))
  assert(items.length > 1)
  assert.equal(new Set(items.map(item => item.video)).size, items.length)
  await preview.scrollIntoViewIfNeeded()
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (reduce) {
    await buttons.last().click()
    assert(await preview.evaluate(v => v.paused))
    await buttons.first().click()
    await page.click('.demo-toggle')
  }
  for (let i=0; i<items.length; i++) {
    await playing()
    const {preview:clip, video, duration} = items[i]
    const [minutes, seconds] = duration.split(':').map(Number)
    const actual = await preview.evaluate(v => [v.src, v.poster, v.duration, v.muted])
    assert(actual[0].endsWith('/'+clip+'.mp4') && actual[1].endsWith('/'+video+'.webp'))
    assert(actual[3] && Math.abs(actual[2]-minutes*60-seconds) < 1)
    assert.equal(await page.innerText('.demo-badge span'), duration)
    await preview.evaluate(v => { v.currentTime = v.duration-.2 })
    await page.waitForFunction(index =>
      document.querySelectorAll('.demo-picker button')[index].getAttribute('aria-pressed') === 'true',
      (i+1)%items.length)
  }
  await playing()
  await page.click('.demo-toggle')
  await buttons.last().click()
  assert(await preview.evaluate(v => v.paused))
  await page.click('.demo-toggle')
  await playing()
  await page.click('.demo-open')
  const last = items.at(-1)
  await page.waitForFunction(name => {
    const v = document.querySelector('.demo-dialog video')
    return v.src.endsWith('/'+name+'.mp4') && !v.paused && v.readyState >= 2
  }, last.video)
  assert.equal(await page.locator('.demo-dialog').getAttribute('aria-label'), last.title)
  assert(await preview.evaluate(v => v.paused))
  await page.click('.demo-close')
  await playing()
  await page.close()
  console.log(width, items.length, 'videos passed')
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.HYPERFRAMES_BROWSER_PATH})
  try {
    for (const width of [1440,390,320]) await check(browser, width)
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
