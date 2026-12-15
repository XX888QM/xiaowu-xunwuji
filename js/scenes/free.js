const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')
const { getTier } = require('../game/difficulty')
const { LEVEL_COUNT, planFor } = require('../game/plan')
const { freeNumber, freeSpec, unlocked, hasLayout } = require('../game/free')
const { resolveSeed } = require('../game/round-spec')
const { readStampBook, routeFor } = require('../game/souvenirs')
const { layoutPassport, drawPassport, passportHit, stamp } = require('./passport')
const { HOUSES } = require('../game/achievements')
const { isLoaded } = require('../world/houses/index')
const { createPreview } = require('./house-preview')

const symbols = ['house', 'waves', 'trees', 'building-2', 'snowflake', 'cake-slice']
const names = ['温馨', '海边', '森林', '城市', '雪山', '甜品']
const flavors = { boss: '大扫除', rest: '轻松局', standard: '标准局', deep: '深藏局', wide: '长名单' }
const rowH = 76

function layoutFree(w, h, safe) {
  const maxW = Math.min(w - 32, 490)
  const pad = (w - maxW) / 2
  const top = safe.top + 5
  const bottom = h - Math.max(8, safe.bottom) - 10
  const compact = bottom - top < 610
  const back = { x: pad, y: top, w: 48, h: 48 }
  const history = { x: w - pad - 86, y: top, w: 86, h: 48 }
  const goH = compact ? 53 : 61
  const go = { x: pad + 8, y: bottom - goH, w: maxW - 16, h: goH }
  const list = { x: go.x, w: go.w, y: go.y - (compact ? 52 : 67), h: compact ? 46 : 54 }
  const shuffle = { x: list.x + list.w - 90, y: list.y, w: 90, h: list.h }
  const tileH = compact ? 44 : 48
  const tileW = (go.w - 16) / 3
  const start = list.y - 2 * tileH - (compact ? 11 : 19)
  const houses = HOUSES.map(function (house, i) {
    return { id: house.id, x: go.x + (i % 3) * (tileW + 8), y: start + Math.floor(i / 3) * (tileH + 7), w: tileW, h: tileH }
  })
  const panel = { x: pad - 8, y: start - (compact ? 64 : 79), w: maxW + 16, h: 0 }
  panel.h = bottom - panel.y + 11
  const grid = { x: pad, y: top + 108, w: maxW, h: Math.max(40, bottom - top - 108) }
  const preview = { x: 0, y: top + 56, w, h: Math.max(70, panel.y - top - 56) }
  const book = { x: go.x + go.w - 134, y: panel.y - 48, w: 134, h: 46 }
  return { back, history, go, list, shuffle, houses, panel, preview, grid, compact, book }
}

function createFreeScene(app) {
  const data = app.save.load()
  if (!unlocked(data)) throw new Error('通关 200 关后开启自由寻物')
  const n = data.clearsBy.checklist
  const count = n - LEVEL_COUNT
  const plan = planFor(getTier(n))
  const preview = createPreview(app)
  const records = (data.levels && data.levels.checklist) || {}
  const scroll = ui.makeScroll()
  let book = readStampBook(app.platform)
  const opened = data.decor.chests.indexOf(n) >= 0
  let spec, index, box, down
  let variant = 0
  let history = false
  let passport = null
  let stampIndex = -1
  let stampAge = 0
  let ids = []
  let route = []
  let ready = false

  function choose(house, seed) {
    spec = freeSpec(data, { house, variant, seed })
    spec.seed = resolveSeed(spec)
    index = HOUSES.findIndex(function (h) { return h.id === spec.house })
    preview.select(spec.house)
    ids = []
    route = []
    ready = isLoaded(spec.house)
    app.prepareNext(spec, function (full) {
      route = routeFor(full.level)
      full.level.items.forEach(function (item) {
        if (item.mine && ids.indexOf(item.id) < 0) ids.push(item.id)
      })
    })
  }
  choose()

  function drawSelection(ctx, w, h) {
    preview.paint(ctx, w, h, box.preview)
    const P = box.panel
    const G = box.go
    draw.card(ctx, P.x, P.y, P.w, P.h, 30, theme.paper)
    const titleY = P.y + (box.compact ? 19 : 26)
    const imageSize = box.compact ? 48 : 61
    stamp(ctx, app.images, spec.house, G.x + 22, titleY + 8, imageSize)
    const textX = G.x + (box.compact ? 54 : 61)
    const lineW = G.x + G.w - textX
    const turn = '第 ' + freeNumber(n) + ' 局'
    ui.label(ctx, HOUSES[index].name, textX, titleY, lineW - 79, box.compact ? 20 : 23, theme.ink, 'left', 800)
    ui.label(ctx, turn, G.x + G.w - 2, titleY, 76, 16, theme.teal, 'right')
    const bonus = plan.kind === 'boss' && !opened ? ' · 有宝箱' : ''
    ui.label(ctx, flavors[plan.flavor] + ' · ' + plan.types + ' 样，每样 ' + plan.copies + ' 个' + bonus,
      textX, titleY + (box.compact ? 24 : 28), lineW, 14, theme.inkSoft, 'left', 600)
    box.houses.forEach(function (b, i) {
      const on = i === index
      draw.pressable(ctx, b, down && down.key === b.id, function () {
        draw.button(ctx, b, '', { fill: on ? 'teal' : 'paper', radius: 15 })
        const color = on ? theme.white : theme.ink
        const x = b.x + b.w / 2
        const y = b.y + b.h / 2 - 2
        icon(ctx, symbols[i], x - 19, y, 19, color)
        ui.label(ctx, names[i], x + 11, y, b.w - 38, 16, color)
      })
    })
    const row = box.list
    const mid = row.y + row.h / 2
    const owned = book.houses.includes(spec.house)
    const size = Math.min(36, (row.w - box.shuffle.w - 6) / Math.max(1, ids.length))
    if (!owned && route.length) {
      const col = Math.min(84, row.w * 0.215)
      const step = Math.min(58, (row.w - col - box.shuffle.w) / 3)
      ui.label(ctx, '集章顺序', row.x + col / 2, mid, col - 1, 14, '#924316')
      route.forEach(function (id, i) {
        const x = row.x + col + step * (i + 0.5)
        ui.sticker(ctx, app.images[id], x, mid, Math.min(39, step - 10))
        if (i < 2) icon(ctx, 'chevron-right', x + step / 2, mid, 13, '#B17A38', 3)
      })
    } else if (ids.length) {
      ids.forEach(function (id, i) {
        ui.sticker(ctx, app.images[id], row.x + (i + 0.5) * size, mid, size * 0.97)
      })
    } else {
      ui.label(ctx, ready ? '正在准备清单' : '进屋时查看清单', row.x, mid, row.w - 96, 14, theme.inkSoft, 'left')
    }
    draw.pressable(ctx, box.shuffle, down && down.key === 'shuffle', function () {
      icon(ctx, 'shuffle', box.shuffle.x + 18, mid, 17, theme.teal)
      ui.label(ctx, '换一批', box.shuffle.x + 57, mid, 54, 15, theme.teal)
    })
    draw.button(ctx, G, '开始寻物', { fill: 'pop', pressed: down && down.key === 'go' })
    const tab = box.book
    draw.pressable(ctx, tab, down && down.key === 'book', function () {
      const cy = tab.y + tab.h / 2
      draw.capsule(ctx, { x: tab.x, y: cy - 18, w: tab.w, h: 36 }, owned ? theme.mint : '#FFF0C7')
      icon(ctx, owned ? 'badge-check' : 'book-open', tab.x + 19, cy, 18, theme.teal)
      const title = book.unknown.length ? '旅行册' : '旅行册 ' + book.houses.length + '/' + HOUSES.length
      ui.label(ctx, title, tab.x + 71, cy, 78, 15, theme.ink)
      icon(ctx, 'chevron-right', tab.x + 119, cy, 16, theme.teal)
    })
    const b = box.history
    draw.pressable(ctx, b, down && down.key === 'history', function () {
      draw.capsule(ctx, { x: b.x, y: b.y + 6, w: b.w, h: 36 }, theme.paper)
      icon(ctx, 'history', b.x + 21, b.y + 24, 19, theme.teal)
      ui.label(ctx, '记录', b.x + 56, b.y + 24, 36, 15, theme.teal)
    })
  }

  function maxScroll() {
    return Math.max(0, count * rowH - box.grid.h)
  }

  function overRows(e) {
    return draw.hit(e.x, e.y, box.grid) && e.y < box.grid.y + count * rowH
  }

  function drawHistory(ctx, w, h) {
    ui.backdrop(app.platform, ctx, w, h)
    const g = box.grid
    if (!count) {
      ui.menuArt(ctx, app.images, 'compass', w / 2, h * 0.4, 110)
      ui.label(ctx, '完成第一局后，就能回来重玩', w / 2, h * 0.4 + 82, g.w, 17, theme.teal)
      draw.button(ctx, box.go, '去选小屋', { fill: 'pop', pressed: down && down.key === 'choose' })
      return
    }
    ui.label(ctx, '已完成 ' + count + ' 局，重玩可补星、刷新纪录', w / 2, g.y - 26, g.w, 15, theme.inkSoft)
    const sheetH = Math.min(count * rowH, g.h)
    draw.card(ctx, g.x, g.y, g.w, sheetH, 22, theme.paper)
    ctx.save()
    draw.roundRect(ctx, g.x + 2, g.y + 2, g.w - 4, sheetH - 4, 20)
    ctx.clip()
    // 只画窗口内的记录，老玩家上千局也不一次性铺开。
    for (let i = Math.max(0, Math.floor(scroll.pos / rowH)); i < count; i++) {
      const y = g.y + i * rowH - scroll.pos + 2
      if (y > g.y + g.h) break
      const k = n - 1 - i
      const row = records[k] || {}
      const known = hasLayout(row)
      const title = '第 ' + freeNumber(k) + ' 局'
      const note = known ? HOUSES.find(function (item) { return item.id === row.house }).name : '旧局 · 重新布置'
      const right = g.x + g.w
      if (down && down.key === 'row-' + k) {
        ctx.fillStyle = theme.mint
        ctx.fillRect(g.x, y - 2, g.w, rowH)
      }
      if (i) {
        ctx.fillStyle = '#E7D4B5'
        ctx.fillRect(g.x + 12, y - 2, g.w - 24, 1)
      }
      const x = g.x + 35
      if (known) stamp(ctx, app.images, row.house, x, y + 34, 46)
      else {
        draw.capsule(ctx, { x: x - 18, y: y + 16, w: 36, h: 36 }, '#F6E9CA')
        icon(ctx, 'history', x, y + 34, 20, theme.inkSoft)
      }
      ui.label(ctx, title, g.x + 64, y + 22, g.w - 195, 18, theme.ink, 'left')
      ui.label(ctx, note, g.x + 64, y + 47, g.w - 195, 13, theme.inkSoft, 'left', 500)
      ui.starRow(ctx, right - 76, y + 24, 10, row.stars || 0)
      ui.label(ctx, row.best ? '最快 ' + row.best.toFixed(1) + ' 秒' : '暂无用时', right - 76, y + 47, 102, 13, theme.teal)
      icon(ctx, 'chevron-right', right - 17, y + 35, 18, theme.inkSoft)
    }
    ctx.restore()
  }

  function hit(e) {
    if (passport) return passportHit(e, passport)
    if (draw.hit(e.x, e.y, box.back)) return 'back'
    if (history) {
      if (!count && draw.hit(e.x, e.y, box.go)) return 'choose'
      if (overRows(e)) {
        const local = scroll.pos + e.y - box.grid.y
        const i = Math.floor(local / rowH)
        if (i >= 0 && i < count) return 'row-' + (n - 1 - i)
      }
      return ''
    }
    for (const key of ['history', 'book', 'shuffle', 'go']) if (draw.hit(e.x, e.y, box[key])) return key
    const b = box.houses.find(function (v) { return draw.hit(e.x, e.y, v) })
    return b ? b.id : ''
  }

  function act(key) {
    sfx(app.platform, 'tap')
    if (stampIndex >= 0) {
      if (key === 'back' || key === 'choose') {
        if (key === 'choose' && stampIndex !== index) choose(HOUSES[stampIndex].id)
        stampIndex = -1
        passport = null
      } else {
        stampIndex = HOUSES.findIndex(h => h.id === key)
        stampAge = 0
      }
      return
    }
    if (key === 'book') {
      book = readStampBook(app.platform)
      stampIndex = index
      stampAge = 0
      return
    }
    if (key === 'back' && !history) return app.openHome()
    if (key === 'history' || key === 'back' || key === 'choose') {
      history = key === 'history'
      scroll.vel = 0
      return
    }
    if (key === 'go') return app.openPlay(spec)
    if (key.startsWith('row-')) {
      const replay = freeSpec(data, { clears: Number(key.slice(4)) })
      if (replay) app.openPlay(replay)
      return
    }
    if (key === 'shuffle') {
      variant++
      choose(spec.house)
    } else if (key !== spec.house) choose(key)
  }

  function cancel() {
    if (down) preview.pointer({ type: 'cancel', id: down.id })
    down = null
    scroll.drag = null
    scroll.vel = 0
  }
  return {
    handlesCancel: true,
    update(dt) {
      if (stampIndex >= 0) { stampAge += dt; return }
      if (history) {
        if (box) ui.scrollStep(scroll, dt, maxScroll())
      } else {
        if (!ready && isLoaded(spec.house)) choose(spec.house, spec.seed)
        preview.update(dt)
        if (app.prepStep) app.prepStep(false)
      }
    },
    draw(ctx) {
      const { width, height, safe } = app.platform
      if (stampIndex >= 0) {
        passport = layoutPassport(width, height, safe)
        drawPassport(ctx, app, passport, book, stampIndex, down && down.key, stampAge)
        return
      }
      box = layoutFree(width, height, safe)
      if (history && !maxScroll()) {
        scroll.drag = null
        scroll.pos = scroll.vel = 0
      }
      if (history) drawHistory(ctx, width, height)
      else drawSelection(ctx, width, height)
      ui.pageHeader(ctx, box.back, width, history ? '自由记录' : '自由寻物', down && down.key === 'back')
    },
    pointer(e) {
      if (!box || (stampIndex >= 0 && !passport)) return
      if (e.type === 'down' && !down) {
        down = { id: e.id, x: e.x, y: e.y, key: hit(e) }
        if (history && maxScroll() && overRows(e)) ui.scrollDown(scroll, e)
      }
      if (!down || e.id !== down.id) return
      if (!history && !passport && !down.key) preview.pointer(e, box.preview)
      if (e.type === 'cancel') return cancel()
      if (e.type === 'move' && history) ui.scrollMove(scroll, e, maxScroll())
      if (e.type !== 'up') return
      const old = down
      down = null
      const moved = ui.scrollUp(scroll, e)
      if (old.key && moved < 9 && Math.hypot(e.x - old.x, e.y - old.y) < 12 && old.key === hit(e)) act(old.key)
    },
    wheel(e) {
      if (box && history) scroll.pos = ui.clamp(scroll.pos + e.dy, 0, maxScroll())
    },
    key(key) {
      if (key === 'Escape' || key === 'Enter') cancel()
      if (key === 'Escape') act('back')
      if (key === 'Enter' && !history) act(stampIndex >= 0 ? 'choose' : 'go')
    },
    blur: cancel,
    destroy: cancel,
  }
}

module.exports = { createFreeScene, layoutFree }
