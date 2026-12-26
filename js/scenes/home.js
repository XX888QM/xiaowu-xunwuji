const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')
const { getTier } = require('../game/difficulty')
const { planFor, LEVEL_COUNT } = require('../game/plan')
const { dayKey, streakNow, doneToday, titleFor, ITEM_TOTAL, collectedCount, COLLECTABLE } = require('../game/progress')
const { unlocked, freeNumber } = require('../game/free')
const { houseFor, houseById } = require('../world/houses/index')
const achievements = require('../game/achievements')
const decor = require('../game/decor')
const { createPreview, aimHome } = require('./house-preview')

const GUESTS = COLLECTABLE.filter(item => item.role === 'foreign')
const MODES = ['daily', 'relay', 'mismatch', 'home', 'album']
const ACTIVE = ['stars', 'ach', 'help', 'settings', 'main', 'levels', 'adventure'].concat(MODES)

// 顶部是常用操作，中间的 3D 景窗可拖动，主线和菜单共用底下的一张纸。
function layoutHome(w, h, safe, tutorialDone) {
  const top = safe.top + 4
  const bottom = h - Math.max(8, safe.bottom) - 13
  const usable = bottom - top
  const small = usable < 580
  const frame = Math.min(524, w - (small ? 16 : 24))
  const left = (w - frame) / 2
  const edge = left + (small ? 9 : 14)
  const inner = w - edge * 2
  const header = { x: left, y: top, w: frame, h: 44 }
  const stars = { x: left + 3, y: top, w: Math.min(149, frame - 191), h: 44 }
  const ach = { x: stars.x + stars.w + 7, y: top, w: Math.min(108, frame - stars.w - 111), h: 44 }
  const settings = { x: w - left - 45, y: top, w: 44, h: 44 }
  const help = { x: settings.x - 47, y: top, w: 44, h: 44 }
  const logoH = Math.round(ui.clamp(usable * 0.125, 54, 102))
  const logo = { x: left, y: top + 46, w: frame, h: logoH }
  const dockH = Math.round(ui.clamp(usable * 0.139, 78, 110))
  const mainH = small ? 55 : 65
  const gap = small ? 9 : 13
  const main = { x: edge, y: bottom - dockH - gap - mainH, w: inner - mainH - 10, h: mainH }
  const levels = { x: w - edge - mainH, y: main.y, w: mainH, h: mainH }
  const card = { x: left, y: main.y - (small ? 64 : 78), w: frame, h: 0 }
  card.h = bottom - card.y + 12
  const preview = { x: 0, y: logo.y + logo.h - 5, w, h: card.y - logo.y - logo.h + 5 }
  const slots = tutorialDone ? MODES : MODES.filter(id => id !== 'mismatch')
  const slotW = (frame - 10) / slots.length
  const width = small ? 176 : 206
  const adventure = { x: (w - width) / 2, y: card.y - (small ? 51 : 65), w: width, h: small ? 45 : 52 }
  const box = { header, stars, ach, help, settings, logo, card, preview, main, levels, adventure, small, mismatch: null }
  slots.forEach(function (id, i) {
    box[id] = { x: left + 5 + i * slotW, y: bottom - dockH, w: slotW, h: dockH }
  })
  return box
}

function indicator(ctx, x, y, done) {
  const r = done ? 8 : 5
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = done ? theme.teal : '#ED5D4F'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#FFF9ED'
  ctx.stroke()
  if (done) icon(ctx, 'check', x, y, 12, theme.white, 3)
  ctx.restore()
}

function drawHeader(ctx, box, data, ach, press) {
  const mid = box.header.y + 22
  for (const id of ['stars', 'ach', 'help', 'settings']) {
    const b = box[id]
    draw.pressable(ctx, b, press === id, function () {
      if (id === 'help' || id === 'settings') {
        const x = b.x + 22
        draw.capsule(ctx, { x: x - 18, y: mid - 18, w: 36, h: 36 }, '#FFFBF1')
        icon(ctx, id === 'help' ? 'circle-question-mark' : 'settings', x, mid, 21, theme.teal)
        return
      }
      const star = id === 'stars'
      const pill = { x: b.x, y: mid - 17, w: b.w, h: 34 }
      draw.capsule(ctx, pill, star ? '#FFF1B4' : '#FFFBEF')
      if (star) ui.star5(ctx, b.x + 18, mid, 10, '#FFCF3E')
      else icon(ctx, 'trophy', b.x + 17, mid, 18, '#B15B22')
      const text = star ? data.stars + '  ' + titleFor(data.stars).name : (b.w > 96 ? '成就 ' : '') + ach.got + '/' + ach.total
      ui.label(ctx, text, b.x + b.w / 2 + 11, mid, b.w - 37, 14, theme.ink)
      if (!star && ach.fresh) indicator(ctx, b.x + b.w - 4, b.y + 7, false)
    })
  }
}

function drawRoute(ctx, box, route, press, images) {
  const P = box.card
  const main = box.main
  const pad = main.x + 4
  draw.card(ctx, P.x, P.y, P.w, P.h, box.small ? 24 : 30, theme.paper)
  const y = P.y + (box.small ? 20 : 26)
  const right = box.levels.x + box.levels.w - 4
  if (route.free) ui.menuArt(ctx, images, 'compass', pad + 15, y + 1, 35)
  else icon(ctx, route.boss ? 'gift' : 'house', pad + 12, y, 22, theme.teal)
  ui.label(ctx, route.house, pad + 32, y, right - pad - 144, box.small ? 19 : 22, theme.teal, 'left', 800)
  ui.label(ctx, route.progress, right, y, 110, 14, theme.inkSoft, 'right')
  ui.label(ctx, route.detail, pad, y + (box.small ? 24 : 28), right - pad, 14, theme.inkSoft, 'left', 600)

  draw.pressable(ctx, main, press === 'main', function () {
    draw.button(ctx, main, '', { fill: 'pop', radius: 22 })
    const x = main.x + main.w / 2
    const my = main.y + main.h / 2 - 3
    const fs = ui.fitFont(ctx, route.label, main.w - 58, box.small ? 20 : 23, 16, 800)
    const tw = ctx.measureText(route.label).width
    icon(ctx, route.free ? 'compass' : 'play', x - tw / 2 - 7, my, 22, '#673418', 2.8)
    ui.label(ctx, route.label, x + 14, my, main.w - 48, fs, '#582F1E', 'center', 800)
  })
  const b = box.levels
  draw.pressable(ctx, b, press === 'levels', function () {
    draw.button(ctx, b, '', { fill: 'sky', radius: 19 })
    const x = b.x + b.w / 2
    const cy = b.y + b.h / 2 - 3
    icon(ctx, 'map', x, cy - 8, box.small ? 20 : 23, theme.teal)
    ui.label(ctx, '关卡', x, cy + 12, b.w - 10, 13, theme.teal)
  })
}

function drawEntry(ctx, app, b, title, note, art, fallback, pressed, badge) {
  draw.pressable(ctx, b, pressed, function () {
    const size = Math.min(b.w - 10, b.h - 38, 66)
    const x = b.x + b.w / 2
    const textY = b.y + b.h - 24
    const y = textY - 10 - size / 2
    if (!ui.menuArt(ctx, app.images, art, x, y, size)) icon(ctx, fallback, x, y, size * 0.68, theme.teal)
    if (badge) indicator(ctx, x + size * 0.38, y - size * 0.28, badge === 'done')
    ui.label(ctx, title, x, textY, b.w - 5, b.w < 70 ? 13 : 15, theme.ink)
    const subSize = ui.fitFont(ctx, note, b.w - 5, b.w < 70 ? 11 : 12, 10, 500)
    ui.label(ctx, note, x, textY + 17, b.w - 5, subSize, theme.inkSoft, 'center', 500)
  })
}

function nextRoute(data, houseId) {
  const n = data.clearsBy.checklist || 0
  const plan = planFor(getTier(n))
  const free = unlocked(data)
  const first = !data.tutorialDone
  const boss = plan.kind === 'boss'
  const amount = plan.types === 1 ? '找齐 ' + plan.copies + ' 件相同物品' : '找 ' + plan.types + ' 样，每样 ' + plan.copies + ' 件'
  const extra = boss ? (data.decor.chests.includes(n) ? ' · 大扫除' : ' · 藏有宝箱') :
    plan.kind === 'rest' ? ' · 轻松局' : plan.flavor === 'deep' ? ' · 深藏局' : ''
  return {
    free, boss,
    house: free ? '自由寻物' : houseById(houseId).name,
    label: first ? '开始新手教程' : free ? '选择小屋' : '开始第 ' + (n + 1) + ' 关',
    progress: free ? '主线已通关' : '第 ' + (n + 1) + ' / ' + LEVEL_COUNT + ' 关',
    detail: first ? '跟着小侦探找三颗苹果，随时可跳过' : free ? '第 ' + freeNumber(n) + ' 局 · 六栋小屋任选，清单随心换' : amount + extra + ' · 不限时',
  }
}

function createHomeScene(app) {
  const data = app.save.load()
  const guestCount = GUESTS.filter(item => data.collection.includes(item.id)).length
  const albumCount = collectedCount(data.collection)
  const placed = decor.placedCount(data.decor)
  const canDecor = decor.canAffordNew(data)
  const ach = achievements.summary(data)
  const preview = createPreview(app)
  const chapters = app.adventure ? app.adventure.load().done.length : 0
  const schedule = { mode: 'checklist', clears: data.tutorialDone ? data.clearsBy.checklist : 0 }
  let house = houseFor(schedule)
  preview.select(house)
  let route = nextRoute(data, house)
  let layout, down
  let today = dayKey()
  let clock = 0
  let prepared = false

  function act(key) {
    sfx(app.platform, 'tap')
    if (key === 'main') return route.free ? app.openFree() : app.begin('checklist')
    if (key === 'stars' || key === 'levels') return app.openLevels('checklist')
    if (key === 'adventure') return app.openAdventure('book')
    if (key === 'daily') return app.openDaily()
    if (key === 'album') return app.openCollection()
    if (key === 'ach') return app.openAchievements()
    if (key === 'home') return app.openDecor()
    if (key === 'relay') return app.openRelay()
    if (key === 'mismatch') return app.openMismatch()
    if (key === 'help') return app.openTutorial('checklist')
    if (key === 'settings' && app.openSettings) app.openSettings('home')
  }
  function cancel() {
    if (down) preview.pointer({ type: 'cancel', id: down.id })
    down = null
  }
  return {
    update(dt) {
      const prev = clock
      clock += dt
      // 分包可能比启动页晚到。即将进入的房子变了，预览、标题和预热也要一起跟上。
      const loaded = houseFor(schedule)
      if (loaded !== house) {
        house = loaded
        preview.select(house)
        route = nextRoute(data, house)
        prepared = false
      }
      if (Math.floor(clock) !== Math.floor(prev)) today = dayKey()
      preview.update(dt)
      if (clock > 0.3 && app.prepStep) {
        if (!prepared) {
          prepared = true
          app.prepareNext()
        } else app.prepStep(false)
      }
    },
    draw(ctx) {
      const { width, height, safe } = app.platform
      const b = layout = layoutHome(width, height, safe, data.tutorialDone)
      const press = down && down.key
      preview.paint(ctx, width, height, b.preview)
      drawHeader(ctx, b, data, ach, press)
      ui.brand(ctx, width / 2, b.logo.y, b.logo.h, b.logo.w - 16, app.images)
      const tag = b.adventure
      draw.pressable(ctx, tag, press === 'adventure', function () {
        draw.button(ctx, tag, '', { fill: 'butter', radius: 21 })
        const cy = tag.y + tag.h / 2 - 3
        const size = b.small ? 44 : 56
        ui.menuArt(ctx, app.images, 'stamp-sweet', tag.x + 17, cy - 2 + Math.sin(clock * 2) * 1.8, size)
        ui.label(ctx, '小屋奇遇', tag.x + tag.w * 0.455, cy, tag.w * 0.45, b.small ? 17 : 19, '#713C1D', 'center', 800)
        ui.label(ctx, chapters ? chapters + '/12' : '新故事', tag.x + tag.w - 42, cy, 43, 13, '#8B441B')
        icon(ctx, 'chevron-right', tag.x + tag.w - 13, cy, 16, '#80401F', 3)
      })
      drawRoute(ctx, b, route, press, app.images)
      const done = doneToday(data.daily, today)
      const streak = streakNow(data.daily, today)
      const daily = !data.tutorialDone ? '先过教程' : streak > (done ? 1 : 0) ? '连续' + streak + '天' : done ? '今日已玩' : '今日未玩'
      drawEntry(ctx, app, b.daily, '今日难题', daily, 'daily', 'star', press === 'daily', data.tutorialDone && (done ? 'done' : 'dot'))
      drawEntry(ctx, app, b.relay, '双人接力', data.tutorialDone ? '一人一半' : '先学操作', 'relay', 'share-2', press === 'relay')
      if (b.mismatch) drawEntry(ctx, app, b.mismatch, '不速之客', '稀客 ' + guestCount + '/' + GUESTS.length, 'guest', 'search', press === 'mismatch')
      drawEntry(ctx, app, b.home, '我的小屋', placed ? '已布置 ' + placed + '/8' : '星星装修', 'cottage', 'house', press === 'home', canDecor && 'dot')
      drawEntry(ctx, app, b.album, '图鉴', albumCount + '/' + ITEM_TOTAL, 'album', 'book-open', press === 'album')
    },
    pointer(e) {
      if (!layout) return
      if (e.type === 'down') {
        if (down) return
        const key = ACTIVE.find(id => draw.hit(e.x, e.y, layout[id]))
        down = { id: e.id, key }
      }
      if (!down || down.id !== e.id) return
      if (!down.key) preview.pointer(e, layout.preview)
      if (e.type === 'cancel') return cancel()
      if (e.type !== 'up') return
      const key = down.key
      cancel()
      if (key && draw.hit(e.x, e.y, layout[key])) act(key)
    },
    key(key) {
      if (key === 'Enter') act('main')
      if (key === 'Escape') act('help')
    },
    handlesCancel: true,
    blur: cancel,
    destroy: cancel,
  }
}

module.exports = { createHomeScene, layoutHome, aimHome }
