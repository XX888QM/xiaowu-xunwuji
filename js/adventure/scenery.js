const ui = require('../ui-meta')

const BUNTING = ['#EB6963', '#FFCB52', '#47B6A4', '#FFF4CB', '#75BADD']

function scenery(ctx, board, clock, night, depth) {
  const { x, y, w, h } = board
  const edge = Math.min(h * 0.46, w * depth)
  const margin = h * 0.5 - edge
  ctx.save()
  ctx.translate(x, y)
  if (margin > 28) {
    ctx.save()
    ctx.translate(w / 2, h / 2 + edge * 0.95 + Math.min(margin * 0.35, 28))
    ctx.scale(1, 0.112)
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.46)
    shade.addColorStop(0, 'rgba(86,38,53,0.21)')
    shade.addColorStop(0.55, 'rgba(86,38,53,0.11)')
    shade.addColorStop(1, 'rgba(86,38,53,0)')
    ctx.fillStyle = shade
    ctx.fillRect(-w / 2, -w / 2, w, w)
    ctx.restore()
  }
  if (margin > 48) {
    const drop = Math.min(50, margin * 0.45)
    const size = Math.min(26, w * 0.06, margin * 0.32)
    const line = night > 0.4 ? '#E2C9BE' : '#A85C3E'
    ctx.beginPath()
    ctx.moveTo(-2, 4)
    ctx.quadraticCurveTo(w / 2, drop * 2 + 4, w + 2, 4)
    ctx.strokeStyle = line
    ctx.lineWidth = 1.4
    ctx.stroke()
    for (let i = 0; i < 11; i++) {
      const u = (i + 0.5) / 11
      ctx.save()
      ctx.translate(w * u, 4 + 4 * u * (1 - u) * drop)
      ctx.rotate(Math.atan((1 - 2 * u) * 4 * drop / w) + Math.sin(clock * 1.65 + i * 0.53) * 0.072)
      if (night > 0.01) {
        const glow = ctx.createRadialGradient(0, size * 0.4, 0, 0, size * 0.4, size * 1.4)
        glow.addColorStop(0, 'rgba(255,234,150,' + night * 0.84 + ')')
        glow.addColorStop(1, 'rgba(255,246,174,0)')
        ctx.fillStyle = glow
        ctx.fillRect(-size * 1.4, -size, size * 2.8, size * 2.8)
      }
      ctx.beginPath()
      ctx.moveTo(-size / 2, 0)
      ctx.lineTo(size / 2, 0)
      ctx.lineTo(size * 0.16, size * 0.98)
      ctx.quadraticCurveTo(0, size * 1.23, -size * 0.16, size * 0.98)
      ctx.closePath()
      ctx.fillStyle = BUNTING[(i + 3) % 5]
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(91,54,34,0.48)'
      ctx.stroke()
      if (i % 3 === 2) ui.star5(ctx, 0, size * 0.32, size * 0.15, '#FFF8D3')
      ctx.restore()
    }
  }
  if (night > 0.01) {
    for (let i = 0; i < 24; i++) {
      ctx.globalAlpha = night * (0.6 + Math.sin(i * 1.19 + clock * 1.73) * 0.38)
      const x0 = w * ((0.22 + i * 0.618) % 1)
      const y0 = (i % 2 ? 0.1 : 0.86) * h + Math.sin(i * 3.71) * h * 0.071
      ctx.fillStyle = '#FFF1AA'
      ctx.beginPath()
      ctx.arc(x0, y0, 0.9 + i % 3 * 0.48, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

module.exports = { scenery }
