// 主线地图固定 200 关，每 10 关一段；通关后从独立入口去自由寻物。
// 称号和收纳盒皮肤按全部星数解锁，地图只统计主线格子。
const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')
const { unlocked } = require('../game/free')
const { titleFor } = require('../game/progress')
const { SKINS, skinById, activeSkin } = require('../skins')
const { LEVEL_COUNT, levelKind } = require('../game/plan')
const { houseIndex } = require('../world/houses/index')

// 皮肤预览盒子正面贴的小贴纸（每个皮肤配一个应景的）
const SKIN_ICON = { candy: 'duck', wood: 'bear', mint: 'cactus', night: 'rocket', gold: 'crown' }

// 200 关全排出来
function cellCount() {
  return LEVEL_COUNT
}
// 每 10 关一段，每段 2 排 × 5 个
const SECTION = 10
const COLS = 5
const HEAD_H = 34
const SECTION_GAP = 16
// 每栋房子的代表色（关卡按这个顺序轮流用房子，见 world/houses/index.js 的 ORDER）：格子底色、上锁时的淡色
const HOUSE_TINTS = [
  { name: '温馨小屋', on: '#FFD9DE', off: '#F6E3E0' },
  { name: '海边小屋', on: '#CFEFFC', off: '#E3EEF2' },
  { name: '森林木屋', on: '#CFF0D6', off: '#E3EEDF' },
  { name: '城市公寓', on: '#DDE2FA', off: '#E7E7F0' },
  { name: '雪山小屋', on: '#E6F1FB', off: '#ECEEF0' },
  { name: '甜品童话屋', on: '#FFE0EF', off: '#F5E6EC' },
]

// 大关角上的小皇冠
function crownIcon(ctx, x, y, s, lit) {
  ctx.beginPath()
  ctx.moveTo(x - s, y + s * 0.6)
  ctx.lineTo(x - s, y - s * 0.3)
  ctx.lineTo(x - s * 0.45, y + s * 0.1)
  ctx.lineTo(x, y - s * 0.7)
  ctx.lineTo(x + s * 0.45, y + s * 0.1)
  ctx.lineTo(x + s, y - s * 0.3)
  ctx.lineTo(x + s, y + s * 0.6)
  ctx.closePath()
  ctx.fillStyle = lit ? theme.butter : '#E6D5BE'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.strokeStyle = lit ? theme.ink : '#C9B596'
  ctx.stroke()
}

function layoutLevels(w, h, safe, count) {
  const width = Math.min(528, w - 32)
  const pad = (w - width) / 2
  const top = (safe.top || 0) + 4
  const floor = h - Math.max(safe.bottom || 0, 8) - 8
  const compact = floor - top < 570
  const back = { x: 16, y: top, w: 48, h: 48 }
  const titleCard = { x: pad, y: top + (compact ? 52 : 58), w: width, h: compact ? 66 : 78 }
  const below = titleCard.y + titleCard.h + (compact ? 7 : 12)
  const free = count >= LEVEL_COUNT ? { x: pad, y: below, w: width, h: compact ? 48 : 56 } : null
  const gridTop = free ? free.y + free.h + 5 : below
  const shelfH = compact ? 106 : Math.min(154, Math.round((floor - top) * 0.21))
  const shelf = { x: pad, y: floor - shelfH, w: width, h: shelfH }
  const grid = { x: pad, y: gridTop, w: width, h: Math.max(44, shelf.y - 10 - gridTop) }
  const gap = width < 320 ? 6 : 9
  const cellW = (width - gap * (COLS - 1)) / COLS
  const cellH = ui.clamp(Math.round(cellW * 1.08), 60, 86)
  const secH = HEAD_H + 2 * cellH + gap + SECTION_GAP
  const tileGap = 5
  const tileW = (width - 18 - tileGap * (SKINS.length - 1)) / SKINS.length
  const tiles = SKINS.map(function (skin, i) {
    return { id: skin.id, x: pad + 9 + i * (tileW + tileGap), y: shelf.y + 34, w: tileW, h: shelfH - 42 }
  })
  return {
    pad, back, titleY: top + 24, titleCard, free, tabs: [], grid, shelf, tiles,
    cols: COLS, gap, cellW, cellH, secH, count: cellCount(),
    contentH: Math.ceil(LEVEL_COUNT / SECTION) * secH + 28,
  }
}

function createLevelsScene(app, startMode) {
  let data, rows, sectionStars, mainStars
  // 换皮肤也会读回最新存档。每次替换时一起更新关卡和星数，避免显示两份进度。
  function refreshProgress(next) {
    data = next
    rows = (data.levels && data.levels.checklist) || {}
    sectionStars = []
    mainStars = 0
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const s = Math.floor(i / SECTION)
      const stars = ui.clamp((rows[i] && rows[i].stars) || 0, 0, 3)
      sectionStars[s] = (sectionStars[s] || 0) + stars
      mainStars += stars
    }
  }
  refreshProgress(app.save.load())
  const state = {
    mode: 'checklist',
    press: '',
    enter: 0,
    box: null,
    sc: ui.makeScroll(),
    skin: activeSkin(data.skin, data.stars).id,
    hop: null, // 刚换上的皮肤：盒子跳一下、盖子掀一下 { id, t }
    shake: null, // 点了还锁着的：左右晃一下 { id, t }
    note: null, // 皮肤卡右上角临时换成的一句话（换上了 / 还差几颗星）{ text, hot, t }：写在卡片里，不用会盖住盒子的 toast
  }

  function frontier() {
    return (data.clearsBy && data.clearsBy[state.mode]) || 0
  }

  function layout() {
    return layoutLevels(app.platform.width, app.platform.height, app.platform.safe, frontier())
  }

  function maxScroll() {
    const box = state.box || layout()
    return Math.max(0, box.contentH - box.grid.h)
  }

  // 优先露出完整一段；矮屏先省去段头，再退到当前关所在的一排。
  function focusCurrent(box) {
    const index = Math.min(frontier(), LEVEL_COUNT - 1)
    const start = 6 + Math.floor(index / SECTION) * box.secH
    const row = Math.floor((index % SECTION) / COLS)
    const pairH = box.cellH * 2 + box.gap
    let center = start + (HEAD_H + pairH) / 2
    if (box.grid.h < box.secH) center = start + HEAD_H + pairH / 2
    if (box.grid.h < pairH + 8) center = start + HEAD_H + row * (box.cellH + box.gap) + box.cellH / 2
    state.sc.pos = ui.clamp(center - box.grid.h / 2, 0, maxScroll())
    state.sc.vel = 0
  }
  state.box = layout()
  focusCurrent(state.box)

  // 第 s 段的段头在哪
  function sectionY(box, s) {
    return box.grid.y + 6 - state.sc.pos + s * box.secH
  }
  function cellBox(box, i) {
    const k = i % SECTION
    const col = k % box.cols
    const row = Math.floor(k / box.cols)
    return {
      x: box.grid.x + col * (box.cellW + box.gap),
      y: sectionY(box, Math.floor(i / SECTION)) + HEAD_H + row * (box.cellH + box.gap),
      w: box.cellW,
      h: box.cellH,
    }
  }
  // 段头：“第 1–10 关”，右边这一段拿了几颗星（还没打到的段是灰的）
  function drawSection(ctx, box, s) {
    const y = sectionY(box, s)
    const first = s * SECTION
    const last = Math.min(LEVEL_COUNT, first + SECTION)
    const open = first <= frontier()
    const done = last <= frontier()
    const mid = y + HEAD_H / 2 - 1
    const x = box.grid.x
    const right = x + box.grid.w
    const ink = open ? theme.teal : theme.inkSoft
    icon(ctx, done ? 'badge-check' : open ? 'map' : 'lock', x + 10, mid, 17, ink)
    const label = '第 ' + (first + 1) + '–' + last + ' 关'
    ui.label(ctx, label, x + 25, mid, box.grid.w - 120, 15, ink, 'left')
    const lineX = x + 36 + ctx.measureText(label).width
    const mark = open ? sectionStars[s] + '/' + (last - first) * 3 : '未解锁'
    ui.label(ctx, mark, right - 2, mid, 66, 14, ink, 'right')
    const markX = right - ctx.measureText(mark).width - 14
    if (open) ui.star5(ctx, markX, mid, 7, theme.butter)
    ctx.fillStyle = '#D8C8AF'
    ctx.fillRect(lineX, mid, Math.max(0, markX - 16 - lineX), 1)
  }

  function back() {
    sfx(app.platform, 'tap')
    app.openHome()
  }

  function playLevel(n) {
    sfx(app.platform, 'tap')
    const top = frontier()
    if (n > top) {
      app.toastMessage('先过第 ' + (top + 1) + ' 关才能解锁')
      return
    }
    // 当前关走首页“开始”那条路（新玩家先进教程）；已经过了的关直接重玩
    if (n === top) {
      app.begin(state.mode)
      return
    }
    app.openPlay({ phase: 'formal', selectedMode: state.mode, seat: 'a', clears: n, variant: 0 })
  }

  // 点皮肤：解锁了就换上（盒子跳一下、掀盖），锁着的晃一晃并说还差几颗星
  function pickSkin(id) {
    const skin = skinById(id)
    const total = data.stars || 0
    if (total < skin.stars) {
      sfx(app.platform, 'tap')
      state.shake = { id: id, t: 0 }
      state.note = { text: '差 ' + (skin.stars - total) + ' 星解锁「' + skin.name + '」', hot: false, t: 0 }
      return
    }
    sfx(app.platform, 'open')
    state.hop = { id: id, t: 0 }
    if (state.skin === id) return
    refreshProgress(app.save.setSkin(id))
    state.skin = activeSkin(data.skin, data.stars).id
    if (app.platform.vibrate) app.platform.vibrate('light')
    state.note = { text: '换上了「' + skin.name + '」！', hot: true, t: 0 }
  }

  function drawShelf(ctx, box) {
    const shelf = box.shelf
    const total = data.stars || 0
    draw.card(ctx, shelf.x, shelf.y, shelf.w, shelf.h, 22, theme.paper)
    ui.label(ctx, '收纳盒皮肤', shelf.x + 14, shelf.y + 17, 90, 16, theme.ink, 'left')
    const locked = SKINS.some(function (s) { return total < s.stars })
    const live = state.note && state.note.t < 2.2 ? state.note : null
    const note = live ? live.text : (locked ? '攒星星解锁新盒子' : '全部解锁啦！')
    const k = live ? ui.outBack(Math.min(1, live.t / 0.25)) : 1
    ctx.save()
    ctx.translate(shelf.x + shelf.w - 14, shelf.y + 17)
    ctx.scale(k, k)
    const color = live ? (live.hot ? theme.teal : '#AF412F') : theme.inkSoft
    ui.label(ctx, note, 0, 0, (shelf.w - 116) / 1.1, 13, color, 'right', 600)
    ctx.restore()
    const dots = box.tiles[0].h >= 80
    box.tiles.forEach(function (tile, i) {
      const skin = SKINS[i]
      const open = total >= skin.stars
      const on = skin.id === state.skin
      let dx = 0
      if (state.shake && state.shake.id === skin.id && state.shake.t < 0.4) dx = Math.sin(state.shake.t * 40) * 4 * (1 - state.shake.t / 0.4)
      draw.pressable(ctx, { x: tile.x + dx, y: tile.y, w: tile.w, h: tile.h }, state.press === 'skin-' + skin.id, function () {
        const x = tile.x + dx
        if (on) {
          draw.roundRect(ctx, x, tile.y, tile.w, tile.h, 12)
          ctx.fillStyle = '#DCEEE3'
          ctx.fill()
          ctx.lineWidth = 1.5
          ctx.strokeStyle = theme.teal
          ctx.stroke()
        }
        const cs = Math.min(tile.w - 14, tile.h * 0.46)
        let dy = 0
        let lid = 0
        if (state.hop && state.hop.id === skin.id && state.hop.t < 0.7) {
          const u = state.hop.t
          dy = -Math.abs(Math.sin((u / 0.35) * Math.PI)) * 9 * (1 - u / 0.7)
          lid = 0.3 * Math.max(0, Math.sin(Math.min(1, u / 0.5) * Math.PI))
        }
        const cx = x + tile.w / 2
        const bottom = tile.y + 8 + Math.round(cs * 1.06) + 4
        ui.skinCrate(ctx, skin, cx, bottom, cs, { locked: !open, image: app.images && app.images[SKIN_ICON[skin.id]], open: lid, dy: dy })
        const ly = tile.y + tile.h - 11
        if (dots) ui.skinDots(ctx, skin, cx, (bottom + ly) / 2 - 2, 2.4, !open)
        ui.label(ctx, open ? skin.name : skin.stars + ' 星', cx, ly - 1, tile.w - 4, 13, on ? theme.teal : open ? theme.ink : theme.inkSoft)
        if (on || !open) {
          const bx = x + tile.w - 7
          const by = tile.y + 8
          ctx.beginPath()
          ctx.arc(bx, by, 8, 0, Math.PI * 2)
          ctx.fillStyle = on ? theme.teal : theme.paper
          ctx.fill()
          icon(ctx, on ? 'check' : 'lock', bx, by, 12, on ? theme.white : theme.inkSoft, 2.6)
        }
      })
    })
  }

  function drawCell(ctx, i, c) {
    const top = frontier()
    const row = rows[i]
    const locked = i > top
    const current = i === top
    const pressed = state.press === 'cell-' + i
    draw.pressable(ctx, c, pressed, function () {
      const tint = HOUSE_TINTS[houseIndex(i, state.mode)]
      const cx = c.x + c.w / 2
      draw.roundRect(ctx, c.x, c.y, c.w, c.h, 13)
      ctx.fillStyle = current ? theme.teal : locked ? tint.off : tint.on
      ctx.fill()
      ctx.lineWidth = current ? 2 : 1
      ctx.strokeStyle = current ? '#154841' : locked ? '#D9CCBA' : '#C6B79E'
      ctx.stroke()
      if (levelKind(i) === 'boss') crownIcon(ctx, c.x + c.w - 8, c.y + 1, 6.5, !locked)
      const timed = !locked && !current && row && row.stars && row.best > 0
      const y = c.y + c.h * (timed ? 0.21 : 0.31)
      const color = current ? theme.white : locked ? theme.inkSoft : theme.ink
      ui.label(ctx, String(i + 1), cx, y, c.w - 12, Math.min(22, Math.round(c.w * 0.32)), color, 'center', 800)
      if (locked) {
        icon(ctx, 'lock', cx, c.y + c.h * 0.7, 16, '#886F58')
      } else if (current) {
        ui.label(ctx, row ? '刷星' : '开始', cx, c.y + c.h * 0.7, c.w - 8, 14, color)
      } else if (!row || !row.stars) {
        ui.label(ctx, '拿星', cx, c.y + c.h * 0.7, c.w - 8, 13, theme.teal)
      } else {
        ui.starRow(ctx, cx, c.y + c.h * (timed ? 0.51 : 0.69), Math.min(9, c.w * 0.11), row.stars)
        if (timed) {
          const best = row.best >= 100 ? Math.round(row.best) : row.best.toFixed(1)
          ui.label(ctx, best + ' 秒', cx, c.y + c.h * 0.79, c.w - 6, c.w < 58 ? 11 : 12, theme.inkSoft, 'center', 600)
        }
      }
    })
  }

  function drawTitleCard(ctx, box) {
    const card = box.titleCard
    const t = titleFor(data.stars || 0)
    const left = card.x + 12
    const right = card.x + card.w - 12
    const titleY = card.y + card.h * 0.25
    const mainY = card.y + card.h * 0.58
    draw.roundRect(ctx, card.x, card.y, card.w, card.h, 16)
    ctx.fillStyle = theme.paper
    ctx.fill()
    icon(ctx, 'trophy', left + 9, titleY, 18, '#AA6220')
    ui.label(ctx, t.name, left + 24, titleY, 94, 17, theme.ink, 'left', 800)
    const note = t.next ? '再得 ' + t.need + ' 星升到' + t.next.name : '称号全拿到了！'
    ui.label(ctx, note, right, titleY, card.w - 142, 13, theme.inkSoft, 'right', 500)
    const done = Math.min(frontier(), LEVEL_COUNT)
    ui.label(ctx, '主线 ' + done + '/' + LEVEL_COUNT + ' 关', left, mainY, card.w / 2 - 14, 15, theme.teal, 'left')
    ui.label(ctx, '主线星 ' + mainStars + '/' + LEVEL_COUNT * 3, right, mainY, card.w / 2 - 14, 14, theme.inkSoft, 'right')
    const barW = right - left
    const barY = card.y + card.h - 14
    draw.roundRect(ctx, left, barY, barW, 6, 3)
    ctx.fillStyle = '#EADFCC'
    ctx.fill()
    if (done) {
      draw.roundRect(ctx, left, barY, barW * done / LEVEL_COUNT, 6, 3)
      ctx.fillStyle = theme.teal
      ctx.fill()
    }
  }

  function drawFree(ctx, b) {
    draw.pressable(ctx, b, state.press === 'free', function () {
      draw.button(ctx, b, '', { fill: 'teal', radius: 16 })
      const cy = b.y + b.h / 2 - 3
      if (!ui.menuArt(ctx, app.images, 'compass', b.x + 26, cy, b.h - 9)) {
        icon(ctx, 'compass', b.x + 26, cy, 24, theme.white)
      }
      ui.label(ctx, '自由寻物', b.x + 52, cy, 90, 18, theme.white, 'left', 800)
      const note = '已完成 ' + (frontier() - LEVEL_COUNT) + ' 局'
      ui.label(ctx, note, b.x + b.w - 36, cy, b.w - 175, 14, theme.white, 'right', 600)
      icon(ctx, 'chevron-right', b.x + b.w - 19, cy, 19, theme.white)
    })
  }

  return {
    update: function (dt) {
      const step = dt || 0
      if (state.enter < 1) state.enter = Math.min(1, state.enter + step / 0.3)
      if (state.hop) state.hop.t += step
      if (state.shake) state.shake.t += step
      if (state.note) state.note.t += step
      ui.scrollStep(state.sc, step, maxScroll())
    },
    draw: function (ctx) {
      const w = app.platform.width
      const h = app.platform.height
      const box = layout()
      const old = state.box
      state.box = box
      if (old.grid.h !== box.grid.h || old.grid.w !== box.grid.w) focusCurrent(box)
      ui.backdrop(app.platform, ctx, w, h)

      // 格子（裁在格子区里滚动）
      const g = box.grid
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, g.y - 4, w, g.h + 4)
      ctx.clip()
      const e = 1 - Math.pow(1 - state.enter, 3)
      ctx.globalAlpha = e
      for (let sec = 0; sec * SECTION < box.count; sec++) {
        const sy = sectionY(box, sec)
        if (sy + box.secH < g.y - 4 || sy > g.y + g.h) continue
        drawSection(ctx, box, sec)
        for (let i = sec * SECTION; i < Math.min(box.count, (sec + 1) * SECTION); i++) drawCell(ctx, i, cellBox(box, i))
      }
      // 格子下面一行说明：星星怎么来、有什么用
      const tipY = cellBox(box, box.count - 1).y + box.cellH + 22
      ctx.fillStyle = theme.inkSoft
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const tip = unlocked(data) ? '主线全部通过！点任意一关重玩拿星' : '每 10 关有一场大扫除，已过关可重玩拿星'
      ui.fitFont(ctx, tip, g.w, 13, 11, 600)
      ctx.fillText(tip, w / 2, tipY)
      ctx.restore()
      // 格子区上下沿软软地淡掉（盖回同一张背景）
      ui.backdropFade(ctx, w, g.y - 4, 14, false)
      ui.backdropFade(ctx, w, g.y + g.h - 10, 10, true)
      drawShelf(ctx, box)

      ui.pageHeader(ctx, box.back, w, '关卡', state.press === 'back')
      const total = '总星 ' + (data.stars || 0)
      const pill = { x: w - 112, y: box.back.y + 7, w: 96, h: 34 }
      draw.capsule(ctx, pill, '#FFF0AF')
      ui.star5(ctx, pill.x + 16, pill.y + 17, 9, theme.butter)
      ui.label(ctx, total, pill.x + 57, pill.y + 17, 64, 14, theme.ink)
      drawTitleCard(ctx, box)
      if (box.free) drawFree(ctx, box.free)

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
    },
    pointer: function (e) {
      const box = state.box
      if (!box) return
      if (e.type === 'down') {
        state.press = ''
        if (draw.hit(e.x, e.y, box.back)) {
          state.press = 'back'
          return
        }
        if (draw.hit(e.x, e.y, box.free)) state.press = 'free'
        box.tiles.forEach(function (tile) { if (draw.hit(e.x, e.y, tile)) state.press = 'skin-' + tile.id })
        if (state.press) return
        if (draw.hit(e.x, e.y, box.grid)) {
          ui.scrollDown(state.sc, e)
          for (let i = 0; i < box.count; i++) {
            if (draw.hit(e.x, e.y, cellBox(box, i))) state.press = 'cell-' + i
          }
        }
        return
      }
      if (e.type === 'move') {
        ui.scrollMove(state.sc, e, maxScroll())
        // 拖动超过一点就不算点格子
        if (state.sc.drag && state.sc.drag.moved > 8 && state.press.indexOf('cell-') === 0) state.press = ''
        return
      }
      if (e.type !== 'up') return
      const moved = ui.scrollUp(state.sc, e)
      const was = state.press
      state.press = ''
      if (!was) return
      if (was === 'back') {
        if (draw.hit(e.x, e.y, box.back)) back()
        return
      }
      if (was.indexOf('skin-') === 0) {
        const id = was.slice(5)
        const tile = box.tiles.filter(function (t) { return t.id === id })[0]
        if (tile && draw.hit(e.x, e.y, tile)) pickSkin(id)
        return
      }
      if (was === 'free') {
        if (unlocked(data) && draw.hit(e.x, e.y, box.free)) {
          sfx(app.platform, 'tap')
          app.openFree()
        }
        return
      }
      const i = Number(was.slice(5))
      if (moved <= 8 && draw.hit(e.x, e.y, box.grid) && draw.hit(e.x, e.y, cellBox(box, i))) playLevel(i)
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

module.exports = { createLevelsScene, layoutLevels, cellCount }
