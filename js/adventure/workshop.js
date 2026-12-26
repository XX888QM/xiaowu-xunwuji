const draw = require('../draw')
const ui = require('../ui-meta')
const theme = require('../theme')
const { icon } = require('../icons')
const { sfx } = require('../content')
const { encodeHunt, decodeHunt, LETTERS } = require('../game/adventure')
const { ROOMS, MUSIC, ITEMS, TYPES, EPISODES } = require('./episodes')
const { PALETTES } = require('./roomset')
const { scenery } = require('./scenery')
const { NAMES } = require('./hideouts')
const { createStage } = require('./stage')
const { trinket } = require('./toys')
const room = require('../room3d')

function shelf(ctx, platform, board, page) {
  const cw = board.w / 3
  const ch = board.h / 4
  const unit = Math.min(cw, ch)
  const fov = Math.tan(room.FOV * Math.PI / 360)
  const cam = { tx: 0, ty: 0, tz: 0, pitch: 0, yaw: 0, dist: board.h / (2 * unit * fov) }
  const key = ['shelf', page, board.w, board.h].join('|')
  function build(root, k) {
    k.withDetail(0.65, function () {
      for (let i = 0; i < 12; i++) {
        const id = EPISODES[page * 4 + Math.floor(i / 3)].id
        const g = trinket(root, k, id, i % 3)
        g.rotation.set(0.28, -0.36, 0)
        const box = new k.THREE.Box3().setFromObject(g, true)
        const size = box.getSize(new k.THREE.Vector3())
        const center = box.getCenter(new k.THREE.Vector3())
        const scale = Math.min((cw - 18) / (size.x + size.z * fov * board.w / board.h), (ch - 36) / (size.y + size.z * fov)) / unit
        g.scale.setScalar(scale)
        g.position.set((i % 3 - 1) * cw / unit, ((1.5 - Math.floor(i / 3)) * ch + 11) / unit, 0)
        g.position.addScaledVector(center, -scale)
      }
    })
  }
  room.paint(ctx, { platform, board, cam, custom: { key, build }, maxDpr: 2 })
}

function workshop(app, initial) {
  const platform = app.platform
  const hunt = decodeHunt(encodeHunt(initial)) || { room: 0, items: [0, 7, 32], spots: [-1, -1, -1] }
  const state = { open: TYPES.map(() => 0), mask: 0, finish: -1, phase: 0, night: 0 }
  let stage
  let mode = 'edit'
  let index = 0
  let page = 0
  let clock = 0
  let code = ''
  let card
  let error = ''
  let down
  let zones
  let board

  function refresh() {
    stage = createStage(app, hunt, state)
    zones = down = null
  }

  function show(next) {
    if (mode === 'ready') platform.setShare({ title: '小屋寻物记 · 你藏我找', query: '' })
    mode = next
    zones = down = null
    if (mode === 'ready') {
      code = encodeHunt(hunt)
      card = { title: '我在' + ROOMS[hunt.room] + '藏了三件宝贝，你能找齐吗？', query: 'mode=hunt&code=' + code }
      platform.setShare(card)
    }
    if (mode === 'choose') page = Math.floor(hunt.items[index] / 12)
    if (mode === 'input') code = error = ''
  }

  function place(spot) {
    const other = hunt.spots.indexOf(spot)
    if (other === index) return
    if (other >= 0) {
      if (hunt.spots[index] < 0) return app.toastMessage('这里有' + ITEMS[hunt.items[other]] + '了，换个地方吧')
      hunt.spots[other] = hunt.spots[index]
    }
    hunt.spots[index] = spot
    const next = hunt.spots.indexOf(-1)
    if (next >= 0) index = next
    state.open[spot] = 0
    refresh()
    sfx(platform, next < 0 ? 'bonus' : 'ok')
    if (platform.vibrate) platform.vibrate('light')
  }

  function act(key) {
    sfx(platform, 'tap')
    if (key === 'back' || key === 'revise') return mode === 'edit' ? app.openAdventure('book') : show('edit')
    if (key === 'choose' || key === 'ready' || key === 'input') return show(key)
    if (key === 'prev' || key === 'next') {
      const delta = key === 'prev' ? -1 : 1
      if (mode === 'choose') {
        page = (page + 3 + delta) % 3
        zones = down = null
      } else {
        hunt.room = (hunt.room + ROOMS.length + delta) % ROOMS.length
        platform.setBgm(MUSIC[hunt.room])
        refresh()
      }
    } else if (key === 'play') {
      const challenge = decodeHunt(code)
      if (challenge) app.openAdventure('hunt', challenge)
      else error = '这个码没对上，请核对后再试'
    } else if (key === 'share') {
      try { platform.share(card, app.toastMessage) } catch (err) { app.toastMessage('暂时无法分享，可以把藏物码告诉朋友') }
    } else if (key === 'erase') {
      code = code.slice(0, -1)
      error = ''
    } else if (mode === 'input') {
      if (code.length < 7) code += key
      error = ''
    } else if (mode === 'choose') {
      const item = Number(key)
      const other = hunt.items.indexOf(item)
      if (other >= 0 && other !== index) return app.toastMessage('已经选了' + ITEMS[item] + '，挑一件不同的吧')
      hunt.items[index] = item
      refresh()
      show('edit')
    } else {
      index = Number(key)
    }
  }

  function zone(key, x, y, w, h) {
    const box = { x, y, w, h }
    zones[key] = box
    return box
  }

  function pressed(key) { return !!down && down.key === key && !down.drag }
  function button(ctx, key, label, fill, x, y, w, h, disabled) {
    const b = zone(key, x, y, w, h)
    if (disabled) delete zones[key]
    draw.button(ctx, b, label, { fill, pressed: pressed(key), radius: 16, disabled })
  }

  function arrows(ctx, cx, y, width, label) {
    draw.capsule(ctx, { x: cx - width / 2, y: y + 4, w: width, h: 36 }, theme.paper)
    for (const dir of [-1, 1]) {
      const key = dir < 0 ? 'prev' : 'next'
      const x = cx + dir * (width / 2 - 22)
      const b = zone(key, x - 22, y, 44, 44)
      draw.pressable(ctx, b, pressed(key), () => icon(ctx, dir < 0 ? 'chevron-left' : 'chevron-right', x, y + 22, 21, theme.teal, 3))
    }
    ui.label(ctx, label, cx, y + 21, width - 86, 16, theme.teal)
  }

  function edit(ctx, w, x, top, width, bottom, compact) {
    const a = compact ? 46 : 54
    const h = compact ? 50 : 64
    const y = bottom - a - h - (compact ? 54 : 72)
    const slots = y + (compact ? 31 : 42)
    const left = x + 11
    const cw = (width - 38) / 3
    const count = hunt.spots.filter(s => s >= 0).length
    const held = down && down.drag
    const selected = held ? Number(down.key) : index
    const item = ITEMS[hunt.items[selected]]
    button(ctx, 'input', '输藏物码', 'paper', x + width - 84, top + 2, 84, 44)
    arrows(ctx, w / 2, top + 50, 234, ROOMS[hunt.room] + '  ' + (hunt.room + 1) + '/6')
    board = { x: 0, y: top + 95, w, h: y - top - 96 }
    scenery(ctx, board, clock, 0, 0.4)
    stage.draw(ctx, board, clock)
    const hover = held && stage.hit(down.x, down.y)
    const offset = ui.clamp(Math.min(w, board.h) * 0.06, 18, 42)
    stage.points.forEach((p, i) => {
      const who = hunt.spots.indexOf(i)
      const on = i === hover || who === selected
      const r = who < 0 && !on ? 5 : 11
      const cx = who < 0 ? p.x : p.x + (p.x >= w / 2 ? offset : -offset)
      ctx.beginPath()
      ctx.arc(cx, p.y, r, 0, 2 * Math.PI)
      ctx.fillStyle = on ? theme.butter : who >= 0 ? theme.teal : theme.white
      ctx.fill()
      ctx.strokeStyle = on ? '#7B421F' : who >= 0 ? theme.white : theme.teal
      ctx.lineWidth = 2
      ctx.stroke()
      if (who >= 0) ui.label(ctx, String(who + 1), cx, p.y - 1, 18, 14, on ? theme.ink : theme.white)
    })
    draw.card(ctx, x, y, width, bottom - y, 23, theme.paper)
    const hint = count === 3 ? '点空位挪动' + item + '，点编号交换' : '点家具，或把' + item + '拖到藏处'
    ui.label(ctx, hint, w / 2, y + (compact ? 15 : 21), width - 24, compact ? 14 : 16, theme.teal)
    hunt.items.forEach((n, i) => {
      const b = zone(String(i), left + i * (cw + 8), slots, cw, h)
      const cx = b.x + cw / 2
      const spot = hunt.spots[i]
      const on = selected === i
      draw.pressable(ctx, b, pressed(String(i)), () => {
        draw.roundRect(ctx, b.x, b.y, b.w, b.h, 14)
        ctx.fillStyle = on ? theme.teal : spot >= 0 ? theme.mint : '#F1E6D4'
        ctx.fill()
        ui.label(ctx, (i + 1) + '  ' + ITEMS[n], cx, b.y + h / 2 - 10, cw - 6, 16, on ? theme.white : theme.ink)
        ui.label(ctx, spot >= 0 ? NAMES[TYPES[spot]] : '待藏', cx, b.y + h / 2 + 10, cw - 6, 13, on ? '#FFF2AF' : theme.inkSoft)
      })
    })
    const bx = left + (width - 14) * 0.42
    button(ctx, 'choose', '换物品', 'sky', left, bottom - a - 10, bx - left - 9, a)
    button(ctx, 'ready', count === 3 ? '藏好了' : '已藏 ' + count + '/3', 'pop', bx, bottom - a - 10, w - left - bx, a, count < 3)
    if (held) draw.capsule(ctx, { x: ui.clamp(down.x - 37, 2, w - 76), y: ui.clamp(down.y - 51, top, bottom - 34), w: 74, h: 34 }, theme.butter, item, 15)
  }

  function choose(ctx, w, x, top, width, bottom) {
    ui.label(ctx, '挑一件替换「' + ITEMS[hunt.items[index]] + '」', w / 2, top + 67, width, 16, theme.ink)
    draw.card(ctx, x, top + 90, width, bottom - top - 144, 20, theme.paper)
    const b = { x: x + 6, y: top + 96, w: width - 12, h: bottom - top - 156 }
    const cw = b.w / 3
    const ch = b.h / 4
    for (let i = 0; i < 12; i++) {
      const n = page * 12 + i
      const key = String(n)
      const cell = zone(key, b.x + i % 3 * cw, b.y + Math.floor(i / 3) * ch, cw, ch)
      const own = hunt.items.includes(n)
      if (own || pressed(key)) {
        draw.roundRect(ctx, cell.x + 2, cell.y + 2, cw - 4, ch - 4, 12)
        ctx.fillStyle = n === hunt.items[index] ? '#FFE594' : theme.mint
        ctx.fill()
      }
      const line = cell.y + ch
      ui.label(ctx, ITEMS[n], cell.x + cw / 2, line - 16, cw - 10, 15, theme.ink)
      if (i % 3 === 0 && i < 9) {
        draw.roundRect(ctx, b.x + 3, line - 3, b.w - 6, 5, 2)
        ctx.fillStyle = '#E4B57E'
        ctx.fill()
      }
      if (own) icon(ctx, 'check', cell.x + 12, cell.y + 13, 15, theme.teal, 3)
    }
    shelf(ctx, platform, b, page)
    arrows(ctx, w / 2, bottom - 44, 196, '第 ' + (page + 1) + ' / 3 页')
  }

  function ready(ctx, w, x, top, width, bottom) {
    const body = bottom - top - 58
    const height = Math.min(460, body - 8)
    const y = top + 58 + (body - height) / 2
    const art = Math.min(150, height - 264)
    draw.card(ctx, x, y, width, height, 26, theme.paper)
    const cy = y + art / 2 + 9
    ui.menuArt(ctx, app.images, 'relay', w / 2, cy + 2 * Math.sin(clock * 2), art)
    ui.star5(ctx, w / 2 - art * 0.59, cy - 6, 9, theme.butter)
    ui.star5(ctx, w / 2 + art * 0.53, cy - 16, 6, theme.butter)
    const row = y + art + 29
    ui.label(ctx, ROOMS[hunt.room] + '的藏物码', w / 2, row, width - 24, 18, theme.teal)
    ui.label(ctx, code, w / 2, row + 40, width - 32, 36, theme.ink, 'center', 800)
    ui.label(ctx, '朋友在「你藏我找」里输码就能玩', w / 2, row + 78, width - 26, 14, theme.inkSoft)
    const bx = x + 16
    const bw = (width - 40) / 2
    const by = y + height - 128
    button(ctx, 'play', '交给朋友找', 'pop', bx, by, width - 32, 55)
    button(ctx, 'revise', '改藏处', 'paper', bx, by + 64, bw, 48)
    button(ctx, 'share', '分享给朋友', 'teal', bx + bw + 8, by + 64, bw, 48)
  }

  function input(ctx, w, x, top, width, bottom) {
    const ch = Math.min(65, Math.floor((bottom - top - 134) / 6))
    const y = bottom - ch * 6
    const cw = width / 6
    const my = top + 49 + (y - top - 79) / 2
    const size = width / 7
    for (let i = 0; i < 7; i++) {
      const cx = x + (i + 0.5) * size
      const h = Math.min(70, y - top - 90)
      draw.card(ctx, cx - size / 2 + 2, my - h / 2, size - 4, h, 9, i === code.length ? theme.butter : theme.paper)
      ui.label(ctx, code[i] || '', cx, my, size - 8, 25, theme.teal, 'center', 800)
    }
    ui.label(ctx, error || '输入朋友给你的 7 位藏物码', w / 2, y - 16, width, 15, error ? '#8B302A' : theme.ink)
    for (let i = 0; i < LETTERS.length; i++) {
      const letter = LETTERS[i]
      button(ctx, letter, letter, i < 8 ? 'sky' : 'paper', x + i % 6 * cw + 2, y + Math.floor(i / 6) * ch, cw - 4, ch - 4, code.length === 7)
    }
    button(ctx, 'erase', '删除', 'butter', x + cw + 2, y + 5 * ch, cw * 2 - 4, ch - 4, !code)
    button(ctx, 'play', '打开挑战', 'pop', x + cw * 3 + 2, y + 5 * ch, cw * 3 - 4, ch - 4, code.length !== 7)
  }

  function hit(e) {
    if (!zones) return ''
    const key = Object.keys(zones).find(k => draw.hit(e.x, e.y, zones[k]))
    if (key) return key
    if (mode !== 'edit' || !draw.hit(e.x, e.y, board)) return ''
    const spot = stage.hit(e.x, e.y)
    return spot >= 0 ? 'spot' + spot : ''
  }

  function cancel() { down = null }
  platform.setBgm(MUSIC[hunt.room])
  refresh()
  return {
    handlesCancel: true,
    blur: cancel,
    destroy: cancel,
    update(dt) {
      clock += dt
      state.busy = false
      for (let i = 0; i < state.open.length; i++) {
        const p = state.open[i]
        state.open[i] = hunt.spots.includes(i) ? Math.min(1, p + dt * 3.8) : Math.max(0, p - dt * 3.8)
        if (p !== state.open[i]) state.busy = true
      }
    },
    draw(ctx) {
      const { width: w, height: h, safe } = platform
      const width = Math.min(w - 20, 484)
      const x = (w - width) / 2
      const top = safe.top + 4
      const bottom = h - Math.max(8, safe.bottom) - 10
      const colors = PALETTES[hunt.room]
      const title = { edit: '你藏我找', choose: '换物品', ready: '藏好啦！', input: '输藏物码' }
      zones = {}
      if (mode === 'edit' || mode === 'ready') draw.drawSky(ctx, w, h, [theme.paper, colors.sky, colors.ground])
      else ui.backdrop(platform, ctx, w, h)
      const back = zone('back', x, top, 48, 48)
      ui.pageHeader(ctx, back, w, title[mode], pressed('back'))
      if (mode === 'input') input(ctx, w, x, top, width, bottom)
      else if (mode === 'choose') choose(ctx, w, x, top, width, bottom)
      else if (mode === 'ready') ready(ctx, w, x, top, width, bottom)
      else edit(ctx, w, x, top, width, bottom, bottom - top < 555)
    },
    pointer(e) {
      if (!zones) return
      if (e.type === 'down' && !down) {
        const key = hit(e)
        if (key) down = { id: e.id, key, x: e.x, y: e.y }
        return
      }
      if (!down || e.id !== down.id) return
      if (e.type === 'cancel') return cancel()
      if (e.type === 'move' && mode === 'edit' && /^[012]$/.test(down.key)) {
        if (Math.hypot(down.x - e.x, down.y - e.y) > 10) down.drag = true
        if (down.drag) { down.x = e.x; down.y = e.y }
      }
      if (e.type !== 'up') return
      const was = down
      cancel()
      const key = hit(e)
      if (was.drag) {
        if (key.startsWith('spot')) {
          index = Number(was.key)
          place(Number(key.slice(4)))
        }
      } else if (was.key === key) {
        if (key.startsWith('spot')) place(Number(key.slice(4)))
        else act(key)
      }
    },
    key(key) {
      if (key === 'Escape') act('back')
      else if (mode === 'input') {
        if (key === 'Backspace') act('erase')
        else if (key === 'Enter' && code.length === 7) act('play')
        else if (key.length === 1 && LETTERS.includes(key.toUpperCase())) act(key.toUpperCase())
      } else if (mode === 'edit' || mode === 'choose') {
        if (key === 'ArrowLeft') act('prev')
        if (key === 'ArrowRight') act('next')
      }
    },
  }
}

module.exports = { workshop }
