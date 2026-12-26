const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const {title, scenes} = require('./story.json')
const composition = require('./composition.cjs')
const round = t => Math.round(t * 1000) / 1000
const stamp = t => new Date(Math.round(t * 1000)).toISOString().slice(11,23).replace('.',',')
const screens = new Map()
const actions = []
const caps = [[0,3,title]]
let time = 3
function show(t,name) {
  if (!/^[\w-]+$/.test(name) || !fs.existsSync('assets/'+name+'.png')) throw Error('缺少界面图 '+name)
  if (!screens.has(name)) screens.set(name,'shot'+screens.size)
  actions.push("page("+round(t)+",'"+screens.get(name)+"')")
}
function point(x,y) {
  if (![x,y].every(Number.isFinite) || x<0 || y<0 || x>1280 || y>720) throw Error('坐标越界 '+[x,y])
}
show(0,'lib')
for (const [i,s] of scenes.entries()) {
  const {seconds,caption,screen,camera,move,click,hover,typing=[],result} = s
  const fail = msg => {throw Error('镜头 '+(i+1)+' '+msg)}
  if (!Number.isFinite(seconds) || seconds<1.5 || !caption?.trim() || /[\r\n]/.test(caption)) fail('检查时长或字幕')
  if (caption.length>24 || caption.length/seconds>7) console.warn('复核字幕阅读时间',caption)
  if ((move && click) || (hover && !click) || (click && !result)) fail('请明确动作和点击结果')
  const end = round(time+seconds)
  caps.push([time,round(end-.06),caption])
  show(time,screen)
  if (camera) {
    const [k,x,y]=camera
    point(x,y)
    if (!Number.isFinite(k) || k<1 || k>1.7) fail('镜头倍率应在 1–1.7')
    actions.push('cam('+[time,.85,k,x,y]+')')
  }
  let at=round(time+.2)
  if (click || move) {
    const [x,y]=click || move
    point(x,y)
    actions.push('move('+[at,.8,x,y]+')')
    if (hover) show(at+.8,hover)
    at=round(at+1)
    if (click) actions.push('tap('+[at,x,y]+')')
    at=round(at+.08)
  }
  for(const frame of typing) {show(at,frame);at=round(at+.09)}
  if (result) show(at,result)
  if (at>end-.6) fail('动作结束后没有留足反馈时间')
  time=end
}
const duration=round(time+3)
if (duration<30 || duration>60) throw Error('含首尾各 3 秒，共 '+duration+' 秒，请调整分镜到 30–60 秒')
caps.push([time,duration,'skillhub · 让 AI 技能管理更简单'])
const html = composition(caps, screens, actions)
for(const name of ['logo.png','gsap.min.js','score.wav']) fs.accessSync('assets/'+name)
execFileSync('python3', ['music.py', 'assets/score.wav', 'assets/music.wav', String(duration)])
fs.writeFileSync('tour.srt',caps.map(([a,b,c],i)=>[i+1,stamp(a)+' --> '+stamp(b),c,''].join('\n')).join('\n'))
fs.writeFileSync('index.html',html)
fs.writeFileSync('snapshots.txt', [0,...caps.slice(1).map(([a,b])=>round(b-.45)),round(duration-.1)].join(','))
console.log(duration+' s, '+scenes.length+' scenes')
