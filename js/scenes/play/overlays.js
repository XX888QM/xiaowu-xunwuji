const theme = require('../../theme')
const draw = require('../../draw')
const { EASES } = require('../../motion')
const { clamp, label, menuArt, sticker } = require('../../ui-meta')
const { icon } = require('../../icons')
const { houseById } = require('../../world/houses/index')
const content = require('../../content')
const { roundName, isFree } = require('../../game/free')
const { INTRO_TIME } = require('../../game/round-state')

const WIN_SLOW = 0.4 // 过关慢动作
const WIN_BANNER = 1.6 // “全部找齐！”横幅
const FAIL_BANNER = 1.1 // “时间到 / 机会用完”横幅
const PEEK_TIME = 1.7 // 连找时吉祥物从窗口角落探头说一句，停多久
const EXTRA_TITLES = { memory: '记忆', rush: '连找' }

// 标题跟 content.js 的 MODES 走（模式改名只改那里）
function modeTitle(level, payload) {
  if (payload.phase === 'tutorial') return '新手教程'
  return EXTRA_TITLES[level.mode] || content.modeById(level.mode).title
}

function stageTitle(level, payload) {
  const t = modeTitle(level, payload)
  if (payload.phase === 'tutorial') return t
  // 主线只报关数，支线同时报玩法名。
  const solo = level.mode === 'checklist'
  if (payload.phase === 'daily') return solo ? '今日难题' : '今日难题 · ' + t
  if (level.mode === 'relay' && payload.seat === 'b') return t + ' · 朋友的一半'
  const n = roundName({ phase: payload.phase, selectedMode: level.mode, clears: payload.clears })
  return solo ? n : t + ' · ' + n
}

function createOverlays(payload, round, boxes, screenOf, images) {
  const { level } = payload
  const { mine, unknownMode, heartCount, trail } = round
  const free = isFree(payload)

  // 一条带两个燕尾的横幅（过关/失败用）：燕尾往下错一点，像飘带折到后面
  function ribbon(ctx, cx, cy, w, h, fill, tailFill) {
    const tail = h * 0.5
    ;[-1, 1].forEach(function (side) {
      const x0 = cx + side * (w / 2 - 12)
      ctx.beginPath()
      ctx.moveTo(x0, cy - h * 0.18)
      ctx.lineTo(x0 + side * tail * 1.3, cy - h * 0.18)
      ctx.lineTo(x0 + side * tail * 0.85, cy + h * 0.22)
      ctx.lineTo(x0 + side * tail * 1.3, cy + h * 0.62)
      ctx.lineTo(x0, cy + h * 0.62)
      ctx.closePath()
      ctx.fillStyle = tailFill
      ctx.fill()
      draw.strokeInk(ctx, 3)
    })
    draw.card(ctx, cx - w / 2, cy - h / 2, w, h, 16, fill)
  }

  function introInfo() {
    const parts = []
    const astray = mine.filter(function (item) { return item.astray }).length
    if (unknownMode) parts.push(astray ? '混进来 ' + (mine.length - astray) + ' 个 · 放错房间 ' + astray + ' 个' : '混进来 ' + mine.length + ' 个')
    else if (level.mode === 'relay') parts.push('你找 ' + mine.length + ' 件')
    else if (boxes.length === 1) parts.push('不限时，慢慢找') // 目标句已经写了“找齐 N 个”，这里不再重复
    else {
      const same = boxes.every(function (b) { return b.total === boxes[0].total })
      parts.push(same ? boxes.length + ' 样，每样 ' + boxes[0].total + ' 个' : boxes.length + ' 样，共 ' + mine.length + ' 个')
    }
    if (heartCount > 0) parts.push(heartCount + ' 颗爱心')
    else parts.push('点错不扣分')
    return parts.join(' · ')
  }
  const introTitle = stageTitle(level, payload)
  // 开局卡片底下那行先报这关是哪栋房子（每关换一栋）
  const introText = (payload.phase === 'tutorial' ? '' : houseById(level.house).name + ' · ') + introInfo()
  const winTitle = level.mode === 'relay' ? (payload.seat === 'b' ? '一起找齐！' : '你的一半找齐！') : '全部找齐！'

  function drawIntro(ctx, L) {
    const B = L.board
    const t = INTRO_TIME - round.intro
    const u = clamp(t / 0.4, 0, 1)
    const alpha = clamp(round.intro / 0.3, 0, 1) * clamp(t / 0.15, 0, 1)
    const cardW = Math.min(B.w - 36, 340)
    const textW = cardW - 40
    // 目标一行放得下（字号最小缩到 18）就一行，否则 22 号折两行
    // 大字：清单关是一句小故事（level.story），别的是目标
    const headline = trail ? '按顺序各找一件' : level.story || level.objective
    let size = draw.fitText(ctx, headline, textW, 26, 700, 'serif')
    let lines = [headline]
    if (ctx.measureText(headline).width > textW || size < 18) {
      size = 22
      ctx.font = theme.serif(size, 700)
      lines = draw.wrapText(ctx, headline, textW).slice(0, 2)
    }
    const lineH = size + 10
    const cardH = 30 + lines.length * lineH + 46 + (trail ? 71 : 0)
    const cx = B.x + B.w / 2
    const cy = B.y + Math.max(B.h * 0.42, Math.min(B.h / 2, cardH / 2 + 32))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(cx, cy - (1 - u) * 30 - (1 - alpha) * 16)
    const k = 0.82 + 0.18 * EASES.outBack(u)
    ctx.scale(k, k)
    draw.card(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 22, theme.paper)
    menuArt(ctx, images, trail ? 'stamp-' + level.house : free ? 'compass' : level.mode === 'mismatch' ? 'guest' : 'scout', -cardW / 2 + 22, -cardH / 2 - 7, 50)
    draw.star(ctx, cardW / 2 - 8, cardH / 2 - 6, 9, theme.sky)
    // 顶上一颗小胶囊：模式名 · 第几关
    ctx.font = theme.sans(14, 700)
    const pillW = Math.min(cardW - 106, ctx.measureText(introTitle).width + 32)
    draw.capsule(ctx, { x: -pillW / 2, y: -cardH / 2 - 15, w: pillW, h: 30 }, theme.mint, introTitle, 14)
    ctx.fillStyle = theme.teal
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = theme.serif(size, 700)
    lines.forEach(function (line, i) {
      ctx.fillText(line, 0, -cardH / 2 + 30 + lineH / 2 + i * lineH)
    })
    if (trail) {
      const ty = cardH / 2 - 87
      const gap = Math.min(74, textW / 3)
      trail.ids.forEach(function (id, i) {
        const ix = (i - 1) * gap
        draw.capsule(ctx, { x: ix - 23, y: ty - 23, w: 46, h: 46 }, '#FFE8AF')
        sticker(ctx, images[id], ix, ty, 37)
        if (i < 2) icon(ctx, 'chevron-right', ix + gap / 2, ty, 18, theme.teal)
      })
      label(ctx, '通关盖章，跳过也能正常拿星', 0, cardH / 2 - 47, textW, 14, '#974C1A')
    }
    ctx.fillStyle = theme.inkSoft
    label(ctx, introText, 0, cardH / 2 - 26, textW, 15, theme.inkSoft)
    ctx.restore()
  }

  // 横幅宽：连燕尾（两边各多出约 34px）再算上弹出时 1.1 倍的回弹，都留在房子窗口里
  function winBannerW(B) {
    return Math.max(150, Math.min(280, (B.w - 20) / 1.1 - 70))
  }

  // 过关：闪白 → 房子压暗 → 背后一团暖光 + 转着的柔光束 → 横幅弹出，四周小星星一闪一闪
  function drawWin(ctx, L, finale) {
    const B = L.board
    const t = finale.t
    const cx = B.x + B.w / 2
    const cy = B.y + B.h * 0.4
    const bw = winBannerW(B)
    const u = clamp((t - 0.08) / 0.4, 0, 1)
    ctx.save()
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 22)
    ctx.clip()
    // 压暗房子（和失败定格同一个色），横幅和光才显得亮
    ctx.fillStyle = 'rgba(58, 42, 34, ' + (0.3 * clamp((t - 0.05) / 0.35, 0, 1)) + ')'
    ctx.fillRect(B.x, B.y, B.w, B.h)
    // 慢动作那一下：画面闪白
    if (t < WIN_SLOW) {
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.5 * (1 - t / WIN_SLOW)) + ')'
      ctx.fillRect(B.x, B.y, B.w, B.h)
    }
    if (u > 0) {
      const R = Math.hypot(B.w, B.h) * 0.6
      ctx.translate(cx, cy)
      // 光束：径向渐变（中心亮、往外淡没），每道一宽一窄叠两层，边缘是软的
      const rays = ctx.createRadialGradient(0, 0, bw * 0.12, 0, 0, R)
      rays.addColorStop(0, 'rgba(255, 246, 200, 0.9)')
      rays.addColorStop(0.4, 'rgba(255, 229, 106, 0.45)')
      rays.addColorStop(1, 'rgba(255, 229, 106, 0)')
      ctx.fillStyle = rays
      ctx.save()
      ctx.rotate(round.clock * 0.45)
      ;[[0.15, 0.35], [0.06, 0.6]].forEach(function (layer) {
        ctx.globalAlpha = layer[1] * u
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, R, a - layer[0], a + layer[0])
          ctx.closePath()
          ctx.fill()
        }
      })
      ctx.restore()
      // 横幅背后一团暖光
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, bw * 0.75)
      glow.addColorStop(0, 'rgba(255, 252, 230, 0.85)')
      glow.addColorStop(1, 'rgba(255, 240, 180, 0)')
      ctx.globalAlpha = u
      ctx.fillStyle = glow
      ctx.fillRect(-bw, -bw, bw * 2, bw * 2)
      ctx.globalAlpha = 1
    }
    ctx.restore()
  }

  // 过关横幅本身（在特效之后画，永远在最上层）：吉祥物从横幅左上角后面探出来欢呼
  function drawWinBanner(ctx, L, finale) {
    const B = L.board
    const t = finale.t
    const cx = B.x + B.w / 2
    const cy = B.y + B.h * 0.4
    const bw = winBannerW(B)
    const u = clamp((t - 0.08) / 0.4, 0, 1)
    if (u <= 0) return
    ctx.save()
    ctx.translate(cx, cy)
    const k = EASES.outBack(u)
    ctx.scale(k, k)
    // 吉祥物：横幅弹出后从它后面蹦上来，一跳一跳地欢呼（画在横幅前面会挡字，所以先画、被横幅压住下半截）
    const m = clamp((t - 0.3) / 0.35, 0, 1)
    if (m > 0) {
      const ms = 21
      const hop = Math.abs(Math.sin(round.clock * 6.5)) * 5
      const rise = EASES.outBack(m)
      ctx.save()
      ctx.translate(-bw / 2 + 32, -35 + ms * 0.3 - rise * (ms * 1.15 + hop))
      ctx.rotate(-0.12 + Math.sin(round.clock * 6.5) * 0.06)
      if (!menuArt(ctx, images, 'scout', 0, 0, ms * 2.7)) draw.drawMascot(ctx, 0, 0, ms, 'cheer')
      ctx.restore()
    }
    ribbon(ctx, 0, 0, bw, 70, theme.amber, '#D2611A')
    // 连找模式时间到也算过关：写找到几个，别说“全部找齐”
    const title = finale.reason === 'time' ? '找到 ' + round.found + ' 个！' : winTitle
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    draw.fitText(ctx, title, bw - 40, 34, 700, 'serif')
    ctx.lineWidth = 6
    ctx.lineJoin = 'round'
    ctx.strokeStyle = theme.ink
    ctx.strokeText(title, 0, 2)
    ctx.fillStyle = theme.white
    ctx.fillText(title, 0, 2)
    // 横幅四周的小星星：一闪一闪（大小变，不变透明）；左上角让给吉祥物
    const twinkle = [[bw / 2 - 6, -32, 12, theme.butter], [bw / 2 - 40, -46, 8, theme.white], [bw / 2 - 28, 42, 8, theme.butter],
      [-bw / 2 + 30, 44, 7, theme.white], [12, -50, 9, theme.butter]]
    twinkle.forEach(function (st, i) {
      const s = 0.75 + 0.35 * Math.sin(round.clock * 7 + i * 1.7)
      draw.star(ctx, st[0], st[1], st[2] * s, st[3])
    })
    ctx.restore()
  }

  function drawFail(ctx, L, fail) {
    const B = L.board
    const f = fail
    const t = f.t
    const title = f.reason === 'mistake' ? '机会用完' : '时间到！'
    // 定格：房子窗口压暗一点
    ctx.save()
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 22)
    ctx.fillStyle = 'rgba(58, 42, 34, ' + (t < FAIL_BANNER ? 0.22 : 0.1) + ')'
    ctx.fill()
    ctx.restore()
    if (t < FAIL_BANNER) {
      // 盖章：从大到小“啪”地落下
      const u = clamp(t / 0.18, 0, 1)
      const k = 1.7 - 0.7 * u * u
      const alpha = Math.min(1, t / 0.08) * clamp((FAIL_BANNER - t) / 0.2, 0, 1)
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(B.x + B.w / 2, B.y + B.h * 0.42)
      ctx.rotate(-0.06)
      ctx.scale(k, k)
      const bw = Math.min(B.w - 60, 260)
      // 吉祥物在章的右上角后面探头，垂着放大镜难过（章落下来之后才冒出来）
      const m = clamp((t - 0.22) / 0.3, 0, 1)
      if (m > 0) {
        const ms = 19
        ctx.save()
        ctx.translate(bw / 2 - 36, -33 + ms * 0.3 - EASES.outBack(m) * ms * 1.1)
        ctx.rotate(0.12 + Math.sin(round.clock * 3) * 0.04)
        draw.drawMascot(ctx, 0, 0, ms, 'sad')
        ctx.restore()
      }
      ribbon(ctx, 0, 0, bw, 66, theme.coral, '#C63A50')
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      draw.fitText(ctx, title, bw - 40, 32, 700, 'serif')
      ctx.lineWidth = 6
      ctx.lineJoin = 'round'
      ctx.strokeStyle = theme.ink
      ctx.strokeText(title, 0, 2)
      ctx.fillStyle = theme.white
      ctx.fillText(title, 0, 2)
      ctx.restore()
      return
    }
    // 巡视漏掉的东西：上方一条说明，目标画一个圈 + 名字
    const capW = Math.min(B.w - 32, 260)
    draw.capsule(ctx, { x: B.x + (B.w - capW) / 2, y: B.y + 12, w: capW, h: 34 }, theme.paper, '还差这几个 · 点一下跳过', 14)
    const item = f.tour[f.idx]
    if (!item || f.at < 0) return
    const s = screenOf(item)
    const p = clamp((t - f.at) / 0.3, 0, 1)
    if (p <= 0) return
    const r = Math.max(30, s.size * 0.75)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(s.x, s.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2.1 * p)
    ctx.lineWidth = 9
    ctx.strokeStyle = theme.ink
    ctx.stroke()
    ctx.lineWidth = 5
    ctx.strokeStyle = '#FF4060'
    ctx.stroke()
    ctx.restore()
    if (p >= 1) {
      ctx.font = theme.sans(14, 700)
      const nw = ctx.measureText(item.name).width + 26
      const nx = clamp(s.x - nw / 2, B.x + 8, B.x + B.w - 8 - nw)
      const ny = Math.min(B.y + B.h - 40, s.y + r + 8)
      draw.capsule(ctx, { x: nx, y: ny, w: nw, h: 30 }, theme.butter, item.name, 14)
    }
  }

  function drawPause(ctx, w, h, safe, press) {
    const roomH = h - safe.top - Math.max(12, safe.bottom)
    const tight = roomH < 460
    const bh = tight ? 45 : 52
    const gap = tight ? 8 : 12
    const header = tight ? 102 : 128
    const cardW = Math.min(w - 40, 348)
    const cardH = header + 3 * bh + 2 * gap + 20
    const y = safe.top + Math.max(4, (roomH - cardH + 16) / 2)
    const card = { x: (w - cardW) / 2, y, w: cardW, h: cardH }
    const x = card.x + 17
    const full = cardW - 34
    const half = (full - gap) / 2
    const start = y + header
    const end = start + 2 * (bh + gap)
    const buttons = [
      { id: 'resume', x, y: start, w: full, h: bh, text: '继续' },
      { id: 'retry', x, y: start + bh + gap, w: full, h: bh, text: free ? '重开这一局' : '重开这一关', glyph: 'rotate-ccw' },
      { id: 'home', x, y: end, w: half, h: bh, text: '回首页', glyph: 'house' },
      { id: 'settings', x: x + half + gap, y: end, w: half, h: bh, text: '设置', glyph: 'settings' },
    ]
    draw.scrim(ctx, w, h, 0.53)
    draw.card(ctx, card.x, y, cardW, cardH, 28, theme.paper)
    const mx = w / 2
    const size = tight ? 54 : 78
    if (!menuArt(ctx, images, 'scout', mx, y + 5, size)) draw.drawMascot(ctx, mx, y + 5, size * 0.38, 'happy')
    draw.star(ctx, mx - size * 0.69, y + 10, 8, theme.butter)
    draw.star(ctx, mx + size * 0.72, y - 2, 10, theme.sky)
    label(ctx, '先停一下', mx, y + header - (tight ? 55 : 65), full, tight ? 21 : 25, theme.teal, 'center', 800)
    const sub = round.tutorial ? introTitle : introTitle + '  ·  已找 ' + round.found + '/' + mine.length + ' 件'
    label(ctx, sub, mx, y + header - 30, full, 15, theme.inkSoft)
    buttons.forEach(function (button) {
      if (button.id === 'resume') {
        draw.button(ctx, button, button.text, { fill: 'pop', pressed: press === button.id })
        return
      }
      draw.pressable(ctx, button, press === button.id, function () {
        draw.button(ctx, button, '', { fill: button.id === 'retry' ? 'sky' : 'paper', radius: 18 })
        const mid = button.x + button.w / 2
        const cy = button.y + bh / 2 - 2
        ctx.font = theme.sans(16, 700)
        icon(ctx, button.glyph, mid - ctx.measureText(button.text).width / 2 - 4, cy, 18, theme.teal)
        label(ctx, button.text, mid + 12, cy, button.w - 34, 16, theme.ink)
      })
    })
    return { card: card, buttons: buttons }
  }

  // 连找时吉祥物从房子窗口左上角探出头，旁边一个小气泡夸一句；只是画，不挡手指
  function drawPeek(ctx, B, peek) {
    const t = round.clock - peek.at
    if (t < 0 || t > PEEK_TIME) return
    const k = t < 0.3 ? EASES.outBack(t / 0.3) : t > PEEK_TIME - 0.3 ? 1 - EASES.inOutCubic((t - (PEEK_TIME - 0.3)) / 0.3) : 1
    const ms = 19
    const x = B.x + ms * 1.1 - (1 - k) * ms * 2.8
    const y = B.y + 46 + Math.sin(round.clock * 7) * 1.5
    ctx.save()
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 22)
    ctx.clip()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.22)
    if (!menuArt(ctx, images, 'scout', 0, 0, ms * 2.55)) draw.drawMascot(ctx, 0, 0, ms, 'wow')
    ctx.restore()
    ctx.restore()
    // 从窗口边框后面钻出来：把那一段描边再描一遍
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 22)
    ctx.strokeStyle = '#725540'
    ctx.lineWidth = 2.5
    ctx.stroke()
    // 小气泡：头完全探出来以后弹出
    const b = clamp((t - 0.18) / 0.22, 0, 1) * (t > PEEK_TIME - 0.3 ? k : 1)
    if (b <= 0.02) return
    ctx.font = theme.sans(15, 700)
    const tw = ctx.measureText(peek.text).width
    const bw = tw + 24
    const bh = 32
    const bx = B.x + ms * 2.8 + 6
    const by = y - ms - 14
    ctx.save()
    ctx.translate(bx, by + bh / 2)
    const s = EASES.outBack(b)
    ctx.scale(s, s)
    ctx.translate(-bx, -(by + bh / 2))
    draw.card(ctx, bx, by, bw, bh, 14, theme.white)
    // 尾巴指向吉祥物
    ctx.beginPath()
    ctx.moveTo(bx + 2.5, by + bh - 16)
    ctx.lineTo(bx - 9, by + bh - 4)
    ctx.lineTo(bx + 2.5, by + bh - 7)
    ctx.fillStyle = theme.white
    ctx.fill()
    draw.strokeInk(ctx, 3)
    ctx.fillStyle = theme.ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(peek.text, bx + bw / 2, by + bh / 2 + 1)
    ctx.restore()
  }

  return { introTitle, introText, drawIntro, drawWin, drawWinBanner, drawFail, drawPause, drawPeek }
}

module.exports = { createOverlays, stageTitle, WIN_SLOW, WIN_BANNER, FAIL_BANNER }
