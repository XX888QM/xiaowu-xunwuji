// 六栋小屋共用的旅行册。选中一枚可以预览，再回选房页决定是否出发。
const { HOUSES } = require('../game/achievements')
const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')

const TINT = ['#FFE0A8', '#ADE5EF', '#BCE4B7', '#B8D4FA', '#DCE8FF', '#FEC5D8']
const NAMES = ['花园来信', '灯塔之约', '蘑菇旅店', '阳光小巴', '雪山初见', '樱桃茶会']
const NOTES = [
  '第一封信，寄给种下这片花园的人。', '别担心，灯塔会等最后一艘小船回家。',
  '敲敲红蘑菇，小松鼠给你留了一间房。', '小巴绕个弯，带你看完城里所有的晚霞。',
  '堆完雪人，把围巾也借给它吧。', '蛋糕顶上的那颗樱桃，特意留给你。',
]

function layoutPassport(w, h, safe) {
  const top = safe.top + 5
  const bottom = h - Math.max(10, safe.bottom) - 12
  const width = Math.min(476, w - 32)
  const left = (w - width) / 2
  const tight = bottom - top < 555
  const cta = { x: left + 4, y: bottom - (tight ? 48 : 58), w: width - 8, h: tight ? 48 : 58 }
  const back = { x: left, y: top, w: 48, h: 48 }
  const room = cta.y - (top + 54) - (tight ? 10 : 20)
  const gutter = tight ? 6 : 12
  const cellW = (width - gutter * 2) / 3
  const cellH = Math.min(164, Math.floor((room - gutter * 2) * 0.291))
  const start = cta.y - (tight ? 10 : 20) - 2 * cellH - gutter
  const cells = HOUSES.map(function (house, i) {
    return { id: house.id, x: left + (i % 3) * (cellW + gutter), y: start + Math.floor(i / 3) * (cellH + gutter), w: cellW, h: cellH }
  })
  const hero = { x: left, y: top + 54, w: width, h: start - (top + 54) - gutter }
  return { cells, back, cta, hero, tight }
}

function stamp(ctx, images, house, cx, cy, size) {
  return ui.menuArt(ctx, images, 'stamp-' + house, cx, cy, size) ||
    ui.menuArt(ctx, images, 'compass', cx, cy, size)
}

// 纸张沿边打孔，邮票中间放微缩景观。没有收藏的邮票仍可预览轮廓。
function postmark(ctx, img, i, cell, owned, active) {
  const x = cell.x
  const y = cell.y
  const w = cell.w
  const h = cell.h
  const mid = x + w / 2
  const size = Math.min(w - 18, h - 31, 112)
  const plateH = h - 22
  draw.roundRect(ctx, x, y + 3, w, h - 3, 15)
  ctx.fillStyle = active ? '#18554D' : '#CFBDA6'
  ctx.fill()
  draw.roundRect(ctx, x, y, w, h - 3, 15)
  ctx.fillStyle = active ? theme.teal : theme.paper
  ctx.fill()
  draw.roundRect(ctx, x + 4, y + 4, w - 8, plateH - 8, 12)
  ctx.fillStyle = owned || active ? TINT[i] : '#EDE5D7'
  ctx.fill()
  const cy = y + plateH / 2
  ctx.save()
  ctx.globalAlpha *= owned || active ? 1 : 0.6
  stamp(ctx, img, cell.id, mid, cy, size)
  ctx.restore()
  for (let j = 1; j < 9; j++) {
    ctx.beginPath()
    ctx.arc(x + j * w / 9, y + plateH - 3, 1.55, 0, 2 * Math.PI)
    ctx.fillStyle = active ? theme.teal : theme.paper
    ctx.fill()
  }
  if (owned) {
    const cx = x + w - 12
    ctx.beginPath()
    ctx.arc(cx, y + 12, 10, 0, 2 * Math.PI)
    ctx.fillStyle = theme.teal
    ctx.fill()
    ctx.strokeStyle = theme.paper
    ctx.lineWidth = 2
    ctx.stroke()
    icon(ctx, 'check', cx, y + 12, 14, theme.white, 3)
  }
  ui.label(ctx, HOUSES[i].name, mid, y + h - 15, w - 10, w < 100 ? 13 : 15, active ? theme.white : theme.ink)
}

// 明信片的双色斜纹沿纸边连续排列。高屏多留出一行这栋小屋寄来的话。
function letterEdge(ctx, b) {
  for (let i = 0; i * 17 < b.w + 14; i++) {
    const x = b.x + i * 17
    ctx.fillStyle = i % 2 ? '#E47A5E' : '#4E9E98'
    for (const y of [b.y + 2, b.y + b.h - 9]) {
      ctx.beginPath()
      ctx.moveTo(x - 5, y)
      ctx.lineTo(x + 4, y)
      ctx.lineTo(x - 1, y + 7)
      ctx.lineTo(x - 10, y + 7)
      ctx.closePath()
      ctx.fill()
    }
  }
}

function drawPassport(ctx, app, L, book, index, press, age) {
  const { width: w, height: h } = app.platform
  ui.backdrop(app.platform, ctx, w, h)
  ui.pageHeader(ctx, L.back, w, '旅行册', press === 'back')
  const house = HOUSES[index]
  const stamps = book.houses
  const unknown = book.unknown.includes(house.id)
  const owned = stamps.includes(house.id)
  const b = L.hero
  const letter = b.h >= 203
  const cy = b.y + b.h * 0.5 - (letter ? 18 : 0)
  const im = Math.min(b.w * 0.44, b.h * (letter ? 0.66 : 0.79), 204)
  const ix = b.x + 8 + im * 0.5
  const x = ix + im / 2 + 9
  const tw = b.x + b.w - x - 10
  const gold = stamps.length === HOUSES.length
  const badgeY = L.back.y + 24
  draw.capsule(ctx, { x: w - L.back.x - 74, y: badgeY - 16, w: 74, h: 32 }, gold ? theme.butter : theme.paper)
  icon(ctx, 'badge-check', w - L.back.x - 55, badgeY, 19, theme.teal)
  ui.label(ctx, book.unknown.length ? '待查' : stamps.length + '/' + HOUSES.length, w - L.back.x - 27, badgeY, 38, 15, theme.teal)
  draw.card(ctx, b.x, b.y, b.w, b.h, 24, theme.paper)
  ctx.save()
  draw.roundRect(ctx, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 22)
  ctx.clip()
  const light = ctx.createRadialGradient(ix, cy, 0, ix, cy, im * 0.83)
  light.addColorStop(0, TINT[index])
  light.addColorStop(1, theme.paper)
  ctx.fillStyle = light
  ctx.fillRect(b.x, b.y, b.w, b.h)
  letterEdge(ctx, b)
  if (letter) {
    const line = b.y + b.h - 64
    ctx.fillStyle = '#E6CFAB'
    for (let x = b.x + 18; x < b.x + b.w - 18; x += 7) ctx.fillRect(x, line, 4, 1.5)
    ui.label(ctx, NOTES[index], b.x + b.w / 2, line + 24, b.w - 36, 15, theme.teal, 'center', 600)
  }
  draw.star(ctx, ix - im * 0.42, cy - im * 0.27, im * 0.044, theme.butter)
  draw.star(ctx, ix + im * 0.38, cy - im * 0.37, im * 0.04, theme.sky)
  const appear = ui.outBack(age * 4)
  stamp(ctx, app.images, house.id, ix, cy - Math.sin(age * 2.6) * 2, im * (0.84 + 0.16 * appear))
  ctx.restore()
  const gap = Math.min(31, b.h * 0.21)
  const state = unknown ? '待确认' : owned ? '已盖章' : '待收集'
  ui.label(ctx, '第 ' + (index + 1) + ' 站  ·  ' + state, x, cy - gap * 1.54, tw, 14, owned ? theme.teal : '#985113', 'left')
  ui.label(ctx, NAMES[index], x, cy - gap * 0.48, tw, L.tight ? 20 : 25, theme.ink, 'left', 800)
  const lines = unknown ? ['暂时读不到记录', '请稍后重开旅行册'] : gold ? ['六屋纪念章已集齐', '随时回来看看吧'] : owned ? ['这枚章已收好', '再去别的小屋看看'] : ['按顺序各找一件', '再通关就能盖章']
  ui.label(ctx, lines[0], x, cy + gap * 0.68, tw, L.tight ? 13 : 15, theme.inkSoft, 'left', 600)
  ui.label(ctx, lines[1], x, cy + gap * 1.5, tw, L.tight ? 13 : 15, theme.inkSoft, 'left', 600)
  for (const [i, cell] of L.cells.entries()) {
    draw.pressable(ctx, cell, press === cell.id, function () {
      postmark(ctx, app.images, i, cell, stamps.includes(cell.id), index === i)
    })
  }
  draw.button(ctx, L.cta, '去' + house.name, { fill: 'pop', pressed: press === 'choose' })
}

function passportHit(e, L) {
  if (draw.hit(e.x, e.y, L.back)) return 'back'
  if (draw.hit(e.x, e.y, L.cta)) return 'choose'
  const cell = L.cells.find(c => draw.hit(e.x, e.y, c))
  return cell ? cell.id : ''
}

module.exports = { layoutPassport, drawPassport, passportHit, stamp }
