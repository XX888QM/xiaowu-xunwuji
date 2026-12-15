// “全屋”里的房间路牌。按投影从左往右排，引线不交叉，也不挡底下的两个角按钮。
const draw = require('../draw')
const theme = require('../theme')
const { roomPins } = require('../room3d')

function layoutMap(board) {
  const pins = roomPins(board)
  const buttons = []
  const gap = 8
  const width = Math.min(80, Math.floor((board.w - 28 - gap * 3) / 4))
  const height = 44
  const upperY = Math.min.apply(null, pins.map(function (p) { return p.y }))
  const lowerY = Math.max.apply(null, pins.map(function (p) { return p.y }))
  const space = Math.min(96, board.h * 0.14)
  ;[true, false].forEach(function (upper) {
    const row = pins.filter(function (p) { return p.upper === upper }).sort(function (a, b) { return a.x - b.x })
    const start = board.x + (board.w - (width + gap) * row.length + gap) / 2
    const y = upper ? Math.max(board.y + 10, upperY - height - space)
      : Math.min(board.y + board.h - 72 - height, lowerY + space)
    row.forEach(function (p, i) {
      buttons.push({ x: Math.round(start + (width + gap) * i), y: Math.round(y), w: width, h: height, pin: p })
    })
  })
  return buttons
}

function paintMap(ctx, buttons, clues, chosenRoom, pressed) {
  ctx.save()
  ctx.lineCap = 'round'
  buttons.forEach(function (b) {
    const p = b.pin
    ctx.beginPath()
    ctx.moveTo(b.x + b.w / 2, b.y + b.h / 2)
    ctx.lineTo(p.x, p.y)
    draw.strokeInk(ctx, 4)
    ctx.strokeStyle = theme.paper
    ctx.lineWidth = 1.8
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2)
    ctx.fillStyle = chosenRoom === p.id ? theme.butter : theme.paper
    ctx.fill()
    draw.strokeInk(ctx, 2)
  })
  buttons.forEach(function (b) {
    const p = b.pin
    const done = clues.cleared(p.id)
    const skin = done ? 'moss' : chosenRoom === p.id ? 'butter' : 'paper'
    draw.button(ctx, b, p.name, { fill: skin, radius: 14, pressed: pressed === 'room-' + p.id })
    if (done) {
      ctx.save()
      ctx.translate(b.x + b.w - 5, b.y + 5)
      ctx.beginPath()
      ctx.arc(0, 0, 9, 0, Math.PI * 2)
      ctx.fillStyle = theme.moss
      ctx.fill()
      draw.strokeInk(ctx, 2)
      ctx.scale(0.55, 0.55)
      draw.drawCheck(ctx, 0, 0)
      ctx.restore()
    }
  })
  ctx.restore()
}

module.exports = { layoutMap, paintMap }
