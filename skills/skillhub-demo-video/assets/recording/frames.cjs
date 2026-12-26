// One transparent desktop frame per caption, using the original template CSS.
const {chromium} = require('playwright')
const fs = require('node:fs')

async function render() {
  const browser = await chromium.launch({executablePath: process.env.HYPERFRAMES_BROWSER_PATH})
  try {
    const page = await browser.newPage({viewport: {width: 1920, height: 1080}})
    const css = fs.readFileSync('template.txt', 'utf8').split('<style>')[1].split('</style>')[0]
    await page.setContent(`<style>${css}
      #tour {clip-path:path(evenodd, "M0 0H1920V1080H0Z M186 44H1734Q1760 44 1760 70V918Q1760 944 1734 944H186Q160 944 160 918V70Q160 44 186 44Z")}
      .caption span {opacity:1}
    </style><div id="tour"><div id="desk"></div><div class="caption"><span></span></div></div>`)
    const label = page.locator('.caption span')
    for (const {id, caption} of require('./project.json').scenes.slice(1, -1)) {
      await label.evaluate((el, text) => { el.textContent = text }, caption || '')
      if (await label.evaluate(el => el.scrollWidth > 1792)) throw Error('字幕超宽 ' + id)
      await page.screenshot({path: 'build/'+id+'.png', omitBackground: true})
    }
  } finally {
    await browser.close()
  }
}
render().catch(error => { console.error(error); process.exitCode = 1 })
