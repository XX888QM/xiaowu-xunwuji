const theme = require('../../theme')
const draw = require('../../draw')
const { EASES } = require('../../motion')
const { clamp, label, menuArt } = require('../../ui-meta')
const { icon } = require('../../icons')
const { heartX } = require('./layout')

const NAG_AFTER = 20 // 只剩 1–2 件、这么久没找到新的，放大镜闪

function createHud(round, clues, boxById, images) {
  const { mine, heartCount, hintTotal, mystery, trail } = round
  const heartBreak = Array(heartCount).fill(-9)
  let timeText = ''
  let timeSec = -1
  let pickedAt = -10
  let trailAt = -10
  let trailStep = 0
  let missed = false
  let clearedAt = -10

  function picked(item) {
    pickedAt = round.clock
    if (clues && !mystery && clues.cleared(item.room)) clearedAt = round.clock
    if (trail && (trailStep !== trail.index || missed !== trail.missed)) {
      trailAt = pickedAt
      trailStep = trail.index
      missed = trail.missed
    }
  }

  function breakHeart(idx) {
    heartBreak[idx] = round.clock
  }

  function drawTopBar(ctx, L, press) {
    const A = L.back
    draw.pressable(ctx, A, press === 'back', function () {
      draw.card(ctx, A.x + 3, A.y + 3, 42, 42, 21, theme.paper)
      icon(ctx, 'pause', A.x + 24, A.y + 24, 22, theme.teal, 2.6)
    })
    const T = L.timer
    const cy = T.y + T.h / 2
    if (round.tutorial) {
      label(ctx, '新手教程', T.x + T.w / 2, cy, T.w, 19, theme.teal)
      return
    }
    const sec = Math.max(0, Math.floor(round.elapsed))
    if (sec !== timeSec) {
      timeSec = sec
      const s = sec % 60
      timeText = Math.floor(sec / 60) + ':' + (s < 10 ? '0' : '') + s
    }
    draw.capsule(ctx, { x: T.x, y: cy - 17, w: T.w, h: 34 }, '#FFFCF5')
    icon(ctx, 'clock-3', T.x + 18, cy, 18, theme.teal)
    label(ctx, timeText, T.x + T.w / 2 + 11, cy, T.w - 33, 17, theme.ink)
    const chain = round.comboLeft()
    if (chain) {
      ctx.beginPath()
      ctx.arc(T.x + 18, cy, 12, -Math.PI / 2, Math.PI * (2 * chain - 0.5))
      ctx.strokeStyle = '#E76B20'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.stroke()
    }
    // 已找件数和爱心始终分开，后期大关也能一眼看清总进度。
    const M = L.meter
    const frac = clamp(round.found / Math.max(1, mine.length), 0, 1)
    const count = round.mode === 'rush' ? String(round.found) : round.found + '/' + mine.length
    const prefix = M.w >= 92 ? '已找 ' : ''
    label(ctx, prefix + count, M.x + M.w / 2, cy - 5, M.w - 4, 16, '#234E48')
    const barW = Math.min(125, M.w - 5)
    const x = M.x + (M.w - barW) / 2
    draw.roundRect(ctx, x, cy + 9, barW, 6, 3)
    ctx.fillStyle = 'rgba(49,89,79,0.19)'
    ctx.fill()
    if (frac > 0) {
      draw.roundRect(ctx, x, cy + 9, Math.max(6, barW * frac), 6, 3)
      ctx.fillStyle = '#239C78'
      ctx.fill()
      const age = round.clock - pickedAt
      if (age < 0.5) {
        ctx.save()
        ctx.globalAlpha *= 1 - age * 2
        draw.star(ctx, x + barW * frac, cy + 11, 5 + Math.sin(age * Math.PI * 2) * 3, theme.butter)
        ctx.restore()
      }
    }
    const R = L.right
    if (!heartCount) {
      label(ctx, '不限时', R.x + R.w / 2, cy, R.w, 15, theme.teal)
    } else if (!R.step) {
      draw.drawHeart(ctx, heartX(R, 0), cy, 10, theme.coral)
      label(ctx, '×' + Math.max(0, heartCount - round.mistakes), R.x + 43, cy, 36, 17, theme.ink)
    } else {
      const r = Math.min(9, (R.step - 3) / 2)
      for (let i = 0; i < heartCount; i++) {
        const x = heartX(R, i)
        const lost = i >= heartCount - round.mistakes
        draw.drawHeart(ctx, x, cy, r, lost ? '#EFE4D4' : theme.coral)
        const tb = round.clock - heartBreak[i]
        if (lost && tb >= 0 && tb < 0.65) drawBrokenHeart(ctx, x, cy, r, tb / 0.65)
      }
    }
  }

  // 心碎：沿锯齿裂成左右两半，以心尖为轴往两边翻开，再往下掉（白光圈和碎屑在 miss 里用 fx 放）。
  // 前 60% 是实心的；之后缩小消失，不靠变透明（墨边 + 珊瑚色半透明叠起来会糊成灰紫色）。
  const CRACK = [[0, -0.38], [-0.2, -0.05], [0.18, 0.3], [-0.08, 0.62], [0, 0.95]]
  function crackHalf(ctx, r, side) {
    ctx.beginPath()
    ctx.moveTo(CRACK[0][0] * r, CRACK[0][1] * r - r * 0.9)
    ctx.lineTo(side * r * 1.8, -r * 1.4)
    ctx.lineTo(side * r * 1.8, r * 1.4)
    ctx.lineTo(0, r * 1.4)
    for (let i = CRACK.length - 1; i >= 0; i--) ctx.lineTo(CRACK[i][0] * r, CRACK[i][1] * r)
    ctx.closePath()
  }
  function drawBrokenHeart(ctx, x, y, r, u) {
    const open = EASES.outCubic(Math.min(1, u / 0.3))
    const drop = u > 0.2 ? (u - 0.2) / 0.8 : 0
    const fall = drop * drop * 38
    const k = u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.4)
    if (k <= 0.02) return
    ;[-1, 1].forEach(function (side) {
      ctx.save()
      // 以心尖 (0, 0.95r) 为轴：先平移到心尖，转开，再挪回去
      ctx.translate(x + side * (open * 2 + drop * 7), y + r * 0.95 + fall)
      ctx.rotate(side * (open * 0.5 + drop * 0.6))
      ctx.scale(k, k)
      ctx.translate(0, -r * 0.95)
      crackHalf(ctx, r, side)
      ctx.clip()
      draw.drawHeart(ctx, 0, 0, r, theme.coral)
      // 裂口也描上墨边（被裁掉一半，正好是这一半的边）
      ctx.beginPath()
      CRACK.forEach(function (p, i) {
        if (i) ctx.lineTo(p[0] * r, p[1] * r)
        else ctx.moveTo(p[0] * r, p[1] * r)
      })
      ctx.lineWidth = Math.max(2, r * 0.3)
      ctx.lineJoin = 'round'
      ctx.strokeStyle = theme.ink
      ctx.stroke()
      ctx.restore()
    })
  }

  // 只标当前应找的那一盒。盒子右上角仍留给“已找齐”，两种状态不会混在一起。
  function drawTrail(ctx, L) {
    if (!trail || round.status !== 'play' || round.intro > 0 || trail.missed) return
    const age = round.clock - trailAt
    for (let i = 0; i < 3; i++) {
      const c = L.cells[boxById[trail.ids[i]].index]
      if (!c) continue
      const done = i < trail.index
      const next = i === trail.index
      const r = Math.min(10, c.s * 0.203)
      const x = c.x + r * 0.56
      const y = c.y + r * 0.74
      if (next) {
        ctx.beginPath()
        ctx.arc(x, y, r + 3 + 1.6 * Math.sin(round.clock * 4), 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(253,183,33,0.44)'
        ctx.fill()
      }
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = done ? theme.teal : next ? theme.butter : theme.paper
      ctx.fill()
      ctx.strokeStyle = done ? theme.white : next ? '#965515' : '#B29073'
      ctx.lineWidth = 1.5
      ctx.stroke()
      if (done) icon(ctx, 'check', x, y, r * 1.48, theme.white, 3.2)
      else label(ctx, String(i + 1), x, y, r * 1.7, Math.max(11, r * 1.3), next ? theme.ink : theme.inkSoft)
      if (i === trail.index - 1 && age < 0.42) {
        ctx.beginPath()
        ctx.arc(x, y, r + age * 36, 0, Math.PI * 2)
        ctx.lineWidth = (0.42 - age) * 8
        ctx.strokeStyle = '#EB9F25'
        ctx.stroke()
      }
    }
  }

  function drawClue(ctx, L, mapVisible) {
    const N = L.note
    const chosen = clues.current()
    const current = trail && !trail.done && !trail.missed && boxById[trail.ids[trail.index]]
    let text = mapVisible && !chosen ? '点房间名，进屋找找' : clues.message(round.clock)
    if (!chosen && !mapVisible && trail && !clues.announcing(round.clock)) {
      if (current) text = (trail.index ? '接着找' : '集章先找') + current.name + '，点盒看线索'
      else if (round.clock - trailAt < 4) text = trail.done ? '顺序集齐！通关就能盖章' : '错过了顺序，仍可正常通关'
    }
    const mid = N.y + N.h / 2
    const done = !mapVisible && clues.announcing(round.clock) && round.clock - clearedAt < 1.5
    ctx.save()
    draw.roundRect(ctx, N.x, N.y, N.w, N.h, N.compact ? 15 : 13)
    ctx.fillStyle = done ? '#D6F7DB' : '#FFFBF1'
    ctx.fill()
    ctx.strokeStyle = N.compact ? '#926848' : '#C29A73'
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    if (N.compact) {
      ctx.fillStyle = theme.ink
      ctx.font = theme.sans(13, 700)
      const lines = draw.wrapText(ctx, text, N.w - 16)
      lines.forEach(function (s, i) {
        ctx.fillText(s, N.x + N.w / 2, mid + 1 + (i - (lines.length - 1) / 2) * 17, N.w - 16)
      })
    } else {
      const combo = !mystery && !done && round.comboLeft() > 0
      const tag = mystery ? (clues.announcing(round.clock) || !chosen ? '答案' : '谜 ' + (boxById[chosen.id].index + 1))
        : combo ? '连找 ×' + round.combo : clues.progress()
      const tagW = mystery ? 48 : done ? 80 : 64
      draw.roundRect(ctx, N.x + 4, N.y + 4, tagW, N.h - 8, 10)
      ctx.fillStyle = mystery || combo ? theme.butter : theme.teal
      ctx.fill()
      if (done) icon(ctx, 'check', N.x + 18, mid, 15, theme.white, 3)
      label(ctx, tag, N.x + 4 + tagW / 2 + (done ? 8 : 0), mid, tagW - (done ? 22 : 3), 13, mystery || combo ? theme.ink : theme.white)
      const width = N.w - tagW - 26
      label(ctx, text, N.x + (N.w + tagW) / 2, mid, width, 15, theme.ink)
    }
    ctx.restore()
  }

  function drawCornerButtons(ctx, L, press, backMode) {
    // 全屋：点一下拉到全屋，再点回到刚才的位置
    const A = L.all
    draw.pressable(ctx, A, press === 'all', function () {
      const cx = A.x + A.w / 2
      const cy = A.y + A.h / 2
      draw.card(ctx, A.x, A.y, A.w, A.h, A.w / 2, theme.paper)
      if (backMode) icon(ctx, 'arrow-left', cx, cy - 7, 22, theme.teal)
      else if (!menuArt(ctx, images, 'compass', cx, cy - 7, 25)) icon(ctx, 'map', cx, cy - 7, 22, theme.teal)
      label(ctx, backMode ? '回去' : '全屋', cx, cy + 12, 40, 12, theme.ink)
    })
    if (hintTotal <= 0) return
    // 看一眼：圆形放大镜，右上角红点写剩几次，用完变灰；最后 1–2 件卡住时闪
    const H = L.hint
    const spent = round.hints <= 0
    const leftN = mine.length - round.found
    const nag = !spent && round.status === 'play' && leftN >= 1 && leftN <= 2 && round.sinceFind > NAG_AFTER
    const cx = H.x + H.w / 2
    const cy = H.y + H.h / 2
    const r = H.w / 2
    if (nag) {
      const k = 0.5 + 0.5 * Math.sin(round.clock * 8)
      ctx.beginPath()
      ctx.arc(cx, cy, r + 5 + k * 6, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 229, 106, ' + (0.35 + 0.35 * k) + ')'
      ctx.fill()
    }
    const pulse = nag ? 1 + 0.08 * Math.sin(round.clock * 8) : 1
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(pulse, pulse)
    ctx.translate(-cx, -cy)
    draw.pressable(ctx, H, press === 'hint', function () {
      draw.card(ctx, H.x, H.y, H.w, H.h, r, spent ? '#E3D8C8' : '#FFBF6C')
      ctx.globalAlpha = spent ? 0.55 : 1
      icon(ctx, 'search', cx, cy - 7, 22, theme.ink, 2.7)
      label(ctx, '看一眼', cx, cy + 12, 41, 12, theme.ink)
      ctx.globalAlpha = 1
      if (!spent) {
        const dx = cx + r * 0.74
        const dy = cy - r * 0.74
        ctx.beginPath()
        ctx.arc(dx, dy, 10, 0, Math.PI * 2)
        ctx.fillStyle = '#FF4060'
        ctx.fill()
        draw.strokeInk(ctx, 2)
        ctx.fillStyle = theme.white
        ctx.font = theme.sans(12, 700)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(round.hints), dx, dy + 1)
      }
    })
    ctx.restore()
  }

  return { drawTopBar, drawClue, drawCornerButtons, breakHeart, picked, drawTrail }
}

module.exports = { createHud }
