const theme = require('../../theme')
const draw = require('../../draw')
const { EASES } = require('../../motion')
const { clamp, menuArt } = require('../../ui-meta')
const { icon } = require('../../icons')
const { byRole } = require('../../game/items')
const { sfx } = require('../../content')
const { tutLines } = require('./layout')

const TIP_KEY = 'zhaoyizhao-tip-' // 第一次玩不速之客/接力的引导卡，看过就记一下（每种玩法一次）
const TIPS = {
  mismatch: {
    title: '猜猜谁溜进了小屋？',
    body: '点问号盒读谜语，找出稀客和放错房间的东西。读谜语不扣星！',
  },
  relay: {
    title: '这间小屋，一起找',
    body: '找齐你的清单，再发给朋友接着找',
  },
}

function needsTip(platform, payload) {
  const mode = payload.level.mode
  if (payload.phase !== 'formal' || (mode !== 'mismatch' && !(mode === 'relay' && payload.seat !== 'b'))) return false
  try { return !platform.storage.get(TIP_KEY + mode) } catch (err) { return false }
}

function createTip(platform, images, round, seed, crateColors, overlays, controls) {
  const { introTitle, introText } = overlays
  const { mine } = round
  const tip = { mode: round.mode, t: 0, button: null }
  const state = { cardBody: '', cardW: 0, cardLines: [] }

  function close() {
    if (!round.waitingForTip) return
    try { platform.storage.set(TIP_KEY + tip.mode, '1') } catch (err) {}
    controls.press = ''
    controls.overlayDown = null
    round.dismissTip(platform.now())
    sfx(platform, 'tap')
  }

  function pointer(e) {
    if (e.type === 'down') {
      controls.press = draw.hit(e.x, e.y, tip.button) ? 'tipGo' : ''
      controls.overlayDown = e.id
    } else if (e.type === 'up' && controls.overlayDown === e.id) {
      controls.press = ''
      controls.overlayDown = null
      if (tip.t > 0.4) close()
    }
  }

  // 不速之客引导卡上“揭晓”用的贴纸：挑一个这关不用找的外来物，不剧透
  const tipSticker = (function () {
    if (tip && tip.mode === 'mismatch') {
      const ids = mine.map(function (v) { return v.id })
      const pool = byRole('foreign').filter(function (d) { return ids.indexOf(d.id) < 0 })
      if (pool.length) return pool[(seed >>> 0) % pool.length].id
    }
    return ''
  })()

  // 第一次玩不速之客 / 接力的引导卡：顶上一颗模式胶囊，一排小插图，标题、说明、这关要找几个，一个大按钮；点哪都能开始
  function drawTip(ctx, L, w, h, safe) {
    const T = tip
    const info = TIPS[T.mode]
    draw.scrim(ctx, w, h, 0.5)
    const cardW = Math.min(w - 40, 340)
    ctx.font = theme.sans(16, 700)
    if (state.cardBody !== info.body || state.cardW !== cardW) {
      state.cardBody = info.body
      state.cardW = cardW
      state.cardLines = tutLines(ctx, info.body, cardW - 44)
    }
    const lines = state.cardLines
    const heroY = 30
    const heroH = 86
    const titleY = heroY + heroH + 20
    const bodyY = titleY + 36
    const infoY = bodyY + (lines.length - 1) * 23 + 30
    const buttonY = infoY + 22
    const cardH = buttonY + 54 + 20
    const B = L.board
    const floor = h - Math.max(safe.bottom || 0, 12) - 12
    const y = Math.round(Math.max(L.bar.y + L.bar.h + 20, Math.min(floor - cardH, Math.max(B.y + 26, B.y + (B.h - cardH) / 2))))
    const x = Math.round((w - cardW) / 2)
    const cx = w / 2
    const k = 0.85 + 0.15 * EASES.outBack(clamp(T.t / 0.3, 0, 1))
    ctx.save()
    ctx.translate(cx, y + cardH / 2)
    ctx.scale(k, k)
    ctx.translate(-cx, -(y + cardH / 2))
    draw.card(ctx, x, y, cardW, cardH, 24, theme.paper)
    draw.star(ctx, x + 8, y + cardH - 10, 10, theme.sky)
    draw.star(ctx, x + cardW - 10, y + cardH - 14, 8, theme.butter)
    // 顶上胶囊：模式名 · 第几关
    ctx.font = theme.sans(14, 700)
    const pillW = Math.min(cardW - 40, ctx.measureText(introTitle).width + 32)
    draw.capsule(ctx, { x: cx - pillW / 2, y: y - 15, w: pillW, h: 30 }, theme.mint, introTitle, 14)
    if (T.mode === 'mismatch') drawTipMismatch(ctx, cx, y + heroY, heroH)
    else drawTipRelay(ctx, cx, y + heroY, heroH)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.teal
    draw.fitText(ctx, info.title, cardW - 40, 24, 700, 'serif')
    ctx.fillText(info.title, cx, y + titleY)
    ctx.fillStyle = theme.inkSoft
    ctx.font = theme.sans(16, 700)
    lines.forEach(function (line, i) {
      ctx.fillText(line, cx, y + bodyY + i * 23)
    })
    ctx.fillStyle = theme.ink
    draw.fitText(ctx, introText, cardW - 48, 14, 700, 'sans')
    ctx.fillText(introText, cx, y + infoY, cardW - 44)
    const button = { id: 'tipGo', x: x + 20, y: y + buttonY, w: cardW - 40, h: 54 }
    draw.button(ctx, button, '知道了，开始找', { fill: 'pop', pressed: controls.press === 'tipGo' })
    ctx.restore()
    T.button = button
  }

  // 一个小收纳盒（引导卡插图用）：label 写在盒子上；image 有就印贴纸，没有印“？”
  const tipLook = { face: '', lid: '', open: 0, image: null, known: false, label: '', badge: 0, flash: 0, squash: 0, dy: 0, alpha: 1, bump: 0, scale: 1 }
  function miniCrate(ctx, x, y, s, color, image, badge, bump) {
    const c = { x: Math.round(x - s / 2), y: Math.round(y), s: s, h: Math.round(s * 1.06) + 4 }
    tipLook.face = color[0]
    tipLook.lid = color[1]
    tipLook.image = image || null
    tipLook.known = !!image
    tipLook.badge = badge || 0
    tipLook.bump = bump || 0
    tipLook.label = ''
    draw.crateBack(ctx, c, tipLook)
    draw.crateFront(ctx, c, tipLook)
  }

  // 不速之客：吉祥物瞪大眼 → “？”盒子 → 箭头 → 揭晓后的盒子（印着贴纸、打了勾），揭晓的那个隔一会儿蹦一下
  function drawTipMismatch(ctx, cx, top, hh) {
    const s = 50
    const cy = top + hh / 2
    const pulse = (round.clock % 1.6) / 1.6
    const hop = pulse < 0.25 ? Math.sin((pulse / 0.25) * Math.PI) * 6 : 0
    if (!menuArt(ctx, images, 'scout', cx - 92, cy, 63)) draw.drawMascot(ctx, cx - 92, cy + 2, 20, 'wow')
    miniCrate(ctx, cx - 26, cy - s * 0.58, s, crateColors[0], null, 0, 0)
    // 箭头：一跳一跳往右指
    const ax = cx + 18 + (pulse < 0.5 ? Math.sin(pulse * 2 * Math.PI) * 3 : 0)
    icon(ctx, 'arrow-right', ax, cy, 25, theme.teal, 3)
    ctx.save()
    ctx.translate(0, -hop)
    miniCrate(ctx, cx + 64, cy - s * 0.58, s, crateColors[2 % crateColors.length], tipSticker ? images[tipSticker] : null, 1, pulse < 0.3 ? 1 - pulse / 0.3 : 0)
    ctx.restore()
    draw.star(ctx, cx + 98, cy - s * 0.62, 6 + 2 * Math.sin(round.clock * 6), theme.butter)
  }

  // 接力：你（吉祥物）找一半 → 分享 → 朋友（换个脸色的吉祥物）找另一半
  function drawTipRelay(ctx, cx, top, hh) {
    const cy = top + 24
    const bob = Math.sin(round.clock * 4) * 2
    if (!menuArt(ctx, images, 'scout', cx - 72, cy + bob, 57)) draw.drawMascot(ctx, cx - 72, cy + bob, 20, 'happy')
    if (!menuArt(ctx, images, 'guest', cx + 72, cy - bob, 56)) draw.drawMascot(ctx, cx + 72, cy - bob, 20, 'cheer', '#FFE3B3')
    // 中间：一条虚线弧 + 箭头（分享过去）
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = theme.ink
    ctx.lineWidth = 3.5
    ctx.setLineDash([2, 7])
    ctx.lineDashOffset = -round.clock * 18
    ctx.beginPath()
    ctx.moveTo(cx - 34, cy + 4)
    ctx.quadraticCurveTo(cx, cy - 22, cx + 30, cy + 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.moveTo(cx + 22, cy - 6)
    ctx.lineTo(cx + 32, cy + 3)
    ctx.lineTo(cx + 20, cy + 8)
    ctx.stroke()
    ctx.restore()
    draw.drawHeart(ctx, cx - 1, cy - 20 + bob * 0.5, 6, theme.coral)
    const labels = [['你找一半', cx - 72, theme.butter], ['朋友找另一半', cx + 72, '#C8F6D8']]
    labels.forEach(function (l) {
      ctx.font = theme.sans(13, 700)
      const lw = ctx.measureText(l[0]).width + 22
      draw.capsule(ctx, { x: l[1] - lw / 2, y: top + hh - 30, w: lw, h: 26 }, l[2], l[0], 13)
    })
  }

  return {
    close, pointer, draw: drawTip,
    step: function (dt) { tip.t += dt },
  }
}

module.exports = { needsTip, createTip }
