// Run from the generated project. Resolve Playwright from the caller's project.
const {chromium} = require(require.resolve('playwright', {paths:[process.cwd(),__dirname]}))
const {pathToFileURL} = require('node:url')
const path = require('node:path')
async function check() {
  const browser = await chromium.launch({executablePath:process.env.HYPERFRAMES_BROWSER_PATH})
  try {
    const p = await browser.newPage({viewport:{width:1920,height:1080}})
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    await p.goto(pathToFileURL(path.resolve('index.html')).href)
    const result = await p.evaluate(async () => {
      await document.fonts.ready
      const tl = window.__timelines.tour
      const total = Number(document.querySelector('main').dataset.duration)
      const failures = []
      if (Math.abs(tl.duration()-total) > 1/60) failures.push('时间线长度不符')
      for (const img of document.images) if (!img.naturalWidth) failures.push(img.src)
      for (const el of document.querySelectorAll('.caption')) {
        tl.seek(+el.dataset.start + .4)
        const span=el.querySelector('span')
        const r=span.getBoundingClientRect()
        if (r.left<64 || r.right>1856 || r.bottom>1080 || !Number(getComputedStyle(span).opacity)) failures.push(el.textContent)
      }
      const clicks = [...document.scripts].flatMap(script =>
        [...script.textContent.matchAll(/\btap\(([\d.]+),([\d.]+),([\d.]+)\)/g)])
      for (const [,time,x,y] of clicks) {
        tl.seek(+time)
        const cursor=document.querySelector('#pointer')
        const r=cursor.getBoundingClientRect()
        const desk=document.querySelector('#desk').getBoundingClientRect()
        if (+time>=total-3 || r.x<desk.left || r.x>desk.right || r.y<desk.top || r.y>desk.bottom ||
            Math.hypot(gsap.getProperty(cursor,'x')-x,gsap.getProperty(cursor,'y')-y)>4)
          failures.push('请复核点击落点 '+time+'s')
      }
      tl.seek(total-.1)
      if (Number(getComputedStyle(document.querySelector('#finish')).opacity)<.99) failures.push('片尾缺失')
      return {total,failures}
    })
    errors.push(...result.failures)
    if (errors.length) throw Error(errors.join('\n'))
    console.log(result.total+' 秒，时间线、图片、字幕边界及尾板通过')
  } finally {await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
