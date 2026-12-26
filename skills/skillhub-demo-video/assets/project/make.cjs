const fs=require('fs')
let caps=[[0,3,'一个 skillhub，管理所有 AI Skills'],[3.08,6.91,'WorkBuddy 市场里的 ego-browser，是官方原版吗？'],[7,10,'在 skillhub 搜索 ego-browser。'],[10.05,13.95,'认准官方仓库 citrolabs/ego-lite。'],[14,16.94,'市场版增加了审批、审计和结果验证。'],[17,19.35,'选中官方原版，保存到技能库。'],[19.4,21.98,'添加到 WorkBuddy。'],[22.02,24.86,'官方原版出现在「用户自定义」。'],[24.9,26.95,'市场增强版也保留着。'],[27,31.95,'在「我的助手」里打开技能详情，直接复制示例。'],[32.04,36.98,'粘贴到 WorkBuddy，先了解技能能做什么。'],[37,40,'skillhub · 让 AI 技能管理更简单']]
const [endStart, duration] = caps.at(-1)
if (caps[0][0] !== 0 || caps.some(([a,b],i) => !(a < b) || (i && a < caps[i-1][1]))) {
  throw Error('字幕须从 0 秒开始，按顺序排列且不能重叠')
}
if (Math.abs(duration - endStart - 3) > 0.001) throw Error('请给品牌尾板保留最后 3 秒')
const seconds = offset => Number((endStart + offset).toFixed(3))
const stamp=t=>new Date(t*1000).toISOString().slice(11,23).replace('.',',')
fs.writeFileSync('tour.srt',caps.map(([a,b,c],i)=>i+1+'\n'+stamp(a)+' --> '+stamp(b)+'\n'+c+'\n').join('\n'))
fs.writeFileSync('SCRIPT.md',caps.map(([a,b,c])=>a+'–'+b+'  '+c).join('\n\n'))
let names=['lib','rank','focus',...Array.from({length:11},(_,i)=>'type'+i),'result','hover','preview','vers','sel','installer','target','confirm','done','newwb','market','newwbdetail','success']
let html=fs.readFileSync('template.txt','utf8')
  .replaceAll('TOTAL_SECONDS', duration)
  .replace('DESKTOP_SECONDS', seconds(.4))
  .replace('DESK_OUT', seconds(-.14))
  .replace('END_IN', seconds(.06))
  .replace('BRAND_IN', seconds(.55))
  .replace('SCREENS',names.map(n=>'<img id="'+n+'" class="ui" src="assets/'+n+'.png">').join('')).replace('CAPTIONS',caps.slice(0,-1).map(([a,b,c],i)=>'<div id="c'+i+'" class="clip caption" data-start="'+a+'" data-duration="'+(b-a).toFixed(2)+'" data-track-index="2"><span>'+c+'</span></div>').join('')).replace('TIMES',JSON.stringify(caps))
fs.writeFileSync('index.html',html.replace('一个 skillhub，','一个 <b>skillhub</b>，'))
