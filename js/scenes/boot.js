const theme = require('../theme')
const draw = require('../draw')
const legal = require('./legal')
const ui = require('../ui-meta')

// 健康游戏忠告：宽屏两行，窄屏四行。返回占用高度。
function paintAdvice(ctx, w, bottom) {
  ctx.font = theme.sans(12, 500)
  const lines = legal.ADVICE
  const pairs = [lines[0] + lines[1], lines[2] + lines[3]]
  const rows = ctx.measureText(pairs[0]).width <= w - 32 ? pairs : lines
  const lineH = 17
  const height = 20 + rows.length * lineH
  let y = bottom - height
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.ink
  ctx.font = theme.sans(13, 700)
  ctx.fillText('健康游戏忠告', w / 2, y + 8)
  ctx.font = theme.sans(12, 500)
  ctx.fillStyle = theme.inkSoft
  rows.forEach(function (line, i) {
    ctx.fillText(line, w / 2, y + 20 + lineH / 2 + i * lineH)
  })
  return height
}

function createBootScene(app) {
  legal.bindLegal(app)
  const state = { p: 0, shown: 0, a: 0, clock: 0, press: false, badge: null, sub: null }

  function closeSub() { state.sub = null }

  return {
    setProgress: function (p) { state.p = p },
    update: function (dt) {
      state.clock += dt
      state.a += (1 - state.a) * (1 - Math.exp(-dt * 6))
      state.shown += (state.p - state.shown) * (1 - Math.exp(-dt * 8))
      if (state.sub) state.sub.update(dt)
    },
    draw: function (ctx) {
      if (state.sub) {
        state.sub.draw(ctx)
        return
      }
      const w = app.platform.width
      const h = app.platform.height
      const safe = app.platform.safe
      const t = state.clock
      const p = Math.max(0, Math.min(1, state.shown))
      // 先铺天空，标志和进度卡一起弹出。加载过程中适龄提示始终可以打开。
      ui.backdrop(app.platform, ctx, w, h)
      const pop = ui.outBack(Math.min(1, t / 0.4))
      const adviceBottom = h - Math.max(safe.bottom, 16) - 12

      // 左上角适龄角标（可点）、底部健康游戏忠告：小东西，跟着淡入就行
      ctx.save()
      ctx.globalAlpha = Math.max(0.001, state.a)
      state.badge = legal.drawAgeBadge(ctx, 16, safe.top + 8, 44, state.press)
      const adviceH = paintAdvice(ctx, w, adviceBottom)
      ctx.restore()
      const adviceTop = adviceBottom - adviceH

      const areaTop = state.badge.y + state.badge.h + 8
      const areaH = adviceTop - areaTop - 12
      const cardW = Math.min(340, w - 40)
      const cardH = ui.clamp(areaH - 48, 188, 295)
      const cx = w / 2
      const y = areaTop + (areaH - cardH) / 2 + 8
      const mid = y + cardH / 2
      ctx.save()
      const k = 0.93 + 0.07 * pop
      ctx.translate(cx, mid)
      ctx.scale(k, k)
      ctx.translate(-cx, -mid)
      draw.card(ctx, cx - cardW / 2, y, cardW, cardH, 30, theme.paper)
      // 房子保持原比例，只有旁边的星光随进度闪动。
      const size = Math.min(122, cardH * 0.42)
      const hy = y + size * 0.29
      draw.roundRect(ctx, cx - size * 0.4, hy + size * 0.37, size * 0.8, size * 0.12, size)
      ctx.fillStyle = 'rgba(124,79,49,0.12)'
      ctx.fill()
      if (!ui.menuArt(ctx, app.images, 'cottage', cx, hy, size)) legal.drawHouse(ctx, cx, hy, size * 0.64, p)
      draw.star(ctx, cx - size * 0.71, hy + 10, 10 + Math.sin(t * 4) * 2, theme.butter)
      draw.star(ctx, cx + size * 0.63, hy - 6, 8 + Math.cos(t * 4) * 2, theme.sky)
      const logoH = Math.round(cardH * 0.25)
      ui.brand(ctx, cx, y + cardH * 0.38, logoH, cardW - 34, app.images)
      const bar = { x: cx - cardW / 2 + 28, y: y + cardH - 43, w: cardW - 56, h: 18 }
      const message = p > 0.99 ? '正在布置小屋' : '正在整理物品'
      ui.label(ctx, message, cx, bar.y - 21, bar.w, 15, theme.teal)
      draw.roundRect(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2)
      ctx.fillStyle = '#F3E4CF'
      ctx.fill()
      ctx.strokeStyle = '#9A6842'
      ctx.lineWidth = 1.5
      ctx.stroke()
      const fillW = Math.max(bar.h - 6, (bar.w - 6) * Math.max(0.04, p))
      ctx.save()
      draw.roundRect(ctx, bar.x + 3, bar.y + 3, fillW, bar.h - 6, (bar.h - 6) / 2)
      ctx.fillStyle = theme.amber
      ctx.fill()
      ctx.clip()
      ctx.fillStyle = 'rgba(255, 229, 106, 0.55)'
      const step = 14
      const off = (t * 24) % step
      for (let sx = bar.x - step * 2 + off; sx < bar.x + fillW + step; sx += step) {
        ctx.beginPath()
        ctx.moveTo(sx, bar.y + bar.h)
        ctx.lineTo(sx + 6, bar.y + bar.h)
        ctx.lineTo(sx + 6 + bar.h, bar.y)
        ctx.lineTo(sx + bar.h, bar.y)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
      draw.star(ctx, bar.x + 3 + fillW, bar.y + bar.h / 2, 11, theme.butter)
      ctx.restore()
    },
    pointer: function (e) {
      if (state.sub) {
        state.sub.pointer(e)
        return
      }
      if (e.type === 'down') state.press = draw.hit(e.x, e.y, state.badge)
      if (e.type === 'cancel') state.press = false
      if (e.type !== 'up') return
      const was = state.press
      state.press = false
      if (was && draw.hit(e.x, e.y, state.badge)) {
        state.sub = legal.createLegalPage(app, 'age', closeSub)
      }
    },
    wheel: function (e) {
      if (state.sub) state.sub.wheel(e)
    },
    key: function (key) {
      if (state.sub) state.sub.key(key)
    },
    // 加载完会直接换到首页：要是玩家正看着适龄提示，换完再盖回去
    destroy: function () {
      if (!state.sub) return
      state.sub = null
      setTimeout(function () { app.openLegal('age') }, 0)
    },
  }
}

module.exports = { createBootScene }
