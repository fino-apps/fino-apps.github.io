// Call once per isolated Chromium page after navigation. Coordinates are CSS pixels.
const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const {setTimeout: hold} = require('node:timers/promises')

module.exports = async function recorder(page) {
  const size = page.viewportSize()
  if (size?.width !== 1280 || size.height !== 720) throw Error('Expected 1280×720 CSS viewport')
  const session = await page.context().newCDPSession(page)
  let x = 640, y = 360

  async function move(target, ms = 650) {
    await target.waitFor({state: 'visible'})
    const box = await target.boundingBox()
    const dx = box.x + box.width/2 - x, dy = box.y + box.height/2 - y
    const start = performance.now()
    for (;;) {
      const t = Math.min(1, (performance.now()-start)/ms)
      const ease = t*t*(3-2*t)
      await page.mouse.move(x+dx*ease, y+dy*ease)
      if (t === 1) break
      await hold(8)
    }
    x += dx
    y += dy
  }

  async function click(target) {
    await move(target)
    await hold(180)
    const hit = await target.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y])
    if (!hit) throw Error('目标移动或被遮挡，请先滚动并等待布局稳定')
    await page.mouse.down()
    await hold(70)
    await page.mouse.up()
    await hold(300)
  }

  async function scene(id, action) {
    if (!/^[a-z0-9_-]+$/.test(id)) throw Error('Invalid scene ID')
    const dir = 'scenes/'+id
    fs.mkdirSync(dir, {recursive: true})
    const temp = fs.mkdtempSync(dir+'/take-')
    const frames = []
    const point = () => [Math.round(x), Math.round(y)]
    const entry = point()
    const receive = event => {
      session.send('Page.screencastFrameAck', {sessionId: event.sessionId}).catch(() => {})
      fs.writeFileSync(temp+'/'+frames.length+'.jpg', Buffer.from(event.data, 'base64'))
      frames.push(event.metadata.timestamp)
    }
    session.on('Page.screencastFrame', receive)
    try {
      await session.send('Page.startScreencast', {format:'jpeg', quality:98, everyNthFrame:1})
      await hold(250)
      await action()
      await hold(350)
    } finally {
      session.off('Page.screencastFrame', receive)
      await session.send('Page.stopScreencast')
    }
    if (!frames.length) throw Error('未收到录屏画面 '+id)
    const count = Math.round((Date.now()/1000-frames[0])*60)
    if (count < 1 || count > 3600) throw Error('检查分镜时长及录屏时钟 '+id)
    let k = 0
    for (let i=0; i<count; i++) {
      while (k+1 < frames.length && frames[k+1]-frames[0] <= i/60) k++
      fs.linkSync(temp+'/'+k+'.jpg', temp+'/frame'+i+'.jpg')
    }
    execFileSync('ffmpeg', ['-v','error','-framerate','60','-i',temp+'/frame%d.jpg',
      '-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',temp+'/screen.mp4'])
    fs.renameSync(temp+'/screen.mp4', dir+'/screen.mp4')
    fs.writeFileSync(dir+'/capture.json', JSON.stringify({entry, exit:point(), frames:count}))
    fs.rmSync(temp, {recursive:true})
  }

  // Browser screencasts omit the system pointer. Reuse the template SVG.
  const svg = fs.readFileSync('template.txt','utf8').match(/<svg id="pointer".*?<\/svg>/s)[0]
  await page.evaluate(({svg,x,y}) => {
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647'
    const layer = host.attachShadow({mode:'closed'})
    layer.innerHTML = svg
    const pointer = layer.firstChild
    pointer.style.cssText = 'position:absolute;width:24px;height:32px;transform-origin:0 0'
    function position(event) {
      pointer.style.left = event.clientX+'px'
      pointer.style.top = event.clientY+'px'
    }
    position({clientX:x,clientY:y})
    document.body.append(host)
    window.addEventListener('pointermove', position, true)
    document.addEventListener('toggle', event => {
      if (event.target.matches('dialog')) {
        const parent = document.querySelector('dialog[open]') || document.body
        parent.append(host)
      }
    }, true)
    window.addEventListener('pointerdown', () => {
      pointer.animate([{transform:'scale(1)'},{transform:'scale(.8)'},{transform:'scale(1)'}],180)
    }, true)
  }, {svg,x,y})
  return {scene, move, click, hold,
    visible: target => target.waitFor({state:'visible'}),
    type: (target,text) => target.pressSequentially(text,{delay:90}),
    scrollTo: async target => {
      await target.evaluate(el => el.scrollIntoView({behavior:'smooth',block:'center'}))
      await hold(900)
    }}
}
