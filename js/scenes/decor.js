// 我的小屋（装修）：上面是自己那间客厅的 3D，下面挑位置（墙纸、沙发…）和风格。
// 点没买过的风格先试摆（3D 里马上换上），再点买下；买过的点一下就换上，不花星星。
// 买卖规则、价钱在 js/game/decor.js，3D 怎么摆在 js/world/decor-room.js。
const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const room3d = require('../room3d')
const { sfx } = require('../content')
const D = require('../game/decor')
const { buildDecorRoom, decorKey } = require('../world/decor-room')
const { YAW, PITCH } = require('../world/house')

const NO_ITEMS = []
const clamp = ui.clamp

function layoutDecor(w, h, safe) {
  const pad = Math.max(16, Math.floor((w - 584) / 2))
  const width = w - pad * 2
  const top = (safe.top || 0) + 4
  const bottom = h - Math.max(safe.bottom || 0, 10) - 10
  const back = { x: 16, y: top, w: 48, h: 48 }
  const compact = bottom - top < 510
  const gap = compact ? 8 : 14
  const chipH = 44
  const chipGap = compact ? 5 : 8
  const cardH = compact ? 70 : 88
  const actH = compact ? 48 : 54
  const panelH = gap * 3 + chipH * 2 + chipGap + cardH + actH
  const panel = { x: pad - 12, y: bottom - panelH, w: width + 24, h: panelH }
  const boardY = top + 58
  const board = { x: pad - 6, y: boardY, w: width + 12, h: panel.y - boardY }
  const chipW = (width - chipGap * 3) / 4
  const chips = D.SLOTS.map(function (slot, i) {
    return { id: slot.id, x: pad + (i % 4) * (chipW + chipGap), y: panel.y + gap + Math.floor(i / 4) * (chipH + chipGap), w: chipW, h: chipH }
  })
  const cardsY = panel.y + gap * 2 + chipH * 2 + chipGap
  const cardW = (width - 16) / 3
  const cards = D.STYLES.map(function (st, i) {
    return { id: st.id, x: pad + i * (cardW + 8), y: cardsY, w: cardW, h: cardH }
  })
  const act = { x: pad, y: bottom - actH, w: width, h: actH }
  // 和左上角的试摆标记同排，避免挡住地毯、茶几等地面家具。
  const share = { x: board.x + board.w - 104, y: board.y + 8, w: 96, h: 44 }
  // 窄屏上给镜头平移时的挂画让位，只收窄按钮外观，保留原来的点击区。
  const inset = clamp((390 - w) / 2, 0, 20)
  const shareFace = { x: share.x + inset, y: share.y, w: share.w - inset, h: share.h }
  const gift = { x: board.x + 7, y: share.y, w: 98, h: 44 }
  return { pad: pad, back: back, titleY: top + 24, board: board, panel: panel, chips: chips, cards: cards, act: act, share, shareFace, gift }
}

// 转发 / 晒小屋的标题：看现在布置到哪一步
function shareTitle(decor, preview) {
  if (preview) return '我在挑小屋装修风格，帮我看看这套好不好看？'
  const n = D.placedCount(decor)
  if (n >= D.SLOTS.length) return '我的 3D 小屋装修完工啦，快来看看！'
  if (n > 0) return '我的 3D 小屋已经布置了 ' + n + '/' + D.SLOTS.length + '，来参观一下！'
  return '领了一间 3D 毛坯小屋，一起来找东西攒星星装修！'
}

// 用刚画好的 3D 客厅现拍一张 5:4 的分享封面（微信里存成临时 jpg）。
// 3D 还没画出来、网页预览没有 toTempFilePathSync、或任何一步出错都返回 ''，调用方回退默认分享图
const SHARE_W = 750
const SHARE_H = 600
let shareCache = { platform: null, canvas: null }
function captureShareImage(platform, snapOverride) {
  try {
    if (!platform || typeof platform.createCanvas !== 'function') return ''
    const snap = snapOverride !== undefined ? snapOverride : room3d.snapshot()
    if (!snap || !(snap.width > 0 && snap.height > 0)) return ''
    if (shareCache.platform !== platform) shareCache = { platform: platform, canvas: platform.createCanvas(SHARE_W, SHARE_H) }
    const off = shareCache.canvas
    if (platform.kind !== 'ios' && typeof off.toTempFilePathSync !== 'function') return ''
    const g = off.getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    const sky = g.createLinearGradient(0, 0, 0, SHARE_H)
    sky.addColorStop(0, '#BDE9FF')
    sky.addColorStop(1, '#FFF1DA')
    g.fillStyle = sky
    g.fillRect(0, 0, SHARE_W, SHARE_H)
    // 3D 画布背景是透明的：按整间屋装进卡片（留一点呼吸边距），上下墙角不会被切掉
    const k = Math.min(SHARE_W / snap.width, SHARE_H / snap.height) * 0.96
    const dw = snap.width * k
    const dh = snap.height * k
    g.drawImage(snap, (SHARE_W - dw) / 2, (SHARE_H - dh) / 2 + 8, dw, dh)
    // 左上角带墨边的小标签（和全游戏手绘风格一致）
    const label = '我的小屋 · 小屋寻物记'
    g.font = theme.sans(20, 700)
    const tw = g.measureText(label).width + 36
    draw.roundRect(g, 19, 21, tw, 42, 21)
    g.fillStyle = 'rgba(40, 26, 18, 0.2)'
    g.fill()
    draw.roundRect(g, 18, 18, tw, 42, 21)
    g.fillStyle = theme.paper
    g.fill()
    g.lineWidth = 3
    g.strokeStyle = theme.ink
    g.stroke()
    g.fillStyle = theme.ink
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillText(label, 36, 40)
    if (platform.kind === 'ios') return off.toDataURL('image/jpeg', 0.88)
    return off.toTempFilePathSync({ x: 0, y: 0, width: SHARE_W, height: SHARE_H, destWidth: SHARE_W, destHeight: SHARE_H, fileType: 'jpg', quality: 0.85 }) || ''
  } catch (err) {
    return ''
  }
}

function createDecorScene(app, keepsake) {
  const state = {
    data: app.save.load(),
    slot: 'wall',
    preview: null, // { slot, style }：试摆（没买）
    style: '', // 最近点的风格（“整套换上”按钮说的是它）
    press: '',
    clock: 0,
    enter: 0,
    flash: 0, // 刚买下：整间屋闪一下
    note: '', // 刚买下：按钮那一行写一句“买下了！…”，过两秒换回提示
    noteT: 0,
    box: null,
  }
  // 先停在第一个还没摆的位置上
  for (let i = 0; i < D.SLOTS.length; i++) {
    if (!state.data.decor.on[D.SLOTS[i].id]) {
      state.slot = D.SLOTS[i].id
      break
    }
  }
  // “整套换上”先指着屋里用得最多的风格（一样都没摆就是第一个）
  state.style = D.STYLES.map(function (st) {
    return { id: st.id, n: D.SLOTS.filter(function (sl) { return state.data.decor.on[sl.id] === st.id }).length }
  }).sort(function (a, b) { return b.n - a.n })[0].id
  const cam = room3d.makeCamera()

  function shareSpec() {
    return {
      title: shareTitle(state.data.decor, state.preview),
      query: '',
      getImage: function () { return captureShareImage(app.platform) },
    }
  }

  // 右上角转发的默认文案和惰性截图跟着布置进度、试摆状态走（真正点转发时才拍 3D 封面）
  function syncShare() {
    app.platform.setShare(shareSpec())
  }
  syncShare()

  // 晒小屋：封面是现拍的 3D 客厅，拍不到就用默认分享图
  function shareRoom() {
    sfx(app.platform, 'tap')
    app.platform.share(shareSpec(), app.toastMessage)
  }

  function back() {
    sfx(app.platform, 'tap')
    app.openHome()
  }

  function onStyle(id) {
    return state.data.decor.on[state.slot] === id
  }

  function tapStyle(id) {
    state.style = id
    const decor = state.data.decor
    if (D.owns(decor, state.slot, id)) {
      // 买过的：直接换上（已经在用就不动）
      state.preview = null
      if (!onStyle(id)) {
        const r = app.save.buyDecor(state.slot, id)
        state.data = r.data
        sfx(app.platform, 'tap')
      }
      syncShare()
      return
    }
    state.preview = { slot: state.slot, style: id }
    sfx(app.platform, 'tap')
    syncShare()
  }

  function buyPreview() {
    const p = state.preview
    if (!p) return
    const r = app.save.buyDecor(p.slot, p.style)
    if (!r.result.ok) {
      // 星星不够：按钮上已经写着“还差 N 颗星”
      sfx(app.platform, 'tap')
      return
    }
    state.data = r.data
    state.preview = null
    state.flash = 1
    sfx(app.platform, 'star')
    if (app.platform.vibrate) app.platform.vibrate('success')
    state.note = '买下了！' + D.slotById(p.slot).name + '换成「' + D.styleById(p.style).name + '」'
    state.noteT = 2.4
    syncShare()
  }

  function buySet() {
    const id = state.style
    const r = app.save.buyDecorSet(id)
    if (!r.result.ok) {
      sfx(app.platform, 'tap')
      return
    }
    state.data = r.data
    state.preview = null
    state.flash = 1
    sfx(app.platform, 'star')
    if (app.platform.vibrate) app.platform.vibrate('success')
    state.note = '整套换成「' + D.styleById(id).name + '」啦！'
    state.noteT = 2.4
    syncShare()
  }

  // 试摆时保留单件买下和整套换上的价格及可用状态。
  function actions(act) {
    const have = D.wallet(state.data)
    const list = []
    const p = state.preview
    if (p) {
      const price = D.priceOf(p.slot, p.style)
      const ok = have >= price
      list.push({ id: 'act', ok: ok, label: ok ? '花 ' + price + ' 颗星买下' : '还差 ' + (price - have) + ' 颗星' })
    }
    if (state.style && !D.wearsSet(state.data.decor, state.style)) {
      const cost = D.setCost(state.data.decor, state.style)
      const ok = have >= cost
      const name = D.styleById(state.style).name
      list.push({ id: 'set', ok: ok, label: !ok ? '整套还差 ' + (cost - have) + ' 颗星' : cost > 0 ? '整套' + name + ' ' + cost + ' 星' : '整套换成' + name })
    }
    const gap = 8
    const w = list.length > 1 ? (act.w - gap) / 2 : act.w
    list.forEach(function (b, i) { b.box = { x: act.x + i * (w + gap), y: act.y, w: w, h: act.h } })
    return list
  }

  function aim(board) {
    cam.aspect = board.w / Math.max(1, board.h)
    const lim = room3d.limits(cam.aspect)
    cam.yaw = YAW
    cam.pitch = PITCH
    cam.tx = Math.sin(state.clock * 0.4) * 0.1
    cam.ty = 1.05
    cam.tz = 0.05
    // 矮屏上窗口是扁的：镜头凑近一点，房间别显得太小
    cam.dist = lim.one * clamp(1.32 - (cam.aspect - 0.9) * 0.45, 0.92, 1.32)
    return cam
  }

  function drawRoom(ctx, B) {
    ctx.save()
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 24)
    ctx.clip()
    const g = ctx.createLinearGradient(0, B.y, 0, B.y + B.h)
    g.addColorStop(0, '#D4EBE2')
    g.addColorStop(1, '#FFF2DA')
    ctx.fillStyle = g
    ctx.fillRect(B.x, B.y, B.w, B.h)
    const on = state.data.decor.on
    const preview = state.preview
    room3d.paint(ctx, {
      platform: app.platform,
      board: B,
      cam: aim(B),
      views: NO_ITEMS,
      images: app.images,
      clock: state.clock,
      hintUid: null,
      custom: {
        key: decorKey(on, preview) + (keepsake ? '|gift=' + keepsake.index : ''),
        build(root, kit) {
          buildDecorRoom(root, kit, on, preview)
          if (keepsake) keepsake.build(root, kit)
        },
      },
    })
    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.6 * state.flash).toFixed(3) + ')'
      ctx.fillRect(B.x, B.y, B.w, B.h)
    }
    ctx.restore()
    draw.roundRect(ctx, B.x, B.y, B.w, B.h, 24)
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(73, 55, 47, 0.13)'
    ctx.stroke()
    // 试摆中：左上角一个小牌子
    if (preview) {
      draw.capsule(ctx, { x: B.x + 12, y: B.y + 12, w: 92, h: 30 }, theme.butter, '试摆中', 14)
    }
  }

  function drawChip(ctx, chip) {
    const slot = D.slotById(chip.id)
    const sel = chip.id === state.slot
    const placed = !!state.data.decor.on[chip.id]
    draw.pressable(ctx, chip, state.press === 'chip-' + chip.id, function () {
      draw.roundRect(ctx, chip.x, chip.y, chip.w, chip.h, 13)
      ctx.fillStyle = sel ? theme.teal : '#ECE2D2'
      ctx.fill()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = sel ? theme.white : theme.ink
      ui.fitFont(ctx, slot.name, chip.w - (placed ? 24 : 14), 15, 13, 700)
      ctx.fillText(slot.name, chip.x + chip.w / 2 - (placed ? 4 : 0), chip.y + chip.h / 2)
      if (placed) icon(ctx, 'check', chip.x + chip.w - 10, chip.y + 11, 13, sel ? theme.white : theme.teal)
    })
  }

  function drawStyleCard(ctx, card) {
    const st = D.styleById(card.id)
    const owned = D.owns(state.data.decor, state.slot, card.id)
    const using = onStyle(card.id)
    const trying = state.preview && state.preview.slot === state.slot && state.preview.style === card.id
    const sel = trying || (using && !state.preview)
    draw.pressable(ctx, card, state.press === 'card-' + card.id, function () {
      draw.roundRect(ctx, card.x, card.y, card.w, card.h, 15)
      ctx.fillStyle = sel ? '#DDEFE4' : theme.paper
      ctx.fill()
      ctx.strokeStyle = sel ? theme.teal : '#DDCDB6'
      ctx.lineWidth = sel ? 2 : 1
      ctx.stroke()
      // 三块相邻的小色样，预览家具的实际配色。
      const cx = card.x + card.w / 2
      const strip = Math.min(72, card.w - 28)
      const sy = card.y + (card.h < 80 ? 9 : 13)
      ctx.save()
      draw.roundRect(ctx, cx - strip / 2, sy, strip, 12, 6)
      ctx.clip()
      st.dots.forEach(function (color, i) {
        ctx.fillStyle = color
        ctx.fillRect(cx - strip / 2 + i * strip / 3, sy, strip / 3 + 1, 12)
      })
      ctx.restore()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = theme.ink
      ui.fitFont(ctx, st.name, card.w - 12, 15, 13, 700)
      ctx.fillText(st.name, cx, card.y + card.h * 0.51)
      const tag = using ? '使用中' : owned ? '已拥有' : D.priceOf(state.slot, card.id) + ' 颗星'
      ctx.fillStyle = using || trying ? theme.teal : theme.inkSoft
      ui.fitFont(ctx, tag, card.w - 12, 14, 12, 600)
      ctx.fillText(tag, cx, card.y + card.h * 0.79)
    })
  }

  function drawAction(ctx, act) {
    const list = actions(act)
    if (list.length && state.noteT <= 0) {
      list.forEach(function (b) {
        draw.button(ctx, b.box, b.label, { fill: b.id === 'act' ? 'pop' : 'paper', disabled: !b.ok, pressed: state.press === b.id, radius: 16 })
      })
      return
    }
    // 一行提示（刚买下的两秒里写“买下了！…”）
    const have = D.wallet(state.data)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = state.noteT > 0 ? theme.teal : theme.inkSoft
    const n = D.placedCount(state.data.decor)
    const line = state.noteT > 0 ? state.note : n >= D.SLOTS.length ? '客厅布置好啦！点风格可以随时换着玩' : have > 0 ? '点上面的风格先试摆，满意了再买' : '过关拿星星，回来装修小屋'
    ui.fitFont(ctx, line, act.w, 14, 11, 700)
    ctx.fillText(line, act.x + act.w / 2, act.y + act.h / 2)
  }

  return {
    update: function (dt) {
      const step = dt || 0
      state.clock += step
      if (state.enter < 1) state.enter = Math.min(1, state.enter + step / 0.35)
      if (state.flash > 0) state.flash = Math.max(0, state.flash - step / 0.5)
      if (state.noteT > 0) state.noteT = Math.max(0, state.noteT - step)
    },
    draw: function (ctx) {
      const w = app.platform.width
      const h = app.platform.height
      const box = layoutDecor(w, h, app.platform.safe)
      state.box = box
      ui.backdrop(app.platform, ctx, w, h)
      drawRoom(ctx, box.board)
      if (keepsake && !state.preview) {
        draw.pressable(ctx, box.gift, state.press === 'gift', () => {
          const b = box.gift
          draw.capsule(ctx, { x: b.x, y: b.y + 5, w: b.w, h: 34 }, '#FFF1AF')
          icon(ctx, 'gift', b.x + 16, b.y + 22, 17, theme.teal)
          ui.label(ctx, '奇遇摆件', b.x + 59, b.y + 22, 62, 14, theme.teal)
        })
      }
      draw.pressable(ctx, box.shareFace, state.press === 'share', function () {
        const s = box.shareFace
        const withIcon = s.w >= 88
        draw.card(ctx, s.x, s.y, s.w, s.h, 16, theme.paper)
        const my = s.y + s.h / 2
        if (withIcon) icon(ctx, 'share-2', s.x + 20, my, 18, theme.teal)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = theme.teal
        ctx.font = theme.sans(15, 700)
        ctx.fillText('晒小屋', s.x + s.w / 2 + (withIcon ? 12 : 0), my)
      })
      const e = 1 - Math.pow(1 - state.enter, 3)
      ctx.save()
      ctx.globalAlpha *= e
      ctx.translate(0, (1 - e) * 20)
      box.chips.forEach(function (chip) { drawChip(ctx, chip) })
      box.cards.forEach(function (card) { drawStyleCard(ctx, card) })
      drawAction(ctx, box.act)
      ctx.restore()
      ui.pageHeader(ctx, box.back, w, '我的小屋', state.press === 'back')
      const balance = String(D.wallet(state.data))
      const limit = Math.min(94, w / 2 - 84)
      ui.fitFont(ctx, balance, limit - 34, 17, 12, 700)
      const pw = Math.min(limit, ctx.measureText(balance).width + 34)
      const px = w - 16 - pw
      const py = box.back.y + 24
      draw.roundRect(ctx, px, py - 16, pw, 32, 14)
      ctx.fillStyle = '#FFE7A4'
      ctx.fill()
      ui.star5(ctx, px + 14, py, 8, theme.butter)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = theme.ink
      ctx.fillText(balance, px + (pw + 16) / 2, py, pw - 30)
    },
    pointer: function (e) {
      const box = state.box
      if (!box) return
      const zones = [{ id: 'back', r: box.back }, { id: 'share', r: box.share }]
      if (keepsake && !state.preview) zones.push({ id: 'gift', r: box.gift })
      box.chips.forEach(function (c) { zones.push({ id: 'chip-' + c.id, r: c }) })
      box.cards.forEach(function (c) { zones.push({ id: 'card-' + c.id, r: c }) })
      if (state.noteT <= 0) actions(box.act).forEach(function (b) { if (b.ok) zones.push({ id: b.id, r: b.box }) })
      if (e.type === 'down') {
        state.press = ''
        zones.forEach(function (z) { if (draw.hit(e.x, e.y, z.r)) state.press = z.id })
        return
      }
      if (e.type !== 'up') return
      const was = state.press
      state.press = ''
      const z = zones.filter(function (it) { return it.id === was })[0]
      if (!z || !draw.hit(e.x, e.y, z.r)) return
      if (was === 'back') back()
      else if (was === 'share') shareRoom()
      else if (was === 'gift') app.openAdventure('book', keepsake.index)
      else if (was === 'act') buyPreview()
      else if (was === 'set') buySet()
      else if (was.indexOf('chip-') === 0) {
        state.slot = was.slice(5)
        state.preview = null
        sfx(app.platform, 'tap')
        syncShare()
      } else if (was.indexOf('card-') === 0) tapStyle(was.slice(5))
    },
    key: function (key) {
      if (key === 'Escape') back()
    },
    destroy: function () {},
  }
}

module.exports = { createDecorScene, layoutDecor, shareTitle, captureShareImage }
