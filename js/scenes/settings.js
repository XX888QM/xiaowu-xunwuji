const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')
const legal = require('./legal')

// 设置页的开关行：背景音乐 / 音效 / 震动 / 画质。hint 每项一行小字。
// r3 = room3d（可不传）：画质显示实际在用的那档（卡顿自动降到流畅时显示流畅），点“精致”先撤掉自动降档再存
function toggles(p, r3) {
  const room = r3 || {}
  return [
    {
      id: 'music', label: '背景音乐', hint: ['轻松的背景曲'],
      on: function () { return !!(p.getSettings && p.getSettings().music) },
      set: function (on) { p.setMusic(on) },
    },
    {
      id: 'sfx', label: '音效', hint: ['找物、过关声和教程语音'],
      on: function () { return !!(p.getSettings && p.getSettings().sfx) },
      set: function (on) { p.setSfx(on) },
    },
    {
      id: 'vibrate', label: '震动', hint: ['找到、点错时轻震'],
      on: function () { return !p.getVibrate || p.getVibrate() },
      set: function (on) {
        if (p.setVibrate) p.setVibrate(on)
        if (on && p.vibrate) p.vibrate('light')
      },
    },
    {
      id: 'quality', label: '画质', hint: ['精致：有影子更清楚', '流畅：更省电'], names: ['精致', '流畅'],
      on: function () {
        if (room.effectiveQuality) return room.effectiveQuality(p) === 'high'
        return !p.getQuality || p.getQuality() === 'high'
      },
      set: function (on) {
        if (on && room.resetAutoQuality) room.resetAutoQuality()
        if (p.setQuality) p.setQuality(on ? 'high' : 'low')
      },
    },
  ]
}

const LINKS = [
  { id: 'age', label: '适龄提示' },
  { id: 'privacy', label: '隐私说明' },
  { id: 'about', label: '关于' },
]

// 四行开关排在一张纸上，矮屏优先保证开关、说明链接和完成按钮的点击区。
function layoutSettings(w, h, safe, rows) {
  const pad = 16
  const top = (safe.top || 0) + 4
  const back = { x: pad, y: top, w: 48, h: 48 }
  const floor = h - Math.max(safe.bottom || 0, 12) - 10
  const rowW = Math.min(w - pad * 2, 504)
  const rowX = Math.round((w - rowW) / 2)
  const start = top + 60
  const room = floor - start
  const linkH = 44
  const buttonH = room < 420 ? 48 : 56
  const gap = ui.clamp(Math.floor((room - 340) / 10), 8, 24)
  function extra(row) { return (row.hint.length - 1) * 18 }
  const extras = rows.reduce(function (sum, row) { return sum + extra(row) }, 0)
  const fixed = linkH + buttonH + gap * 2 + extras
  const rowH = Math.min(94, Math.floor((room - fixed) / rows.length))
  let y = start + Math.max(0, (room - fixed - rowH * rows.length) * 0.32)
  const boxes = rows.map(function (row) {
    const box = { x: rowX, y: y, w: rowW, h: rowH + extra(row) }
    y += box.h
    return box
  })
  y += gap
  const linkW = rowW / LINKS.length
  const links = LINKS.map(function (link, i) {
    return { x: rowX + i * linkW, y: y, w: linkW, h: linkH }
  })
  const button = { x: rowX, y: y + linkH + gap, w: rowW, h: buttonH }
  return { back: back, titleY: top + 24, rows: boxes, links: links, button: button }
}

// 选中的一半着色；两侧的点击范围都至少 44。
function switchBoxes(row) {
  const height = 48
  const half = ui.clamp(Math.floor(row.w * 0.15), 44, 62)
  const box = {
    x: row.x + row.w - 14 - half * 2 - 4,
    y: Math.round(row.y + (row.h - height) / 2),
    w: half * 2 + 4,
    h: height,
  }
  return {
    track: box,
    on: { x: box.x + 2, y: box.y + 2, w: half, h: 44 },
    off: { x: box.x + 2 + half, y: box.y + 2, w: half, h: 44 },
  }
}

function paintHalf(ctx, box, label, active, pressed) {
  if (active || pressed) {
    draw.roundRect(ctx, box.x, box.y, box.w, box.h, 15)
    ctx.fillStyle = active ? (pressed ? '#184A45' : theme.teal) : theme.mint
    ctx.fill()
  }
  ctx.font = theme.sans(15, 700)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = active ? theme.white : theme.inkSoft
  ctx.fillText(label, box.x + box.w / 2, box.y + box.h / 2)
}

const ROW_ICONS = { music: 'music', sfx: 'volume-2', vibrate: 'vibrate', quality: 'camera' }

function paintRow(ctx, row, item, on, press) {
  const labels = item.names || ['开', '关']
  const sw = switchBoxes(row)
  const tx = row.x + (row.w < 326 ? 14 : 48)
  if (row.w >= 326) icon(ctx, ROW_ICONS[item.id], row.x + 24, row.y + row.h / 2, 22, theme.teal)
  const labelMax = sw.track.x - tx - 10
  const textH = 22 + item.hint.length * 18
  let y = row.y + (row.h - textH) / 2 + 11
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.ink
  draw.fitText(ctx, item.label, labelMax, 18, 700, 'serif')
  ctx.fillText(item.label, tx, y)
  y += 22
  ctx.fillStyle = theme.inkSoft
  item.hint.forEach(function (line) {
    ui.fitFont(ctx, line, labelMax, 14, 12, 500)
    ctx.fillText(line, tx, y)
    y += 18
  })
  draw.roundRect(ctx, sw.track.x, sw.track.y, sw.track.w, sw.track.h, 17)
  ctx.fillStyle = '#EEE6D8'
  ctx.fill()
  paintHalf(ctx, sw.on, labels[0], on, press === 'on')
  paintHalf(ctx, sw.off, labels[1], !on, press === 'off')
  return sw
}

// 说明链接与设置项分开，横向点击区等宽。
function paintLink(ctx, box, label, pressed) {
  const x = box.x + box.w / 2
  const y = box.y + box.h / 2
  ui.fitFont(ctx, label, box.w - 26, 15, 13, 700)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = pressed ? theme.ink : theme.teal
  ctx.fillText(label, x - 8, y)
  icon(ctx, 'chevron-right', x + ctx.measureText(label).width / 2 + 3, y, 16, ctx.fillStyle)
}

function createSettingsScene(app) {
  legal.bindLegal(app)
  // 用到时再加载 3D 模块（platform.test 只测排版，不想把 three.js 也拉进来）
  const rows = toggles(app.platform, require('../room3d'))
  const state = { a: 0, press: '', box: null, sw: [], sub: null }
  app.motion.to(state, { a: 1 }, { duration: 0.35, ease: 'outCubic' })

  // 说明页盖在设置页上；从别处 app.openLegal 直接打开的，返回就关掉整个设置页
  function openLegal(id, direct) {
    state.sub = legal.createLegalPage(app, id, function () {
      if (direct) app.closeSettings()
      else state.sub = null
    })
  }
  if (app.legalStart) openLegal(app.legalStart, true)

  // 'music-on' → 'on'，用来让按下的那一格沉下去
  function halfPressed(id) {
    return state.press.indexOf(id + '-') === 0 ? state.press.slice(id.length + 1) : ''
  }

  function pick(x, y) {
    const box = state.box
    if (draw.hit(x, y, box.back)) return 'back'
    if (draw.hit(x, y, box.button)) return 'done'
    for (let i = 0; i < rows.length; i++) {
      if (draw.hit(x, y, state.sw[i].on)) return rows[i].id + '-on'
      if (draw.hit(x, y, state.sw[i].off)) return rows[i].id + '-off'
      if (draw.hit(x, y, box.rows[i])) return rows[i].id
    }
    for (let j = 0; j < LINKS.length; j++) {
      if (draw.hit(x, y, box.links[j])) return 'link-' + LINKS[j].id
    }
    return ''
  }

  return {
    update: function (dt) {
      if (state.sub) state.sub.update(dt)
    },
    draw: function (ctx) {
      if (state.sub) {
        state.sub.draw(ctx)
        return
      }
      const w = app.platform.width
      const h = app.platform.height
      const box = layoutSettings(w, h, app.platform.safe, rows)
      state.box = box
      // 和关卡页、图鉴同一套柔和背景（底下不再有木色带压在 iPhone 横条区）
      ui.backdrop(app.platform, ctx, w, h)
      draw.fade(ctx, Math.max(0.001, state.a), function () {
        ui.pageHeader(ctx, box.back, w, '设置', state.press === 'back')
        const first = box.rows[0]
        const last = box.rows[box.rows.length - 1]
        draw.card(ctx, first.x, first.y, first.w, last.y + last.h - first.y, 22, theme.paper)
        state.sw = rows.map(function (row, i) {
          if (i) {
            ctx.fillStyle = '#E8DCCA'
            ctx.fillRect(first.x + 16, box.rows[i].y, first.w - 32, 1)
          }
          return paintRow(ctx, box.rows[i], row, row.on(), halfPressed(row.id))
        })
        LINKS.forEach(function (link, i) {
          paintLink(ctx, box.links[i], link.label, state.press === 'link-' + link.id)
        })
        draw.button(ctx, box.button, '完成', { fill: 'pop', pressed: state.press === 'done' })
      })
    },
    pointer: function (e) {
      if (state.sub) {
        state.sub.pointer(e)
        return
      }
      if (!state.box || !state.sw.length) return
      if (e.type === 'down') {
        state.press = pick(e.x, e.y)
        return
      }
      if (e.type !== 'up') return
      const was = state.press
      state.press = ''
      if (!was || pick(e.x, e.y) !== was) return
      sfx(app.platform, 'tap')
      if (was === 'back' || was === 'done') {
        app.closeSettings()
        return
      }
      if (was.indexOf('link-') === 0) {
        openLegal(was.slice(5), false)
        return
      }
      rows.forEach(function (row) {
        if (was === row.id + '-on') row.set(true)
        else if (was === row.id + '-off') row.set(false)
        else if (was === row.id) row.set(!row.on())
      })
    },
    wheel: function (e) {
      if (state.sub) state.sub.wheel(e)
    },
    key: function (key) {
      if (state.sub) {
        state.sub.key(key)
        return
      }
      if (key === 'Escape' || key === 'Enter') app.closeSettings()
    },
    destroy: function () {},
  }
}

module.exports = { createSettingsScene, layoutSettings, toggles, LINKS }
