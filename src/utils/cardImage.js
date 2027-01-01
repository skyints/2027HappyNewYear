const SERIF = '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif'
const DISPLAY = '"Bodoni Moda", Didot, Georgia, serif'
const MONO = '"IBM Plex Mono", Consolas, monospace'

function wrapText(ctx, text, maxWidth) {
  const lines = []
  text.split('\n').forEach((para) => {
    let line = ''
    for (const ch of para) {
      if (ctx.measureText(line + ch).width > maxWidth && line) {
        lines.push(line)
        line = ch
      } else {
        line += ch
      }
    }
    lines.push(line)
  })
  return lines
}

export function renderCardImage(data) {
  const W = 1080
  const H = 1440
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')

  // 素纸
  g.fillStyle = '#f3eee3'
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#fbf6ea'
  g.fillRect(64, 64, W - 128, H - 128)
  g.strokeStyle = '#1b1714'
  g.lineWidth = 2
  g.strokeRect(64, 64, W - 128, H - 128)

  const left = 130
  const right = W - 130

  // 页眉
  g.textBaseline = 'alphabetic'
  g.textAlign = 'left'
  g.fillStyle = '#8c8277'
  g.font = `22px ${MONO}`
  g.fillText('2027.02.06 · 丁未羊年', left, 150)

  // 朱红印章
  g.save()
  g.translate(right - 48, 132)
  g.rotate(-0.07)
  g.fillStyle = '#c4312b'
  g.fillRect(-48, -48, 96, 96)
  g.strokeStyle = 'rgba(255,246,232,0.45)'
  g.lineWidth = 3
  g.strokeRect(-40, -40, 80, 80)
  g.fillStyle = '#fff6e8'
  g.font = `700 40px ${SERIF}`
  g.textAlign = 'center'
  g.fillText('丁未', 0, 15)
  g.restore()

  g.strokeStyle = 'rgba(27, 23, 20, 0.2)'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(left, 186)
  g.lineTo(right, 186)
  g.stroke()

  // 大数字
  g.textAlign = 'right'
  g.fillStyle = '#c4312b'
  g.font = `800 216px ${DISPLAY}`
  g.fillText('2027', right, 402)

  g.textAlign = 'left'
  g.fillStyle = '#1b1714'
  g.font = `900 64px ${SERIF}`
  g.fillText('新年快乐', left, 492)

  // 信笺区
  g.strokeStyle = 'rgba(27, 23, 20, 0.42)'
  g.lineWidth = 1.5
  g.beginPath()
  g.moveTo(left, 552)
  g.lineTo(right, 552)
  g.stroke()

  g.fillStyle = '#c4312b'
  g.font = `700 38px ${SERIF}`
  g.fillText(`${data.recipient}：`, left, 628)

  g.fillStyle = '#1b1714'
  g.font = `34px ${SERIF}`
  const lines = wrapText(g, data.message, right - left)
  let y = 710
  for (const line of lines.slice(0, 8)) {
    g.fillText(line, left, y)
    y += 62
  }

  g.textAlign = 'right'
  g.fillStyle = '#5e554c'
  g.font = `30px ${SERIF}`
  g.fillText(`—— ${data.sender}`, right, 1130)

  // 页脚
  g.strokeStyle = 'rgba(27, 23, 20, 0.2)'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(left, 1220)
  g.lineTo(right, 1220)
  g.stroke()

  g.textAlign = 'left'
  g.fillStyle = '#5e554c'
  g.font = `26px ${SERIF}`
  g.fillText('旧年翻篇，新年落笔', left, 1280)
  g.textAlign = 'right'
  g.fillStyle = '#8c8277'
  g.font = `20px ${MONO}`
  g.fillText('SKYINTS / 2027', right, 1280)

  return c
}
