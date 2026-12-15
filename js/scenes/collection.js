// 图鉴：能收集到的物品（progress.COLLECTABLE，不含永远不当目标的 prop）排成格子。
// 找到过的是彩色贴纸 + 名字，点开看详情卡（大图、常在哪几间、第一次找到的日子、找到过几次）；
// 没找到的是浅色剪影 + “？”，点了提示去哪里找。上下拖动滚动，左上返回。
const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')
const { COLLECTABLE } = require('../game/progress')

const ITEMS = COLLECTABLE
const ROOM_NAMES = { kitchen: '厨房', bath: '浴室', bedroom: '卧室', kids: '童房', living: '客厅', study: '书房', hall: '大厅' }

// 详情卡上“常在哪儿”那一行
function roomsLine(item) {
  if (item.role === 'foreign') return '稀客 · 平时屋里见不到'
  const rooms = item.rooms || []
  if (!rooms.length || rooms[0] === 'any') return '常在：哪儿都有'
  return '常在：' + rooms.map(function (r) { return ROOM_NAMES[r] || r }).join('、')
}

// 'YYYY-MM-DD' → 'YYYY 年 M 月 D 日'
function dateLine(at) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(at || '')
  return m ? '第一次找到：' + m[1] + ' 年 ' + Number(m[2]) + ' 月 ' + Number(m[3]) + ' 日' : '很早以前就找到啦'
}

function layoutCollection(w, h, safe, tutorialDone, picks) {
  const pad = Math.max(16, Math.floor((w - 600) / 2))
  const top = (safe.top || 0) + 4
  const back = { x: 16, y: top, w: 48, h: 48 }
  const width = w - pad * 2
  const noteY = top + 69
  const bar = { x: pad, y: noteY + 16, w: width, h: 8 }
  const mismatch = tutorialDone ? { x: pad, y: bar.y + 22, w: width, h: 48 } : null
  const gridTop = mismatch ? mismatch.y + mismatch.h + 10 : bar.y + 20
  const gridBottom = h - Math.max(safe.bottom || 0, 8)
  const cols = width >= 500 ? 6 : width >= 376 ? 5 : 4
  const gap = width < 320 ? 8 : 10
  const cellW = Math.floor((width - gap * (cols - 1)) / cols)
  const cellH = cellW + 21
  const rows = Math.ceil(ITEMS.length / cols)
  const gridW = cols * cellW + gap * (cols - 1)
  const inline = gridW >= 130 + picks * 60
  const shelfH = picks ? (inline ? 86 : 112) : 0
  const offset = shelfH ? shelfH + gap : 0
  return {
    pad: pad,
    back: back,
    bar: bar,
    noteY: noteY,
    mismatch: mismatch,
    grid: { x: Math.round((w - gridW) / 2), y: gridTop, w: gridW, h: Math.max(40, gridBottom - gridTop) },
    inline, shelfH, offset,
    cols: cols,
    gap: gap,
    cellW: cellW,
    cellH: cellH,
    contentH: offset + rows * cellH + (rows - 1) * gap + 12,
  }
}

const SHADOW = [214, 194, 166] // 剪影颜色：比格子底色深一点的奶茶色，不压抑

// 没找到的物品做成剪影：画进一张大图集（一件一格），只做一次。
// 按透明度一刀切（够不透明的算形状，其余全透明），台灯光束这种半透明的地方不会漏出渐变；
// 读不了像素的环境退回 source-in 涂色。
function buildShadows(platform, images, ids, cell) {
  if (!ids.length || !platform.createCanvas) return null
  const cols = 12
  const rows = Math.ceil(ids.length / cols)
  try {
    const canvas = platform.createCanvas(cols * cell, rows * cell)
    const ctx = canvas.getContext('2d')
    const slots = {}
    ids.forEach(function (id, i) {
      const x = (i % cols) * cell
      const y = Math.floor(i / cols) * cell
      const img = images[id]
      if (img && img.width) ctx.drawImage(img, x, y, cell, cell)
      slots[id] = { x: x, y: y }
    })
    try {
      const pic = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const d = pic.data
      for (let i = 0; i < d.length; i += 4) {
        const on = d[i + 3] >= 64
        d[i] = SHADOW[0]
        d[i + 1] = SHADOW[1]
        d[i + 2] = SHADOW[2]
        d[i + 3] = on ? 255 : 0
      }
      ctx.putImageData(pic, 0, 0)
    } catch (err) {
      ctx.globalCompositeOperation = 'source-in'
      ctx.fillStyle = 'rgb(' + SHADOW.join(',') + ')'
      ctx.fillRect(0, 0, cols * cell, rows * cell)
      ctx.globalCompositeOperation = 'source-over'
    }
    return { canvas: canvas, cell: cell, slots: slots }
  } catch (err) {
    return null
  }
}

function createCollectionScene(app) {
  const data = app.save.load()
  const have = {}
  const collection = data.collection || []
  collection.forEach(function (id) { have[id] = true })
  const got = ITEMS.filter(function (item) { return have[item.id] }).length
  // 新入册的物品追加到末尾，复找旧物不改变顺序。只取可收藏的，不移动原图鉴的格子。
  const picks = []
  if (got && got < ITEMS.length) {
    for (let j = collection.length - 1; j >= 0 && picks.length < 5; j--) {
      const i = ITEMS.findIndex(item => item.id === collection[j])
      if (i >= 0 && !picks.includes(i)) picks.push(i)
    }
  }
  const missing = ITEMS.filter(function (item) { return !have[item.id] }).map(function (item) { return item.id })
  const guestMissing = ITEMS.some(function (item) { return item.role === 'foreign' && !have[item.id] })
  const shortcut = guestMissing ? '去「不速之客」收集稀客' : '稀客集齐！再玩「不速之客」'
  const first = layoutCollection(app.platform.width, app.platform.height, app.platform.safe, data.tutorialDone, picks.length)
  const shadows = buildShadows(app.platform, app.images || {}, missing, Math.round(first.cellW * 0.72 * (app.platform.dpr || 1)))
  const seen = data.seen || {}
  const state = {
    sc: ui.makeScroll(),
    press: '',
    box: first,
    enter: 0,
    detail: null, // 打开的详情卡 { item, t, card, ok }
  }

  function cellAt(box, i) {
    const col = i % box.cols
    const row = Math.floor(i / box.cols)
    return {
      x: box.grid.x + col * (box.cellW + box.gap),
      y: box.grid.y + 6 + box.offset - state.sc.pos + row * (box.cellH + box.gap),
      w: box.cellW,
      h: box.cellH,
    }
  }

  function pickAt(box, j) {
    const left = box.inline ? 118 : 8
    const span = box.grid.w - left - 8
    const w = Math.min(90, span / picks.length)
    return {
      x: box.grid.x + left + (span - w * picks.length) / 2 + j * w,
      y: box.grid.y + 6 - state.sc.pos + (box.inline ? 6 : 32),
      w, h: 74,
    }
  }

  function drawPicks(ctx, box) {
    const g = box.grid
    const y = g.y + 6 - state.sc.pos
    if (!picks.length || y + box.shelfH < g.y - 4) return
    draw.roundRect(ctx, g.x, y, g.w, box.shelfH, 16)
    ctx.fillStyle = '#FFF0CC'
    ctx.fill()
    const titleY = y + (box.inline ? 31 : 18)
    icon(ctx, 'sparkles', g.x + 22, titleY, 18, '#A55F24')
    ui.label(ctx, '我的收藏', g.x + 36, titleY, 76, 16, theme.ink, 'left')
    ui.label(ctx, '点贴纸看详情', box.inline ? g.x + 17 : g.x + g.w - 14,
      box.inline ? titleY + 24 : titleY, 95, 13, theme.inkSoft, box.inline ? 'left' : 'right', 500)
    picks.forEach(function (index, j) {
      const item = ITEMS[index]
      const slot = pickAt(box, j)
      draw.pressable(ctx, slot, state.press === 'pick-' + j, function () {
        const x = slot.x + slot.w / 2
        const size = Math.min(48, slot.w - 10)
        ctx.beginPath()
        ctx.arc(x, slot.y + 26, size / 2 + 2, 0, Math.PI * 2)
        ctx.fillStyle = theme.paper
        ctx.fill()
        ui.sticker(ctx, app.images && app.images[item.id], x, slot.y + 26, size)
        ui.label(ctx, item.name, x, slot.y + 62, slot.w - 4, 13, theme.ink)
      })
    })
  }

  function openCell(i) {
    const item = ITEMS[i]
    if (!item) return
    if (!have[item.id]) {
      sfx(app.platform, 'tap')
      if (item.role === 'foreign') {
        app.toastMessage(data.tutorialDone ? '去「不速之客」找这位稀客吧' : '完成新手教程后，去「不速之客」找稀客')
      } else {
        app.toastMessage('还没找到过这件，去房子里找找看')
      }
      return
    }
    sfx(app.platform, 'open')
    state.detail = { item: item, t: 0, card: null, ok: null }
  }

  // 详情卡：大贴纸（圆底 + 小星星）、名字、常在哪儿、第一次找到的日子、找到过几次，下面一个“好的”
  function drawDetail(ctx, w, h) {
    const d = state.detail
    const item = d.item
    const k = ui.outBack(Math.min(1, d.t / 0.3))
    ctx.save()
    ctx.fillStyle = 'rgba(58, 42, 34, ' + (0.45 * Math.min(1, d.t / 0.2)).toFixed(3) + ')'
    ctx.fillRect(0, 0, w, h)
    const row = seen[item.id] || null
    const safe = app.platform.safe
    const top = safe.top || 0
    const space = h - top - (safe.bottom || 0)
    const cw = Math.min(w - 40, 348)
    // 详情卡和弹出动画都以安全区中心为基准，给小屏留出上下边距。
    const fixed = 22 + 30 + 36 + 32 + (row && row.n > 0 ? 20 : 0) + 34 + 52 + 20
    const r = Math.min(80, Math.max(40, (space - fixed - 40) / 2))
    const ch = fixed + r * 2
    const midY = top + space / 2
    const card = { x: (w - cw) / 2, y: midY - ch / 2, w: cw, h: ch }
    ctx.translate(w / 2, midY)
    ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k)
    ctx.translate(-w / 2, -midY)
    ctx.globalAlpha = Math.min(1, d.t / 0.12)
    draw.card(ctx, card.x, card.y, card.w, card.h, 28, theme.paper)
    const cx = w / 2
    const cy = card.y + 22 + r
    // 慢慢转的一圈光 + 圆底大贴纸
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(d.t * 0.5)
    ctx.fillStyle = 'rgba(255, 229, 106, 0.45)'
    for (let i = 0; i < 10; i++) {
      ctx.rotate(Math.PI / 5)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-r * 0.22, -r * 1.25)
      ctx.lineTo(r * 0.22, -r * 1.25)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = theme.white
    ctx.fill()
    ui.sticker(ctx, app.images && app.images[item.id], cx, cy, r * 1.6, r - 3)
    ui.star5(ctx, cx - r * 0.95, cy - r * 0.7, 8, theme.butter)
    ui.star5(ctx, cx + r * 0.98, cy + r * 0.55, 6, theme.sky)
    // 名字
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.ink
    let y = cy + r + 30
    draw.fitText(ctx, item.name, cw - 40, 28, 700, 'serif')
    ctx.fillText(item.name, cx, y)
    // 常在哪儿（胶囊）、第一次找到、找到过几次
    y += 36
    const rooms = roomsLine(item)
    ctx.font = theme.sans(14, 700)
    const pw = Math.min(cw - 32, ctx.measureText(rooms).width + 32)
    draw.capsule(ctx, { x: cx - pw / 2, y: y - 15, w: pw, h: 30 }, item.role === 'foreign' ? '#FFE0CB' : '#DCEEE4', rooms, 14)
    y += 32
    ctx.fillStyle = theme.inkSoft
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const when = dateLine(row && row.at)
    ui.fitFont(ctx, when, cw - 32, 14, 12, 500)
    ctx.fillText(when, cx, y)
    if (row && row.n > 0) {
      y += 20
      const times = '找到过 ' + row.n + ' 次'
      ui.fitFont(ctx, times, cw - 32, 14, 12, 500)
      ctx.fillText(times, cx, y)
    }
    const ok = { x: card.x + 24, y: card.y + card.h - 72, w: card.w - 48, h: 52 }
    draw.button(ctx, ok, '好的', { fill: 'pop', pressed: state.press === 'ok' })
    ctx.restore()
    d.card = card
    d.ok = ok
  }

  function maxScroll() {
    return Math.max(0, state.box.contentH - state.box.grid.h)
  }

  function back() {
    sfx(app.platform, 'tap')
    app.openHome()
  }

  let down = null
  function cancel() {
    down = null
    state.press = ''
    state.sc.drag = null
    state.sc.vel = 0
  }

  function drawCell(ctx, item, x, y, box) {
    const found = !!have[item.id]
    draw.roundRect(ctx, x, y, box.cellW, box.cellH, 14)
    ctx.fillStyle = found ? theme.paper : '#F4EBDD'
    ctx.fill()
    ctx.lineWidth = found ? 1.5 : 1
    ctx.strokeStyle = found ? '#C9A374' : '#E7D9C4'
    ctx.stroke()
    const size = box.cellW * 0.72
    const cx = x + box.cellW / 2
    const cy = y + (box.cellH - 23) / 2
    if (found) {
      ui.sticker(ctx, app.images && app.images[item.id], cx, cy, size)
    } else if (shadows && shadows.slots[item.id]) {
      const slot = shadows.slots[item.id]
      ctx.drawImage(shadows.canvas, slot.x, slot.y, shadows.cell, shadows.cell, cx - size / 2, cy - size / 2, size, size)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (found) {
      ctx.fillStyle = theme.ink
      ui.fitFont(ctx, item.name, box.cellW - 8, 14, 11, 700)
      ctx.fillText(item.name, cx, y + box.cellH - 16)
    } else {
      ctx.fillStyle = '#82654C'
      ctx.font = theme.sans(14, 700)
      ctx.fillText('？', cx, y + box.cellH - 16)
    }
  }

  return {
    update: function (dt) {
      const step = dt || 0
      if (state.detail) state.detail.t += step
      if (state.enter < 1) state.enter = Math.min(1, state.enter + step / 0.3)
      ui.scrollStep(state.sc, step, maxScroll())
    },
    draw: function (ctx) {
      const w = app.platform.width
      const h = app.platform.height
      const box = layoutCollection(w, h, app.platform.safe, data.tutorialDone, picks.length)
      state.box = box
      ui.backdrop(app.platform, ctx, w, h)

      // 格子（裁在格子区里滚动）
      const g = box.grid
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, g.y - 4, w, g.h + 4)
      ctx.clip()
      const e = 1 - Math.pow(1 - state.enter, 3)
      ctx.translate(0, (1 - e) * 24)
      ctx.globalAlpha = e
      drawPicks(ctx, box)
      ITEMS.forEach(function (item, i) {
        const c = cellAt(box, i)
        if (c.y + box.cellH < g.y - 4 || c.y > g.y + g.h) return
        draw.pressable(ctx, c, state.press === 'cell-' + i, function () { drawCell(ctx, item, c.x, c.y, box) })
      })
      ctx.restore()
      // 格子区顶上一道淡出（盖回同一张背景），滚上去的格子不会硬切
      ui.backdropFade(ctx, w, g.y - 4, 14, false)

      ui.pageHeader(ctx, box.back, w, '图鉴', state.press === 'back')
      if (!ui.menuArt(ctx, app.images, 'album', w - 42, box.back.y + 24, 52)) {
        icon(ctx, 'book-open', w - 40, box.back.y + 24, 26, theme.teal)
      }
      const bar = box.bar
      const note = got === ITEMS.length ? '全部收集齐啦！' : got ? '还差 ' + (ITEMS.length - got) + ' 件就集齐啦' : '找到的物品会收进图鉴'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.fillStyle = theme.inkSoft
      ui.fitFont(ctx, note, bar.w - 84, 15, 13, 600)
      ctx.fillText(note, bar.x, box.noteY)
      ctx.textAlign = 'right'
      ctx.fillStyle = theme.teal
      ctx.font = theme.sans(17, 700)
      ctx.fillText(got + '/' + ITEMS.length, bar.x + bar.w, box.noteY)
      draw.roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 4)
      ctx.fillStyle = '#E4D8C3'
      ctx.fill()
      if (got > 0) {
        draw.roundRect(ctx, bar.x, bar.y, bar.w * got / ITEMS.length, bar.h, 4)
        ctx.fillStyle = theme.teal
        ctx.fill()
      }
      const link = box.mismatch
      if (link) {
        draw.pressable(ctx, link, state.press === 'mismatch', function () {
          draw.roundRect(ctx, link.x, link.y, link.w, link.h, 15)
          ctx.fillStyle = '#D5EBDF'
          ctx.fill()
          const cy = link.y + link.h / 2
          if (!ui.menuArt(ctx, app.images, 'guest', link.x + 27, cy, 40)) {
            ui.sticker(ctx, app.images && app.images.penguin, link.x + 27, cy, 40)
          }
          ctx.textAlign = 'left'
          ctx.fillStyle = theme.teal
          ui.fitFont(ctx, shortcut, link.w - 90, 16, 13, 700)
          ctx.fillText(shortcut, link.x + 54, cy)
          icon(ctx, 'chevron-right', link.x + link.w - 22, cy, 22, theme.teal)
        })
      }

      // 滚动条
      const max = maxScroll()
      if (max > 0) {
        const trackH = g.h - 12
        const thumbH = Math.max(36, (trackH * g.h) / box.contentH)
        const k = Math.max(0, Math.min(1, state.sc.pos / max))
        draw.roundRect(ctx, w - box.pad + 8, g.y + 6 + (trackH - thumbH) * k, 4, thumbH, 2)
        ctx.fillStyle = 'rgba(34, 103, 94, 0.38)'
        ctx.fill()
      }
      if (state.detail) drawDetail(ctx, w, h)
    },
    handlesCancel: true,
    pointer: function (e) {
      const box = state.box
      // 从按下到松开只跟踪第一根手指，滑出点按范围后即使折返也不再触发。
      if (e.type === 'down') {
        if (down) return
        down = { id: e.id, x: e.x, y: e.y }
      }
      if (!down || down.id !== e.id) return
      if (e.type === 'cancel' || e.cancelled) return cancel()
      if (Math.hypot(e.x - down.x, e.y - down.y) > 8) state.press = ''
      if (e.type === 'up') down = null
      // 详情卡开着：点“好的”或卡片外面就关上，别的都不响应
      if (state.detail) {
        const d = state.detail
        if (e.type === 'down') state.press = d.ok && draw.hit(e.x, e.y, d.ok) ? 'ok' : (d.card && draw.hit(e.x, e.y, d.card) ? 'card' : 'out')
        if (e.type !== 'up') return
        const was = state.press
        state.press = ''
        if (d.t < 0.25) return
        if ((was === 'ok' && draw.hit(e.x, e.y, d.ok)) || (was === 'out' && !draw.hit(e.x, e.y, d.card))) {
          sfx(app.platform, 'tap')
          state.detail = null
        }
        return
      }
      if (e.type === 'down') {
        if (draw.hit(e.x, e.y, box.back)) {
          state.press = 'back'
          return
        }
        if (draw.hit(e.x, e.y, box.mismatch)) {
          state.press = 'mismatch'
          return
        }
        state.press = ''
        if (draw.hit(e.x, e.y, box.grid)) {
          ui.scrollDown(state.sc, e)
          for (let j = 0; j < picks.length; j++) {
            if (draw.hit(e.x, e.y, pickAt(box, j))) state.press = 'pick-' + j
          }
          for (let i = 0; i < ITEMS.length; i++) {
            if (draw.hit(e.x, e.y, cellAt(box, i))) state.press = 'cell-' + i
          }
        }
        return
      }
      if (e.type === 'move') {
        ui.scrollMove(state.sc, e, maxScroll())
        return
      }
      if (e.type !== 'up') return
      ui.scrollUp(state.sc, e)
      const was = state.press
      state.press = ''
      if (was === 'back' && draw.hit(e.x, e.y, box.back)) back()
      if (was === 'mismatch' && draw.hit(e.x, e.y, box.mismatch)) {
        sfx(app.platform, 'tap')
        app.openMismatch()
      }
      if (!draw.hit(e.x, e.y, box.grid)) return
      if (was.indexOf('pick-') === 0) {
        const j = Number(was.slice(5))
        if (draw.hit(e.x, e.y, pickAt(box, j))) openCell(picks[j])
      } else if (was.indexOf('cell-') === 0) {
        const i = Number(was.slice(5))
        if (draw.hit(e.x, e.y, cellAt(box, i))) openCell(i)
      }
    },
    wheel: function (e) {
      state.sc.vel = 0
      state.sc.pos = Math.max(0, Math.min(maxScroll(), state.sc.pos + (e.dy || 0)))
    },
    key: function (key) {
      if (key === 'Escape') {
        cancel()
        if (state.detail) state.detail = null
        else back()
      }
    },
    blur: cancel,
    destroy: cancel,
  }
}

module.exports = { createCollectionScene }
