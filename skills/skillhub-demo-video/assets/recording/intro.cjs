const {chromium} = require('playwright')
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const composition = require('./composition.cjs')

async function render() {
  const {title} = require('./project.json')
  const html = composition([[0,3,title],[6,9,'']], [['lib','shot0']], ["page(0,'shot0')"])
  const browser = await chromium.launch({executablePath:process.env.HYPERFRAMES_BROWSER_PATH})
  const dir = fs.mkdtempSync('build/intro-')
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080}})
    await page.goto(pathToFileURL(process.cwd()+'/template.txt').href)
    await page.setContent(html)
    await page.evaluate(async () => {
      await document.fonts.ready
      await document.querySelector('#shot0').decode()
      if (document.querySelector('#c0 span').getBoundingClientRect().width > 1792) {
        throw Error('片头标题超宽，请缩短 title')
      }
    })
    for (let frame=0; frame<180; frame++) {
      await page.evaluate(t => { window.__timelines.tour.seek(t) }, frame/60)
      await page.screenshot({path:dir+'/'+frame+'.jpg', quality:98})
    }
    execFileSync('ffmpeg', ['-v','error','-framerate','60','-i',dir+'/%d.jpg','-an',
      '-c:v','libx264','-preset','veryfast','-crf','15','-bf','0','-pix_fmt','yuv420p',
      '-video_track_timescale','60000',dir+'/lead.mp4'])
    fs.renameSync(dir+'/lead.mp4','build/lead.mp4')
  } finally {
    fs.rmSync(dir,{recursive:true})
    await browser.close()
  }
}
render().catch(error => { console.error(error); process.exitCode = 1 })
