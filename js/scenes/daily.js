const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')
const { getTier } = require('../game/difficulty')
const { planFor } = require('../game/plan')
const { dayKey, dayLabel, doneToday, streakNow, DAILY_CLEARS } = require('../game/progress')
const { dailyOf, dailyCard } = require('../game/round-spec')
const { HOUSES } = require('../game/achievements')
const { scheduledHouse } = require('../world/houses/index')

const NOTES = {
  web: ['这里看不到好友', '在微信里打开就能和好友比'],
  old: ['微信版本有点旧', '升级微信后就能看好友排名'],
  busy: ['正在准备排名', ''],
  ask: ['和微信好友比一比', '会用到你的微信好友关系，只用来排名'],
  denied: ['好友排名还没打开', '在设置里允许后就能看'],
}

function layoutDaily(w, h, safe) {
  const width = Math.min(w - 32, 460)
  const x = (w - width) / 2
  const top = safe.top + 5
  const bottom = h - Math.max(8, safe.bottom) - 10
  const compact = bottom - top < 560
  const goH = compact ? 54 : 61
  const goW = Math.round(width * 0.56)
  const back = { x: x, y: top, w: 48, h: 48 }
  const info = { x: x, y: top + 56, w: width, h: compact ? 92 : 112 }
  const go = { x: x, y: bottom - goH, w: goW, h: goH }
  const share = { x: x + goW + 10, y: go.y, w: width - goW - 10, h: goH }
  const panel = { x: x, y: info.y + info.h + 12, w: width, h: 0 }
  panel.h = go.y - 14 - panel.y
  const list = { x: x + 8, y: panel.y + 44, w: width - 16, h: panel.h - 54 }
  const joinW = Math.min(230, list.w - 24)
  const join = { x: w / 2 - joinW / 2, y: list.y + list.h / 2 + 14, w: joinW, h: 50 }
  return { back, info, go, share, panel, list, join, compact }
}

function createDailyScene(app) {
  const data = app.save.load()
  const rank = app.platform.rank
  const plan = planFor(getTier(DAILY_CLEARS))
  const rule = plan.types + ' 样，每样 ' + plan.copies + ' 个 · ' + plan.mistakes + ' 颗爱心'
  let day, spec, house, best, card
  let mode = !rank ? 'web' : rank.supported ? 'busy' : 'old'
  let box = null
  let down = null
  let clock = 0
  let leaving = false
  let dead = false

  function setup() {
    day = dayKey()
    const locked = doneToday(data.daily, day) && data.daily.house
    spec = dailyOf(data, day, null, 0, locked || scheduledHouse({ phase: 'daily', day: day }))
    house = HOUSES.find(function (item) { return item.id === spec.house })
    best = doneToday(data.daily, day) ? data.daily.best : 0
    card = dailyCard(spec, { time: best })
    app.platform.setShare(card)
    app.prepareNext(spec)
  }

  function enter(allowed) {
    if (dead) return
    if (allowed !== true) {
      mode = allowed === false ? 'denied' : 'ask'
      return
    }
    mode = 'busy'
    rank.report(data.daily, function () { if (!dead) mode = 'on' })
  }

  setup()
  if (mode === 'busy') rank.check(enter)

  function act(key) {
    sfx(app.platform, 'tap')
    if (key === 'back') return app.openHome()
    if (key === 'share') return app.platform.share(card, app.toastMessage)
    if (key === 'join') {
      const denied = mode === 'denied'
      mode = 'busy'
      return rank.join(denied, function (allowed) {
        enter(allowed)
        if (!dead && allowed == null) app.toastMessage('好友排名暂时打不开，过会儿再试')
      })
    }
    leaving = true
    if (rank) rank.hide()
    app.openPlay(spec)
  }

  function hit(e) {
    const keys = mode === 'ask' || mode === 'denied' ? ['back', 'go', 'share', 'join'] : ['back', 'go', 'share']
    return keys.find(function (key) { return draw.hit(e.x, e.y, box[key]) }) || ''
  }

  function drawInfo(ctx) {
    const b = box.info
    const size = box.compact ? 60 : 74
    const x = b.x + size + 24
    const width = b.x + b.w - x - 14
    const mid = b.y + b.h / 2
    const step = box.compact ? 25 : 30
    draw.card(ctx, b.x, b.y, b.w, b.h, 24, theme.paper)
    ui.menuArt(ctx, app.images, 'stamp-' + house.id, b.x + 14 + size / 2, mid, size)
    ui.label(ctx, dayLabel(day) + ' · ' + house.name, x, mid - step, width, box.compact ? 17 : 19, theme.ink, 'left', 800)
    ui.label(ctx, rule, x, mid, width, 14, theme.inkSoft, 'left', 600)
    ui.label(ctx, best ? '今天最快 ' + best.toFixed(1) + ' 秒' : '今天还没找齐', x, mid + step, width, 16, theme.teal, 'left')
  }

  function drawRank(ctx, w) {
    const b = box.panel
    draw.card(ctx, b.x, b.y, b.w, b.h, 24, theme.paper)
    icon(ctx, 'trophy', b.x + 26, b.y + 24, 20, '#B15B22')
    if (app.platform.kind === 'ios') {
      const days = streakNow(data.daily, day)
      const size = Math.max(0, Math.min(140, b.h - 140))
      const mid = b.y + b.h / 2 + size / 2
      ui.label(ctx, '我的挑战', b.x + 44, b.y + 24, 110, 17, theme.ink, 'left', 800)
      if (size) ui.menuArt(ctx, app.images, 'daily', w / 2, mid - size / 2 - 16, size)
      ui.label(ctx, days ? '连续完成 ' + days + ' 天' : '今天来打个卡吧', w / 2, mid + 12, b.w - 24, 20, theme.teal, 'center', 800)
      ui.label(ctx, best ? '邀请朋友，看看谁找得更快' : '每天一间房，找齐就能打卡', w / 2, mid + 44, b.w - 24, 14, theme.inkSoft, 'center', 600)
      return
    }
    ui.label(ctx, '好友排名', b.x + 44, b.y + 24, 110, 17, theme.ink, 'left', 800)
    ui.label(ctx, '今天谁最快', b.x + b.w - 18, b.y + 24, 120, 13, theme.inkSoft, 'right', 600)
    if (mode === 'on') return
    const note = NOTES[mode]
    const button = mode === 'ask' || mode === 'denied'
    const y = box.list.y + box.list.h / 2 - (button ? 36 : 12)
    ui.label(ctx, note[0], w / 2, y, box.list.w - 20, 17, theme.teal, 'center', 800)
    ui.label(ctx, note[1], w / 2, y + 26, box.list.w - 20, 13, theme.inkSoft, 'center', 600)
    if (button) draw.button(ctx, box.join, mode === 'ask' ? '看好友排名' : '去设置里打开', { fill: 'teal', pressed: down && down.key === 'join' })
  }

  function cancel() { down = null }

  return {
    handlesCancel: true,
    update(dt) {
      const before = Math.floor(clock)
      clock += dt
      if (Math.floor(clock) !== before && dayKey() !== day) setup()
      if (app.prepStep) app.prepStep(true)
      if (mode === 'on' && !leaving && box && clock > 0.4) rank.show(box.list, day)
    },
    draw(ctx) {
      const { width, height, safe } = app.platform
      box = layoutDaily(width, height, safe)
      ui.backdrop(app.platform, ctx, width, height)
      ui.pageHeader(ctx, box.back, width, '今日难题', down && down.key === 'back')
      drawInfo(ctx)
      drawRank(ctx, width)
      draw.button(ctx, box.go, best ? '再刷一次' : '开始挑战', { fill: 'pop', pressed: down && down.key === 'go' })
      draw.button(ctx, box.share, app.platform.kind === 'ios' ? '邀请朋友' : '发群里挑战', { fill: 'paper', pressed: down && down.key === 'share' })
    },
    pointer(e) {
      if (!box) return
      if (e.type === 'down' && !down) {
        leaving = false
        down = { id: e.id, key: hit(e) }
      }
      if (!down || e.id !== down.id) return
      if (e.type === 'cancel') return cancel()
      if (e.type !== 'up') return
      const key = down.key
      down = null
      if (key && key === hit(e)) act(key)
    },
    key(key) {
      if (key === 'Escape') act('back')
      if (key === 'Enter') act('go')
    },
    blur: cancel,
    destroy() {
      dead = true
      cancel()
      if (rank) rank.hide()
    },
  }
}

module.exports = { createDailyScene, layoutDaily }
