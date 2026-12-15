const theme = require('../../theme')
const draw = require('../../draw')
const { EASES } = require('../../motion')
const { clamp } = require('../../ui-meta')
const { sfx } = require('../../content')

const FLY_TIME = 0.55 // 物品飞进收纳盒
const LID_OPEN = 0.18 // 盒盖弹开
const LID_CLOSE = 0.12 // 盒盖“咔哒”合上

function createCrates(platform, images, round, crateColors, fx) {
  const { mine, mystery, unknownMode } = round
  let cells = []
  let fxClock = 0
  const boxes = []
  const boxById = {}
  function makeBox(id, name) {
    return {
      id: id, name: name, total: 0, shown: 0, pending: 0, label: '', revealed: false,
      openAt: -9, closeAt: -8, bumpAt: -9, fullAt: -9, fullClock: -9, full: false, hopAt: -9, dropAt: 0, index: 0, color: null,
      look: { face: '', lid: '', open: 0, image: null, known: false, label: '', badge: 0, flash: 0, squash: 0, dy: 0, alpha: 1, bump: 0 },
    }
  }
  mine.forEach(function (item) {
    // 每条谜语对应一个固定盒子，先找到第几个都能飞回正确的位置。
    let b = boxById[item.id]
    if (!b) {
      b = makeBox(item.id, item.name)
      boxById[item.id] = b
      boxes.push(b)
    }
    b.total += 1
  })
  boxes.forEach(function (b, i) {
    b.index = i
    b.color = crateColors[i % crateColors.length]
    b.dropAt = 0.1 + i * 0.07
    b.label = mystery ? '谜 ' + (i + 1) : unknownMode ? '' : '0/' + b.total
  })

  const flyers = []
  for (let i = 0; i < 16; i++) flyers.push({ on: false, item: null, box: null, t: 0, x0: 0, y0: 0, s0: 40, dir: 1, trail: 0 })
  const fly = { x: 0, y: 0, size: 0, rot: 0, u: 0, alpha: 1 }

  function namesVisible() {
    if (round.mode === 'checklist' || round.mode === 'relay') return true
    if (round.mode === 'memory') return round.memoryLeft > 0
    return false
  }

  function lidOpen(b, now) {
    if (b.closeAt > b.openAt) {
      const u = (now - b.closeAt) / LID_CLOSE
      return u >= 1 ? 0 : 1 - u * u
    }
    const u = (now - b.openAt) / LID_OPEN
    return u <= 0 ? 0 : u >= 1 ? 1 : EASES.outBack(u)
  }

  function crateLook(b) {
    const now = fxClock
    const o = b.look
    o.face = b.color[0]
    o.lid = b.color[1]
    o.open = lidOpen(b, now)
    o.known = unknownMode ? b.revealed : (namesVisible() || b.shown > 0)
    o.image = b.id ? images[b.id] : null
    o.label = b.label
    const tb = now - b.bumpAt
    o.bump = tb >= 0 && tb < 0.5 ? Math.max(0, Math.exp(-tb * 7) * Math.cos(tb * 16)) : 0
    const tc = now - b.closeAt - LID_CLOSE * 0.6
    o.squash = b.closeAt > b.openAt && tc >= 0 && tc < 0.45 ? Math.exp(-tc * 9) * Math.cos(tc * 24) : 0
    const tf = now - b.fullAt
    // 装满的光按真实时间走（过关慢动作里也只亮一下，不拖长）
    const tl = round.clock - b.fullClock
    o.flash = b.full && tl >= 0 && tl < 0.6 ? Math.exp(-tl * 6) * (1 - tl / 0.6) : 0
    o.badge = b.full ? (tf >= 0.3 ? 1 : EASES.outBack(Math.max(0, tf) / 0.3)) : 0
    // 开局一个个落到木板上（只落 18px、从 0.85 倍长到 1 倍，不从顶栏里掉出来）；过关时一起跳
    const td = now - b.dropAt
    const drop = td <= 0 ? 0 : td < 0.45 ? EASES.outBack(td / 0.45) : 1
    o.alpha = td <= 0 ? 0 : Math.min(1, td * 6)
    o.dy = -(1 - drop) * 18
    o.scale = 0.85 + 0.15 * Math.min(1, drop)
    const th = now - b.hopAt
    if (th >= 0 && th < 0.7) o.dy -= Math.abs(Math.sin((th / 0.35) * Math.PI)) * 16 * (1 - th / 0.7)
    return o
  }

  function slotOf(b) {
    const c = cells[b.index]
    if (!c) return { x: platform.width / 2, y: 60, mouth: 50, size: 30 }
    const s = draw.crateSlot(c)
    s.mouth = c.y + Math.max(6, Math.round(c.s * 0.15)) + 4
    return s
  }

  // 飞行中的物品在屏幕上的位置：从房子里的位置沿弧线飞到盒口，边飞边转、边缩小，最后落进盒子
  function flyPos(f) {
    const slot = slotOf(f.box)
    const u = Math.min(1, f.t / FLY_TIME)
    const p = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2
    // 终点是盒口（标签纸上沿往上一点），从上往下落进去
    const ex = slot.x
    const ey = slot.mouth
    const cx = (f.x0 + ex) / 2 + f.dir * 46
    const cy = Math.max((platform.safe.top || 0) + 6, Math.min(f.y0, ey) - 90 - Math.abs(ex - f.x0) * 0.12)
    const a = (1 - p) * (1 - p)
    const b = 2 * (1 - p) * p
    const c = p * p
    fly.x = a * f.x0 + b * cx + c * ex
    fly.y = a * f.y0 + b * cy + c * ey
    // 开头一小段：贴纸从小到大、从淡到实地从 3D 物品身上冒出来
    const start = f.s0 * (u < 0.15 ? 0.6 + 0.7 * (u / 0.15) : 1.3)
    fly.alpha = Math.min(1, u / 0.1)
    fly.size = start + (slot.size * 0.7 - start) * EASES.inOutCubic(Math.min(1, Math.max(0, (u - 0.1) / 0.9)))
    fly.rot = f.dir * p * Math.PI * 2
    fly.u = u
    return fly
  }

  function launch(item, b, vis) {
    let f = null
    for (let i = 0; i < flyers.length; i++) {
      if (!flyers[i].on) {
        f = flyers[i]
        break
      }
    }
    if (!f) {
      // 同时飞的太多（调试一键全找时）：把最老的那件直接收进盒子，空出位置
      f = flyers[0]
      for (let i = 1; i < flyers.length; i++) if (flyers[i].t > f.t) f = flyers[i]
      land(f)
    }
    b.pending += 1
    if (b.pending === 1) b.openAt = fxClock
    f.on = true
    f.item = item
    f.box = b
    f.t = 0
    f.trail = 0
    f.x0 = vis.x
    f.y0 = vis.y
    f.s0 = clamp(vis.size * 1.1, 34, 96)
    f.dir = Math.random() < 0.5 ? -1 : 1
    sfx(platform, 'open')
  }

  function land(f) {
    if (!f.on) return
    f.on = false
    const b = f.box
    f.box = null
    if (!b) return
    const now = fxClock
    b.pending = Math.max(0, b.pending - 1)
    b.shown += 1
    b.revealed = true
    if (mystery) b.label = b.name
    else if (!unknownMode) b.label = b.shown + '/' + b.total
    b.bumpAt = now
    const slot = slotOf(b)
    fx.sparkle(slot.x, slot.y - 8, 7)
    if (b.pending === 0) {
      b.closeAt = now
      sfx(platform, 'close')
    }
    if (b.shown >= b.total && !b.full) {
      b.full = true
      b.fullAt = now
      b.fullClock = round.clock
      fx.ring(slot.x, slot.y, theme.butter, slot.size * 1.3, 4)
      if (round.status !== 'clearing') {
        sfx(platform, 'star')
        if (platform.vibrate) platform.vibrate('success')
      }
    }
  }

  function flyersBusy() {
    for (let i = 0; i < flyers.length; i++) if (flyers[i].on) return true
    return false
  }

  function stepFlyers(dt) {
    for (let i = 0; i < flyers.length; i++) {
      const f = flyers[i]
      if (!f.on) continue
      f.t += dt
      f.trail += dt
      if (f.trail > 0.05 && f.t < FLY_TIME * 0.85) {
        f.trail = 0
        const p = flyPos(f)
        fx.sparkle(p.x, p.y, 1)
      }
      if (f.t >= FLY_TIME) land(f)
    }
  }

  // 先画所有盒子翻开的盖子，再画木板：两行盒子时，第二行的盖子从第一行木板后面翻出来，不压在木板上
  function drawShelf(ctx, L, clues) {
    const selected = clues && !clues.announcing(round.clock) && clues.current()
    if (selected && round.status === 'play' && round.intro <= 0 && !round.waitingForTip) {
      const c = L.cells[boxById[selected.id].index]
      draw.roundRect(ctx, c.x - 4, c.y - 3, c.s + 8, c.h + 3, 12)
      ctx.fillStyle = theme.butter
      ctx.fill()
      draw.strokeInk(ctx, 2)
    }
    for (let i = 0; i < boxes.length; i++) {
      if (L.cells[i]) draw.crateBack(ctx, L.cells[i], crateLook(boxes[i]))
    }
    L.planks.forEach(function (p) {
      draw.roundRect(ctx, p.x0 - 8, p.y, p.x1 - p.x0 + 16, 8, 4)
      ctx.fillStyle = theme.wood
      ctx.fill()
      draw.strokeInk(ctx, 2)
    })
    // 最后一段（往下落进盒口）画在盒身后面，看上去就是掉进了盒子；飞在半路的由 draw() 在顶栏之后再画（在最上层）
    drawFlyers(ctx, true)
    for (let i = 0; i < boxes.length; i++) {
      if (L.cells[i]) draw.crateFront(ctx, L.cells[i], boxes[i].look)
    }
  }

  function drawFlyers(ctx, landing) {
    for (let i = 0; i < flyers.length; i++) {
      const f = flyers[i]
      if (!f.on) continue
      const p = flyPos(f)
      if ((p.u >= 0.8) !== landing) continue
      const image = images[f.item.id]
      ctx.save()
      ctx.globalAlpha = p.alpha
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      if (image) ctx.drawImage(image, -p.size / 2, -p.size / 2, p.size, p.size)
      else draw.star(ctx, 0, 0, p.size * 0.4, theme.butter)
      ctx.restore()
    }
  }

  function celebrate() {
    boxes.forEach(function (b, i) { b.hopAt = fxClock + 0.05 + i * 0.05 })
    fx.confetti(platform.width, platform.height, 160)
    // 每个收纳盒里往上喷一小股彩纸（盒子多时每股少一点），喷得不高，落下来正好洒在房子上
    const per = clamp(Math.round(72 / Math.max(1, boxes.length)), 6, 18)
    boxes.forEach(function (b) {
      const slot = slotOf(b)
      fx.fountain(slot.x, slot.y - 6, per, 0.75)
    })
  }

  function step(dt) {
    fxClock += dt
    stepFlyers(dt)
  }

  function hop(b) {
    b.hopAt = fxClock
  }

  return {
    boxes, boxById, step, hop, celebrate, drawShelf, drawFlyers,
    resize: function (layout) { cells = layout.cells },
    launch: function (item, vis) { launch(item, boxById[item.id], vis) },
    busy: flyersBusy,
  }
}

module.exports = { createCrates }
