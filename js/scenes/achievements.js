// 成就页：顶上返回、标题、已解锁数/总数和进度条；下面按组（新手、关数、星星……）排卡片：
// 徽章（每组一种颜色和形状，2D 画的）、名字、说明，没解锁的灰徽章 + 进度条 x/y，解锁了的徽章亮起 + 达成日期。
// 上下拖动滚动；背景和图鉴、关卡页同一套。进来就把新解锁的都算看过（首页红点消掉）。
// drawBadge / medal 也给首页入口、结算页庆祝用。
const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')
const A = require('../game/achievements')

const GREY = '#E6DCCD'
const GREY_LINE = '#B8A48C'

function poly(ctx, n, r, rot, k) {
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const a = rot + (Math.PI * 2 * i) / n
    const rr = k && i % 2 ? r * k : r
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  ctx.closePath()
}

// 徽章外形（原点在中心，半径 r）
function shapePath(ctx, shape, r) {
  if (shape === 'shield') {
    ctx.beginPath()
    ctx.moveTo(-r * 0.92, -r * 0.82)
    ctx.quadraticCurveTo(0, -r * 1.12, r * 0.92, -r * 0.82)
    ctx.lineTo(r * 0.92, -r * 0.05)
    ctx.quadraticCurveTo(r * 0.85, r * 0.72, 0, r * 1.08)
    ctx.quadraticCurveTo(-r * 0.85, r * 0.72, -r * 0.92, -r * 0.05)
    ctx.closePath()
  } else if (shape === 'star') {
    poly(ctx, 10, r * 1.12, -Math.PI / 2, 0.66)
  } else if (shape === 'hexagon') {
    poly(ctx, 6, r * 1.02, 0)
  } else if (shape === 'square') {
    draw.roundRect(ctx, -r * 0.9, -r * 0.9, r * 1.8, r * 1.8, r * 0.38)
  } else if (shape === 'flower') {
    ctx.beginPath()
    for (let i = 0; i <= 60; i++) {
      const a = (Math.PI * 2 * i) / 60
      const rr = r * (0.92 + 0.1 * Math.cos(a * 10))
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    ctx.closePath()
  } else if (shape === 'diamond') {
    poly(ctx, 4, r * 1.14, -Math.PI / 2)
  } else if (shape === 'house') {
    ctx.beginPath()
    ctx.moveTo(0, -r * 1.05)
    ctx.lineTo(r * 1.02, -r * 0.12)
    ctx.lineTo(r * 0.82, -r * 0.12)
    ctx.lineTo(r * 0.82, r * 0.9)
    ctx.lineTo(-r * 0.82, r * 0.9)
    ctx.lineTo(-r * 0.82, -r * 0.12)
    ctx.lineTo(-r * 1.02, -r * 0.12)
    ctx.closePath()
  } else if (shape === 'octagon') {
    poly(ctx, 8, r * 1.02, Math.PI / 8)
  } else {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
  }
}

// 徽章中间的小图（'@' 开头的 mark），按 r 缩放；画法都借现成的图标
function glyph(ctx, id, r) {
  const s = r / 22
  if (id === 'star') ui.star5(ctx, 0, 0, r * 0.42, theme.butter)
  else if (id === 'heart') draw.drawHeart(ctx, 0, -r * 0.04, r * 0.32, theme.coral)
  else if (id === 'clock') draw.drawAlarm(ctx, 0, r * 0.04, r * 0.3, theme.white)
  else if (id === 'lens') draw.drawLens(ctx, -r * 0.05, -r * 0.05, r * 0.3)
  else {
    ctx.save()
    ctx.scale(s * 0.85, s * 0.85)
    if (id === 'check') draw.drawCheck(ctx, 0, 1)
    else draw.drawGlyph(ctx, id, -1, -1)
    ctx.restore()
  }
}

// 一个成就徽章：中心 (x, y)、半径 r；lit = 解锁了（亮色描墨线），没解锁是灰的
function drawBadge(ctx, a, x, y, r, lit) {
  const g = A.groupOf(a)
  const dy = g.shape === 'house' ? r * 0.18 : 0
  ctx.save()
  ctx.translate(x, y)
  ctx.lineJoin = 'round'
  shapePath(ctx, g.shape, r)
  ctx.fillStyle = lit ? g.color : GREY
  ctx.fill()
  ctx.lineWidth = Math.max(2, r * 0.13)
  ctx.strokeStyle = lit ? theme.ink : GREY_LINE
  ctx.stroke()
  // 中间垫一块圆（字/小图压在上面清楚）；亮的左上再点一道高光
  ctx.beginPath()
  ctx.arc(0, dy, r * (g.shape === 'star' ? 0.5 : 0.58), 0, Math.PI * 2)
  ctx.fillStyle = lit ? 'rgba(255, 255, 255, 0.82)' : '#F4ECE0'
  ctx.fill()
  if (lit) {
    ctx.beginPath()
    ctx.ellipse(-r * 0.5, -r * 0.55, r * 0.2, r * 0.11, -0.7, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    ctx.fill()
  }
  ctx.translate(0, dy)
  if (!lit) ctx.globalAlpha *= 0.38
  if (a.mark.charAt(0) === '@') {
    glyph(ctx, a.mark.slice(1), r)
  } else {
    ctx.fillStyle = theme.ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ui.fitFont(ctx, a.mark, r * 1.02, Math.round(r * 0.66), 8, 800)
    ctx.fillText(a.mark, 0, 1)
  }
  ctx.restore()
}

// 小奖牌（首页成就入口的图标）：两条飘带 + 金圆 + 星
function medal(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineJoin = 'round'
  ;[[-1, theme.coral], [1, theme.sky]].forEach(function (rb) {
    ctx.beginPath()
    ctx.moveTo(rb[0] * r * 0.15, r * 0.5)
    ctx.lineTo(rb[0] * r * 0.7, r * 1.35)
    ctx.lineTo(rb[0] * r * 0.15, r * 1.15)
    ctx.closePath()
    ctx.fillStyle = rb[1]
    ctx.fill()
    draw.strokeInk(ctx, 1.8)
  })
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fillStyle = theme.butter
  ctx.fill()
  draw.strokeInk(ctx, 2.2)
  ui.star5(ctx, 0, r * 0.05, r * 0.52, theme.amber)
  ctx.restore()
}

// 解锁时间 → '2026 年 11 月 15 日达成'；老存档补算的（0）不知道哪天
function doneLine(at) {
  if (!(at > 0)) return '很早以前就达成啦'
  const d = new Date(at)
  return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日达成'
}

const HEAD_H = 38
const CARD_H = 86

// 一组共用一张底纸，滚动时仅绘制可见的徽章和进度。
function buildRows() {
  const rows = []
  let y = 0
  A.GROUPS.forEach(function (g) {
    const items = A.LIST.filter(function (a) { return a.group === g.id })
    rows.push({ kind: 'head', group: g, y: y, h: HEAD_H })
    y += HEAD_H
    rows.push({ kind: 'paper', y: y, h: items.length * CARD_H })
    items.forEach(function (a, i) {
      rows.push({ kind: 'card', a: a, y: y, h: CARD_H, divider: i > 0 })
      y += CARD_H
    })
    y += 14
  })
  return { rows: rows, contentH: y }
}

function layoutAchievements(w, h, safe) {
  const pad = Math.max(16, Math.floor((w - 552) / 2))
  const top = (safe.top || 0) + 4
  const noteY = top + 69
  const listTop = noteY + 35
  const listBottom = h - Math.max(safe.bottom || 0, 8)
  return {
    pad: pad,
    back: { x: 16, y: top, w: 48, h: 48 },
    bar: { x: pad, y: noteY + 16, w: w - pad * 2, h: 8 },
    noteY: noteY,
    list: { x: pad, y: listTop, w: w - pad * 2, h: Math.max(40, listBottom - listTop) },
  }
}

function createAchievementsScene(app) {
  // 进来就算看过了：首页红点消掉
  const data = app.save.seeAchievements ? app.save.seeAchievements() : app.save.load()
  const sum = A.summary(data)
  const built = buildRows()
  const prog = {}
  const groupGot = {}
  A.LIST.forEach(function (a) {
    prog[a.id] = A.progressOf(a, data)
    groupGot[a.group] = (groupGot[a.group] || 0) + (prog[a.id].done ? 1 : 0)
  })
  const groupTotal = {}
  A.LIST.forEach(function (a) { groupTotal[a.group] = (groupTotal[a.group] || 0) + 1 })
  const state = {
    sc: ui.makeScroll(),
    press: '',
    box: layoutAchievements(app.platform.width, app.platform.height, app.platform.safe),
    enter: 0,
  }

  function maxScroll() {
    return Math.max(0, built.contentH - state.box.list.h)
  }

  function back() {
    sfx(app.platform, 'tap')
    app.openHome()
  }

  function drawHead(ctx, g, x, y, w) {
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = theme.ink
    ctx.font = theme.sans(17, 700)
    ctx.fillText(g.name, x + 3, y + 18)
    ctx.fillStyle = theme.teal
    ctx.textAlign = 'right'
    ctx.font = theme.sans(14, 700)
    ctx.fillText(groupGot[g.id] + '/' + groupTotal[g.id], x + w - 4, y + 18)
  }

  function drawCard(ctx, row, x, y, w) {
    const a = row.a
    const p = prog[a.id]
    const tx = x + 76
    const tw = x + w - 16 - tx
    if (row.divider) {
      ctx.fillStyle = '#E8DCCA'
      ctx.fillRect(tx, y, tw, 1)
    }
    drawBadge(ctx, a, x + 38, y + CARD_H / 2, 24, p.done)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.ink
    ui.fitFont(ctx, a.name, tw - 30, 17, 13, 700)
    ctx.fillText(a.name, tx, y + 21)
    ctx.fillStyle = theme.inkSoft
    ui.fitFont(ctx, a.desc, tw, 14, 12, 500)
    ctx.fillText(a.desc, tx, y + 44)
    const ly = y + 65
    if (p.done) {
      icon(ctx, 'badge-check', x + w - 26, y + 22, 21, theme.teal)
      ctx.fillStyle = theme.teal
      const date = doneLine(p.at)
      ui.fitFont(ctx, date, tw, 13, 12, 600)
      ctx.fillText(date, tx, ly)
    } else if (p.goal > 1) {
      const text = p.have + '/' + p.goal
      ctx.font = theme.sans(13, 700)
      const bw = tw - ctx.measureText(text).width - 12
      draw.roundRect(ctx, tx, ly - 3, bw, 6, 3)
      ctx.fillStyle = '#E4D8C3'
      ctx.fill()
      if (p.have > 0) {
        draw.roundRect(ctx, tx, ly - 3, bw * p.have / p.goal, 6, 3)
        ctx.fillStyle = theme.teal
        ctx.fill()
      }
      ctx.fillStyle = theme.teal
      ctx.textAlign = 'right'
      ctx.fillText(text, x + w - 16, ly)
    } else {
      ctx.fillStyle = theme.inkSoft
      ctx.font = theme.sans(13, 500)
      ctx.fillText('还没达成', tx, ly)
    }
  }

  return {
    update: function (dt) {
      const step = dt || 0
      if (state.enter < 1) state.enter = Math.min(1, state.enter + step / 0.3)
      ui.scrollStep(state.sc, step, maxScroll())
    },
    draw: function (ctx) {
      const w = app.platform.width
      const h = app.platform.height
      const box = layoutAchievements(w, h, app.platform.safe)
      state.box = box
      ui.backdrop(app.platform, ctx, w, h)

      // 列表（裁在列表区里滚动）
      const L = box.list
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, L.y - 4, w, L.h + 4)
      ctx.clip()
      const e = 1 - Math.pow(1 - state.enter, 3)
      ctx.translate(0, (1 - e) * 24)
      ctx.globalAlpha = e
      built.rows.forEach(function (row) {
        const y = L.y + row.y - state.sc.pos
        if (y + row.h < L.y - 4 || y > L.y + L.h) return
        if (row.kind === 'head') drawHead(ctx, row.group, L.x, y, L.w)
        else if (row.kind === 'paper') draw.card(ctx, L.x, y, L.w, row.h, 18, theme.paper)
        else drawCard(ctx, row, L.x, y, L.w)
      })
      ctx.restore()
      ui.backdropFade(ctx, w, L.y - 4, 14, false)

      ui.pageHeader(ctx, box.back, w, '成就', state.press === 'back')
      if (!ui.menuArt(ctx, app.images, 'scout', w - 42, box.back.y + 24, 52)) {
        icon(ctx, 'trophy', w - 40, box.back.y + 24, 26, theme.teal)
      }
      const bar = box.bar
      const note = sum.got === sum.total ? '成就全部解锁啦！' : sum.got ? '还有 ' + (sum.total - sum.got) + ' 个成就等你解锁' : '过关、攒星星、收图鉴'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.fillStyle = theme.inkSoft
      ui.fitFont(ctx, note, bar.w - 84, 15, 13, 600)
      ctx.fillText(note, bar.x, box.noteY)
      ctx.textAlign = 'right'
      ctx.fillStyle = theme.teal
      ctx.font = theme.sans(17, 700)
      ctx.fillText(sum.got + '/' + sum.total, bar.x + bar.w, box.noteY)
      draw.roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 4)
      ctx.fillStyle = '#E4D8C3'
      ctx.fill()
      if (sum.got > 0) {
        draw.roundRect(ctx, bar.x, bar.y, bar.w * sum.got / sum.total, bar.h, 4)
        ctx.fillStyle = theme.teal
        ctx.fill()
      }

      // 滚动条
      const max = maxScroll()
      if (max > 0) {
        const trackH = L.h - 12
        const thumbH = Math.max(36, (trackH * L.h) / built.contentH)
        const k = Math.max(0, Math.min(1, state.sc.pos / max))
        draw.roundRect(ctx, w - box.pad + 8, L.y + 6 + (trackH - thumbH) * k, 4, thumbH, 2)
        ctx.fillStyle = 'rgba(34, 103, 94, 0.38)'
        ctx.fill()
      }
    },
    pointer: function (e) {
      const box = state.box
      if (e.type === 'down') {
        state.press = draw.hit(e.x, e.y, box.back) ? 'back' : ''
        if (!state.press && draw.hit(e.x, e.y, box.list)) ui.scrollDown(state.sc, e)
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
    },
    wheel: function (e) {
      state.sc.vel = 0
      state.sc.pos = Math.max(0, Math.min(maxScroll(), state.sc.pos + (e.dy || 0)))
    },
    key: function (key) {
      if (key === 'Escape') back()
    },
    destroy: function () {},
  }
}

module.exports = { createAchievementsScene, drawBadge, medal }
