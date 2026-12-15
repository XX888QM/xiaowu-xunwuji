const theme = require('../../theme')
const draw = require('../../draw')
const { EASES } = require('../../motion')
const { clamp, menuArt } = require('../../ui-meta')
const { icon } = require('../../icons')
const { sfx } = require('../../content')
const tutorial = require('../../game/tutorial')
const { tutLines } = require('./layout')

// 步骤由 game/tutorial 推进。这里只记按钮热区、排版缓存和已经说过的提示。
function createGuide(round, platform, images, screenOf, controls, leave) {
  const { tutorial: tut, mine, byUid } = round
  const state = {
    tutZones: [], // 教程卡片按钮和“跳过”（画的时候更新）
    bubbleText: '',
    bubbleAt: 0,
    bubbleMax: 0,
    bubbleLines: [],
    bubbleW: 0,
    cardBody: '',
    cardW: 0,
    cardLines: [],
    doneLabel: '',
  }

  // 欢迎卡、认识收纳盒、完成卡这三步挡住房子；别的步骤房子照常能拖、能点
  function tutModal() {
    return !!tut && (tut.step === 'welcome' || tut.step === 'shelf' || tut.step === 'done')
  }

  function tutAct(id) {
    sfx(platform, 'tap')
    if (id === 'tutGo') {
      tutorial.advance(tut)
      return
    }
    // 跳过 / 完成卡的按钮：重玩的回首页，第一次的直接进第 1 关
    leave()
  }

  // 右上角“跳过”和卡片按钮随时认；挡住房子的那几步，点哪都不落到房子上（收纳盒那一步点任意处继续）
  function tutPointer(e) {
    const modal = tutModal()
    if (e.type === 'down') {
      let id = ''
      state.tutZones.forEach(function (z) { if (draw.hit(e.x, e.y, z)) id = z.id })
      if (!id && !modal) return false
      controls.press = id
      controls.overlayDown = e.id
      return true
    }
    if (e.type === 'move') return modal
    if (controls.overlayDown !== e.id) return modal
    const was = controls.press
    controls.press = ''
    controls.overlayDown = null
    if (e.type !== 'up') return true
    const zone = state.tutZones.filter(function (z) { return z.id === was })[0]
    if (zone && draw.hit(e.x, e.y, zone)) tutAct(was)
    else if (!was && tut.step === 'shelf') {
      sfx(platform, 'tap')
      tutorial.advance(tut)
    }
    return true
  }

  // 遮罩挖洞：整屏压暗，只留一个圆角洞（洞逆时针画，非零环绕下就是空的），洞边一圈呼吸的亮边
  function drawMask(ctx, w, h, hole, alpha) {
    const x = hole.x
    const y = hole.y
    const hw = hole.w
    const hh = hole.h
    const r = Math.min(hole.r, hw / 2, hh / 2)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(w, 0)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x, y, x, y + hh, r)
    ctx.arcTo(x, y + hh, x + hw, y + hh, r)
    ctx.arcTo(x + hw, y + hh, x + hw, y, r)
    ctx.arcTo(x + hw, y, x, y, r)
    ctx.closePath()
    ctx.fillStyle = 'rgba(30, 20, 14, ' + alpha + ')'
    ctx.fill()
    const k = 0.5 + 0.5 * Math.sin(round.clock * 5)
    const p = 2 + k * 3
    draw.roundRect(ctx, x - p, y - p, hw + p * 2, hh + p * 2, r + p)
    ctx.lineWidth = 4
    ctx.strokeStyle = theme.butter
    ctx.stroke()
    ctx.restore()
  }

  // 说话气泡：尾巴指着 anchor；side 先试 'above' / 'below'，放不下换另一边；气泡永远在顶栏下面、屏幕里面
  function drawBubble(ctx, L, w, h, v, anchor, side, gapUp, gapDown, tail) {
    const text = v.bubble
    const maxW = Math.min(w - 32, 300)
    // 换了句话（或屏幕宽度变了）才重新折行：行数不变的前提下把宽度收到最窄，免得最后一行只剩一个字
    if (text !== state.bubbleText || maxW !== state.bubbleMax) {
      if (text !== state.bubbleText) state.bubbleAt = round.clock
      state.bubbleText = text
      state.bubbleMax = maxW
      ctx.font = theme.sans(16, 700)
      const lines = tutLines(ctx, text, maxW - 32)
      let tw = 0
      lines.forEach(function (line) { tw = Math.max(tw, ctx.measureText(line).width) })
      if (v.sub) {
        ctx.font = theme.sans(13, 700)
        tw = Math.max(tw, ctx.measureText(v.sub).width)
      }
      state.bubbleLines = lines
      state.bubbleW = Math.min(maxW, Math.ceil(tw) + 32)
    }
    const lines = state.bubbleLines
    const bw = state.bubbleW
    const bh = 20 + lines.length * 22 + (v.sub ? 20 : 0)
    const top = L.bar.y + L.bar.h + 4
    const floor = h - Math.max(platform.safe.bottom || 0, 8) - 6
    const upY = anchor.y - gapUp - bh
    const downY = anchor.y + gapDown
    let y = side === 'above' ? (upY >= top ? upY : downY) : (downY + bh <= floor ? downY : upY)
    y = clamp(y, top, floor - bh)
    const x = clamp(anchor.x - bw / 2, 16, w - 16 - bw)
    const k = EASES.outBack(clamp((round.clock - state.bubbleAt) / 0.28, 0, 1))
    const cx = x + bw / 2
    const cy = y + bh / 2
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k)
    ctx.translate(-cx, -cy)
    draw.card(ctx, x, y, bw, bh, 16, theme.white)
    // 尾巴：底边压住气泡的描边，只描两条斜边，看起来和气泡是一体的
    const below = y >= anchor.y
    if (tail && (below || y + bh <= anchor.y)) {
      const tx = clamp(anchor.x, x + 20, x + bw - 20)
      const edge = below ? y + 2.5 : y + bh - 2.5
      const tip = below ? Math.max(anchor.y + 2, y - 13) : Math.min(anchor.y - 2, y + bh + 13)
      ctx.beginPath()
      ctx.moveTo(tx - 9, edge)
      ctx.lineTo(tx, tip)
      ctx.lineTo(tx + 9, edge)
      ctx.fillStyle = theme.white
      ctx.fill()
      draw.strokeInk(ctx, 3.5)
    }
    ctx.fillStyle = theme.ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = theme.sans(16, 700)
    lines.forEach(function (line, i) {
      ctx.fillText(line, cx, y + 21 + i * 22)
    })
    if (v.sub) {
      ctx.fillStyle = theme.inkSoft
      ctx.font = theme.sans(13, 700)
      ctx.fillText(v.sub, cx, y + bh - 19)
    }
    ctx.restore()
  }

  // 卡通手指：指尖在 (x, y)，手在右下方；press 0..1 按下去的程度
  function drawFinger(ctx, x, y, press) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.5)
    const k = 1 - press * 0.1
    ctx.scale(k, k)
    ctx.fillStyle = theme.white
    // 弯着的两根指头（露在手掌上沿）、大拇指、手掌、伸直的食指
    ctx.beginPath()
    ctx.arc(11, 23, 5.5, 0, Math.PI * 2)
    ctx.fill()
    draw.strokeInk(ctx, 3)
    ctx.beginPath()
    ctx.arc(17.5, 26, 4.5, 0, Math.PI * 2)
    ctx.fill()
    draw.strokeInk(ctx, 3)
    ctx.save()
    ctx.translate(-8.5, 33)
    ctx.rotate(-0.5)
    ctx.scale(0.62, 1)
    ctx.beginPath()
    ctx.arc(0, 0, 8, 0, Math.PI * 2)
    ctx.restore()
    ctx.fill()
    draw.strokeInk(ctx, 3)
    draw.roundRect(ctx, -8, 22, 29, 25, 10)
    ctx.fill()
    draw.strokeInk(ctx, 3)
    draw.roundRect(ctx, -6, 0, 12, 31, 6)
    ctx.fill()
    draw.strokeInk(ctx, 3)
    ctx.restore()
  }

  // 点一下的动画：手指抬起、按下，按下时冒一圈波纹
  function drawTapHint(ctx, x, y) {
    const u = (round.clock % 1.3) / 1.3
    const press = u < 0.3 ? 0 : u < 0.42 ? (u - 0.3) / 0.12 : u < 0.6 ? 1 : u < 0.72 ? 1 - (u - 0.6) / 0.12 : 0
    if (u >= 0.42 && u < 0.92) {
      const q = (u - 0.42) / 0.5
      ctx.save()
      ctx.globalAlpha = 1 - q
      ctx.beginPath()
      ctx.arc(x, y, 8 + q * 30, 0, Math.PI * 2)
      ctx.lineWidth = 4
      ctx.strokeStyle = theme.white
      ctx.stroke()
      ctx.restore()
    }
    const lift = (1 - press) * 12
    drawFinger(ctx, x + lift * 0.45, y + lift * 0.9, press)
  }

  // 拖动的动画：手指按住、沿 dir 划过去，身后拖一道白线
  function drawDragHint(ctx, B, dir) {
    const cx = B.x + B.w / 2
    const cy = B.y + B.h * 0.55
    const len = Math.min(B.w, B.h) * 0.26
    const u = (round.clock % 1.8) / 1.8
    const p = EASES.inOutCubic(clamp((u - 0.15) / 0.55, 0, 1))
    const alpha = u < 0.1 ? u / 0.1 : u > 0.85 ? (1 - u) / 0.15 : 1
    const x0 = cx - dir.x * len
    const y0 = cy - dir.y * len
    const x = x0 + dir.x * 2 * len * p
    const y = y0 + dir.y * 2 * len * p
    ctx.save()
    ctx.globalAlpha = alpha
    if (p > 0.02) {
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x, y)
      ctx.lineCap = 'round'
      ctx.lineWidth = 12
      ctx.strokeStyle = 'rgba(58, 42, 34, 0.35)'
      ctx.stroke()
      ctx.lineWidth = 7
      ctx.strokeStyle = theme.white
      ctx.stroke()
    }
    drawFinger(ctx, x, y, u > 0.12 && u < 0.75 ? 1 : 0)
    ctx.restore()
  }

  // 圈住一个按钮或目标：一圈常亮的黄圈 + 往外扩散的波纹
  function pulseRing(ctx, x, y, r) {
    const u = (round.clock % 1.1) / 1.1
    ctx.save()
    ;[r, r + u * 22].forEach(function (rr, i) {
      ctx.globalAlpha = i ? 1 - u : 1
      ctx.beginPath()
      ctx.arc(x, y, rr, 0, Math.PI * 2)
      ctx.lineWidth = 8
      ctx.strokeStyle = theme.ink
      ctx.stroke()
      ctx.lineWidth = 5
      ctx.strokeStyle = theme.butter
      ctx.stroke()
    })
    ctx.restore()
  }

  // 欢迎卡 / 完成卡：顶上一枚圆章印着要找的东西，标题、一句话、一个大按钮；欢迎卡右上角一行小字“跳过教程”。
  // 卡片放在房子窗口中间（圆章不压收纳盒），矮屏放不下就贴着底边
  function drawTutCard(ctx, L, w, h, safe, title, body, label, buttonId, withSkip) {
    draw.scrim(ctx, w, h, 0.5)
    const cardW = Math.min(w - 40, 340)
    // 卡片每帧都画：折行只在换卡片/换宽度时算一次
    ctx.font = theme.sans(16, 700)
    if (state.cardBody !== body || state.cardW !== cardW) {
      state.cardBody = body
      state.cardW = cardW
      state.cardLines = tutLines(ctx, body, cardW - 48)
    }
    const lines = state.cardLines
    const titleY = 64
    const bodyY = titleY + 38
    const buttonY = bodyY + (lines.length - 1) * 24 + 30
    const cardH = buttonY + 54 + 20
    const B = L.board
    const floor = h - Math.max(safe.bottom || 0, 12) - 12
    const y = Math.round(Math.min(floor - cardH, Math.max(B.y + 40, B.y + (B.h - cardH) / 2)))
    const x = Math.round((w - cardW) / 2)
    const cx = w / 2
    const k = 0.85 + 0.15 * EASES.outBack(clamp(tut.t / 0.3, 0, 1))
    ctx.save()
    ctx.translate(cx, y + cardH / 2)
    ctx.scale(k, k)
    ctx.translate(-cx, -(y + cardH / 2))
    draw.card(ctx, x, y, cardW, cardH, 24, theme.paper)
    draw.star(ctx, x + 8, y + cardH - 10, 10, theme.sky)
    draw.star(ctx, x + cardW - 10, y + cardH - 14, 8, theme.butter)
    // 小侦探带着目标贴纸出现。贴纸留在卡片外沿，不挡下面的第一行。
    const dog = menuArt(ctx, images, 'scout', cx - 12, y - 2, 78)
    const badgeX = dog ? cx + 32 : cx
    const badgeY = y + (dog ? 14 : 0)
    const badgeR = dog ? 23 : 30
    ctx.beginPath()
    ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2)
    ctx.fillStyle = '#FFE8A5'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#956137'
    ctx.stroke()
    const img = mine[0] && images[mine[0].id]
    const r = badgeR - 6
    if (img) ctx.drawImage(img, badgeX - r, badgeY - r, r * 2, r * 2)
    if (buttonId === 'tutDone') {
      ctx.beginPath()
      ctx.arc(badgeX + r, badgeY + 12, 10, 0, Math.PI * 2)
      ctx.fillStyle = theme.teal
      ctx.fill()
      ctx.strokeStyle = theme.paper
      ctx.stroke()
      icon(ctx, 'check', badgeX + r, badgeY + 12, 15, theme.white, 3)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.teal
    draw.fitText(ctx, title, cardW - 40, 26, 700, 'serif')
    ctx.fillText(title, cx, y + titleY)
    ctx.fillStyle = theme.inkSoft
    ctx.font = theme.sans(16, 700)
    lines.forEach(function (line, i) {
      ctx.fillText(line, cx, y + bodyY + i * 24)
    })
    const button = { id: buttonId, x: x + 20, y: y + buttonY, w: cardW - 40, h: 54 }
    draw.button(ctx, button, label, { fill: 'pop', pressed: controls.press === buttonId })
    state.tutZones.push(button)
    ctx.restore()
  }

  function drawTutorial(ctx, L, w, h, safe) {
    const B = L.board
    state.tutZones.length = 0
    if (tut.step === 'welcome') {
      drawTutCard(ctx, L, w, h, safe, tutorial.TEXT.welcomeTitle, tutorial.TEXT.welcome, tutorial.TEXT.start, 'tutGo', true)
    } else if (tut.step === 'done') {
      drawTutCard(ctx, L, w, h, safe, tutorial.TEXT.doneTitle, tutorial.TEXT.done, state.doneLabel, 'tutDone', false)
      return
    } else {
      const v = tutorial.view(tut, round.leftUids)
      const item = byUid[tutorial.target(tut, round.leftUids)]
      const spot = item ? screenOf(item) : null
      const onBoard = !!spot && draw.hit(spot.x, spot.y, B)
      const r = spot ? clamp(spot.size * 0.75, 34, 70) : 34
      let shelf = null
      if (L.cells.length) {
        let x0 = 1e9
        let x1 = -1e9
        let y1 = -1e9
        L.cells.forEach(function (c) {
          x0 = Math.min(x0, c.x)
          x1 = Math.max(x1, c.x + c.s)
          y1 = Math.max(y1, c.y + c.h)
        })
        shelf = { x: x0 - 18, y: L.shelf.y - 6, w: x1 - x0 + 36, h: y1 - L.shelf.y + 14, r: 16 }
      }
      const H = L.hint
      const A = L.all
      if (v.mask === 'shelf' && shelf) drawMask(ctx, w, h, shelf, 0.55)
      else if (v.mask === 'target' && onBoard) drawMask(ctx, w, h, { x: spot.x - r, y: spot.y - r, w: r * 2, h: r * 2, r: r }, 0.45)
      else if (v.mask === 'lens') drawMask(ctx, w, h, { x: H.x - 8, y: H.y - 8, w: H.w + 16, h: H.h + 16, r: H.w / 2 + 8 }, 0.35)
      if (v.flash && onBoard) pulseRing(ctx, spot.x, spot.y, Math.max(26, spot.size * 0.6))
      if (v.ring === 'all') pulseRing(ctx, A.x + A.w / 2, A.y + A.h / 2, A.w / 2 + 4)
      if (v.finger === 'tap' && onBoard) drawTapHint(ctx, spot.x + spot.size * 0.12, spot.y + spot.size * 0.12)
      if (v.finger === 'drag') {
        // 手指往哪划：让隔壁那个往画面中间挪（内容跟着手走，所以朝它的反方向划）
        const last = byUid[tut.lastUid]
        const s = last ? screenOf(last) : null
        const dx = s ? B.x + B.w / 2 - s.x : -1
        const dy = s ? B.y + B.h / 2 - s.y : 0
        const n = Math.hypot(dx, dy) || 1
        drawDragHint(ctx, B, { x: dx / n, y: dy / n })
      }
      if (v.bubble) {
        const at = v.at === 'target' && !onBoard ? 'top' : v.at
        if (at === 'shelf' && shelf) drawBubble(ctx, L, w, h, v, { x: shelf.x + shelf.w / 2, y: shelf.y + shelf.h }, 'below', 12, 14, true)
        else if (at === 'target') drawBubble(ctx, L, w, h, v, spot, 'above', r + 14, r + 62, true)
        else if (at === 'all') drawBubble(ctx, L, w, h, v, { x: A.x + A.w / 2, y: A.y - 4 }, 'above', 14, 14, true)
        else if (at === 'lens') drawBubble(ctx, L, w, h, v, { x: H.x + H.w / 2, y: H.y - 8 }, 'above', 14, 14, true)
        else drawBubble(ctx, L, w, h, v, { x: B.x + B.w / 2, y: B.y + 10 }, 'below', 0, 0, false)
      }
    }
    // 右上角“跳过”：压在遮罩上面，一直亮着
    const R = L.right
    const skip = { id: 'skip', x: R.x, y: R.y, w: R.w, h: R.h }
    draw.pressable(ctx, skip, controls.press === 'skip', function () {
      draw.capsule(ctx, { x: R.x, y: R.y + 5, w: R.w, h: 34 }, theme.paper, '跳过 ›', 15)
    })
    state.tutZones.push(skip)
  }

  // 教程语音：气泡/卡片换了一句，就把那一句念出来（同一句 10 秒内不重复念，比如点错提醒完又回到“点一下”）
  const VOICE_OF = {}
  ;['shelf', 'point', 'pointMiss', 'praise1', 'praise2', 'again', 'last', 'lastNear', 'zoom', 'lens', 'lensUsed'].forEach(function (key) {
    VOICE_OF[tutorial.TEXT[key]] = key
  })
  const spoken = {}
  let voiceKey = ''
  function speakTutorial() {
    let key = ''
    if (tut.step === 'welcome') key = 'welcome'
    else if (tut.step === 'done') key = 'done'
    else {
      const v = tutorial.view(tut, round.leftUids)
      key = (v.bubble && VOICE_OF[v.bubble]) || ''
    }
    if (key === voiceKey) return
    voiceKey = key
    if (!key || !platform.say) return
    if (spoken[key] != null && round.clock - spoken[key] < 10) return
    spoken[key] = round.clock
    platform.say(key)
  }

  function enter() {
    if (tut.step === 'welcome') tutAct('tutGo')
    else if (tut.step === 'shelf') tutorial.advance(tut)
    else if (tut.step === 'done') tutAct('tutDone')
  }

  return {
    enter, modal: tutModal, pointer: tutPointer, draw: drawTutorial, speak: speakTutorial,
    done: function (label) { state.doneLabel = label },
  }
}

module.exports = { createGuide }
