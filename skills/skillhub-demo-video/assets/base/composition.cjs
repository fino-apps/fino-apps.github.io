const fs = require('node:fs')

function escape(text) {
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}

// Both renderers use the same timeline, opener and brand treatment.
module.exports = function composition(caps, screens, actions) {
  const title = caps[0][2]
  if (typeof title !== 'string' || !title.trim() || /[\r\n]/.test(title)) {
    throw Error('请填写单行的本期 title')
  }
  if (/skillhub/i.test(title.replaceAll('skillhub',''))) throw Error('品牌名称请用小写 skillhub')
  const [time, duration] = caps.at(-1)
  const round = t => Math.round(t * 1000) / 1000
  const values = {
    TOTAL_SECONDS:duration, DESKTOP_SECONDS:round(time+.4), DESK_OUT:round(time-.14),
    END_IN:round(time+.06), BRAND_IN:round(time+.55),
    ACTIONS:actions.join('\n'), TIMES:JSON.stringify(caps).replaceAll('<','\\u003c'),
    SCREENS:[...screens].map(([n,id])=>`<img class="ui" id="${id}" src="assets/${n}.png">`).join('\n'),
    CAPTIONS:caps.slice(0,-1).map(([a,b,c],i) => {
      const text = i === 0 ? escape(c).replaceAll('skillhub','<b>skillhub</b>') : escape(c)
      return `<div id="c${i}" class="clip caption" data-start="${a}" data-duration="${round(b-a)}" data-track-index="2"><span>${text}</span></div>`
    }).join('\n')
  }
  return fs.readFileSync('template.txt','utf8').replace(/\b[A-Z_]{4,}\b/g,k=>values[k]??k)
}
