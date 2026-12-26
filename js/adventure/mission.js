const ui = require('../ui-meta')
const draw = require('../draw')
const theme = require('../theme')
const { icon } = require('../icons')
const { sfx } = require('../content')
const { paintAmbience } = require('../scenes/ambience')
const { COSTS } = require('../game/adventure')
const { MUSIC, ITEMS, ROOMS, EPISODES } = require('./episodes')
const { PALETTES } = require('./roomset')
const { OUTFITS } = require('./actors')
const { createStage } = require('./stage')
const { puzzle } = require('./puzzle')
const { layout, panel } = require('./panel')
const { scenery } = require('./scenery')

function mission(app, spec, index) {
  const p = app.platform
  const colors = PALETTES[spec.room]
  const hunt = !spec.id
  const data = app.adventure.load()
  const receipt = { first: !data.done.includes(index), elapsed: 0 }
  let sealed = hunt
  let clock = 0
  let down, box, zones, confetti
  const play = id => sfx(p, id)
  const q = puzzle(spec, data.paws.includes(index), play, win)
  const s = q.s
  const stage = createStage(app, spec, s)
  p.setBgm(MUSIC[spec.room])

  function win(paw) {
    if (spec.gift) {
      const now = app.adventure.complete(index, paw)
      const unlock = COSTS.findIndex(n => n > data.paws.length && n <= now.paws.length)
      receipt.paws = now.paws.length
      receipt.unlock = OUTFITS[unlock]
    }
    confetti = ui.makeConfetti(44, p.width, p.height)
    if (p.vibrate) p.vibrate('success')
  }

  function back() {
    play('tap')
    app.openAdventure('book', index)
  }

  function act(key) {
    if (key === 'back') return back()
    if (key === 'begin') { sealed = false; play('open'); return }
    if (sealed) return
    if (key === 'next') {
      if (hunt) return app.openAdventure('workshop')
      if (spec.day || index === EPISODES.length - 1) return app.openAdventure('book')
      return app.openAdventure('story', index + 1)
    }
    if (key === 'retry') return app.openAdventure(hunt ? 'hunt' : 'season', spec)
    if (key === 'display') {
      const after = app.adventure.place(index)
      if (after.display !== index) return app.toastMessage('还没保存好，请再试一次')
      return app.openDecor()
    }
    if (key === 'extra') {
      if (s.paw) return app.openAdventure('pet')
      s.extra = true
      s.finish = -1
      s.phase = 0
      s.focus = -1
      s.dark = false
      confetti = null
      return q.hint(-1, false)
    }
    if (key === 'cat') {
      s.glimpse = 2.2
      q.tell('喵！闪光的地方藏着宝贝', 2.2)
      play('bonus')
      return
    }
    if (key === 'light') return q.light()
    if (key === 'hint' || key === 'dog') return q.hint(s.focus, true)
    if (key === 'paw') return q.hint(-1, s.focus === -1)
    if (key === 'repeat') {
      s.phase = s.count = 0
      s.melody = spec.pattern.length * 0.6 + 0.3
      return
    }
    if (key === 'go') {
      if (spec.action === 'hold') return q.tell('按住不松手，等能量条蓄满')
      if (spec.action === 'spin') play('tick')
      return q.advance(spec.action === 'spin' ? 1 / 3 : 1)
    }
    if (key.startsWith('piece')) {
      const i = Number(key.slice(5))
      if (s.mask === 7 && spec.pattern && !s.extra) q.advance(i)
      else q.hint(i, s.focus === i && s.life > 0)
    }
    if (key.startsWith('slot')) q.open(Number(key.slice(4)))
  }

  function target(x, y) {
    if (!zones) return ''
    for (const key of Object.keys(zones)) if (draw.hit(x, y, zones[key])) return key
    if (sealed || s.finish >= 0 || s.flight || !draw.hit(x, y, box.board) || !stage.center) return ''
    const slot = stage.hit(x, y)
    if (s.mask === 7 && !s.extra && !spec.pattern) {
      const distance = point => Math.hypot(x - point.x, y - point.y)
      const d = distance(stage.center)
      const other = stage.points[slot]
      if (d <= stage.radius && (!other || (d < distance(other) && (!other.item || d < distance(other.item))))) return 'go'
    }
    if (slot >= 0) return 'slot' + slot
    if (s.mask === 7 && !s.extra) return ''
    if (stage.cat && Math.hypot(x - stage.cat.x, y - stage.cat.y) < 20) return 'cat'
    if (Math.hypot(x - stage.dog.x, y - stage.dog.y) < 32) return 'dog'
    return ''
  }

  function update(dt, activeDt) {
    clock += dt
    if (sealed) return
    if (s.glimpse > 0) s.glimpse -= dt
    if (s.finish < 0) receipt.elapsed += activeDt == null ? dt : activeDt
    if (down && down.key === 'go' && spec.action === 'hold' && !down.leave && s.finish < 0) {
      const before = Math.floor(s.phase * 4)
      q.advance(dt * 0.91)
      if (Math.floor(s.phase * 4) > before && s.finish < 0) play('tick')
    }
    q.step(dt, down && down.drag ? down.slot : -1)
    if (confetti) ui.stepConfetti(confetti, dt, p.width, p.height, false)
  }

  function cancel() {
    if (down && down.drag && !down.collect) s.active = down.previous
    down = null
  }

  function pointer(e) {
    if (e.type === 'down' && !down) {
      const key = target(e.x, e.y)
      if (!key) return
      const slot = key.startsWith('slot') ? Number(key.slice(4)) : -1
      down = { id: e.id, key, slot, x: e.x, y: e.y, previous: s.active,
        collect: slot >= 0 && s.active === slot && s.open[slot] >= 0.94 && s.tried[slot] }
      return
    }
    if (!down || down.id !== e.id) return
    if (e.type === 'cancel') return cancel()
    const dx = e.x - down.x
    const dy = e.y - down.y
    const far = Math.hypot(dx, dy)
    if (e.type === 'move') {
      if (down.slot >= 0 && far > 9) {
        down.drag = true
        if (!down.collect) q.open(down.slot, far / 58)
      } else if (down.key === 'go' && spec.action === 'spin') {
        const a = Math.atan2(e.y - stage.center.y, e.x - stage.center.x)
        if (down.angle != null) {
          const d = a - down.angle
          const amount = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / (Math.PI * 1.62)
          if (amount < 0.25) q.advance(amount)
        }
        down.angle = a
      } else if (down.key === 'go' && spec.action === 'hold') down.leave = target(e.x, e.y) !== 'go'
      return
    }
    if (e.type !== 'up') return
    const press = down
    down = null
    if (press.key === 'go' && s.finish >= 0) return
    if (press.drag) {
      if (!press.collect && far < 18) { s.active = press.previous; return }
      if (press.collect && !draw.hit(e.x, e.y, box.board)) return
      return q.open(press.slot)
    }
    if (press.key === 'go' && far > 14) {
      if ({ down: dy > 20, up: dy < -20, right: dx > 20 }[spec.action]) return q.advance(1)
      return
    }
    if ((press.key === 'cat' && far < 16) || target(e.x, e.y) === press.key) act(press.key)
  }

  function marker(ctx, point, r, color) {
    const pulse = 0.5 + 0.5 * Math.sin(clock * 5)
    ctx.beginPath()
    ctx.arc(point.x, point.y, r + 4 * pulse, 0, Math.PI * 2)
    ctx.lineWidth = 5
    ctx.strokeStyle = '#FFFDF0'
    ctx.stroke()
    ctx.lineWidth = 2.8
    ctx.strokeStyle = color
    ctx.stroke()
    ui.star5(ctx, point.x + r * 0.77, point.y - r * 0.85 - pulse * 4, 6, theme.butter)
  }

  function sceneMarks(ctx) {
    if (!stage.center) return
    const ready = s.mask === 7 && !s.extra
    if (s.flash > 0) ui.burst(ctx, stage.center.x, stage.center.y, 1 - s.flash / 0.55, 32)
    if (s.finish >= 0 || s.flight) return
    if (ready && !spec.pattern) marker(ctx, stage.center, stage.radius, '#E78624')
    const first = index === 0 && !data.done.includes(0) && !s.moves && s.active < 0 && s.focus === 0
    const look = s.look == null && first ? 0 : s.look
    for (let i = 0; i < stage.points.length; i++) {
      const point = stage.points[i]
      const part = spec.spots.indexOf(i)
      const found = part >= 0 && s.mask & (1 << part)
      const active = i === s.active && s.open[i] > 0.9
      const available = part >= 0 ? !found : spec.paw === i && !s.paw
      if (active && available) marker(ctx, point.item || point, 19, '#18A68C')
      else if (i === look || (s.glimpse > 0 && available)) marker(ctx, point, 23, '#EF8525')
      else if (s.tried[i] && !available && !ready) {
        draw.capsule(ctx, { x: point.x - 9, y: point.y - 9, w: 18, h: 18 }, found || spec.paw === i ? theme.mint : theme.paper)
        icon(ctx, 'check', point.x, point.y, 13, theme.teal, 2.8)
      }
    }
    if (s.idle > 12 && !ready && stage.dog) marker(ctx, stage.dog, 24, theme.teal)
  }

  function paint(ctx) {
    const { width: w, height: h, safe } = p
    const b = box = layout(w, h, safe)
    const press = down && down.key
    const done = s.finish >= 0
    zones = { back: b.back }
    draw.drawSky(ctx, w, h, [colors.sky, colors.ground, '#FFF5DC'])
    if (s.night) {
      ctx.save()
      ctx.globalAlpha *= 0.92 * s.night
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#223258')
      sky.addColorStop(1, '#9D86BB')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)
      ctx.restore()
    }
    const title = spec.title || '你藏我找'
    const board = b.board
    paintAmbience(ctx, board, MUSIC[spec.room], clock, 0, false)
    scenery(ctx, board, clock, s.night, 0.403)
    if (!sealed) stage.draw(ctx, board, clock)
    if (sealed) {
      const size = Math.min(board.h * 0.62, w * 0.5)
      ui.menuArt(ctx, app.images, 'stamp-' + MUSIC[spec.room], w / 2, board.y + board.h * 0.45, size)
      ui.label(ctx, ROOMS[spec.room], w / 2, board.y + board.h * 0.84, w - 42, 22, theme.teal)
      const r = b.panel
      draw.card(ctx, r.x, r.y, r.w, r.h, 20, theme.paper)
      ui.label(ctx, '朋友藏了三件宝贝', w / 2, r.y + r.h * 0.17, r.w - 34, 19, theme.teal)
      ui.label(ctx, spec.items.map(i => ITEMS[i]).join('   ·   '), w / 2, r.y + r.h * 0.42, r.w - 20, 16, theme.ink)
      zones.begin = b.next
      draw.button(ctx, b.next, '开始找', { fill: 'pop', pressed: press === 'begin' })
    } else {
      sceneMarks(ctx)
      panel(ctx, b, s, spec, app, press, zones, receipt)
    }

    const y = b.top + 23
    const ink = s.night > 0.45 ? '#FFFBEB' : '#433444'
    draw.pressable(ctx, b.back, press === 'back', () => {
      draw.capsule(ctx, { x: b.pad + 2, y: y - 20, w: 40, h: 40 }, theme.paper)
      icon(ctx, 'chevron-left', b.pad + 21, y, 24, theme.ink, 2.8)
    })
    ui.label(ctx, title, w / 2 - 6, y, b.width - 128, 22, ink, 'center', 800)
    if (!sealed && !done) {
      zones.light = b.light
      draw.button(ctx, b.light, s.dark ? '白天' : '夜晚', { fill: s.dark ? 'butter' : 'sky', pressed: press === 'light' })
    }
    const text = sealed ? '把手机交给朋友，藏处已合上' :
      done ? spec.end || '找到啦，轮到你来藏！' :
      s.life > 0 ? s.note : s.extra ? '金爪印就在剩下的藏处里' :
      s.mask === 7 ? spec.pattern ? spec.cue : spec.id === 'cake' ? '关上灯，给小企鹅一个惊喜吧！' : '拼好啦！让' + (spec.gift || '它') + '动起来吧' :
      s.idle > 12 ? '没头绪？点侦探小狗，它会帮你' :
      spec.remix && !s.moves ? '宝贝换了藏处，再来找一次吧！' :
      !s.moves ? spec.line || '翻翻家具，摸摸软垫，找齐三件宝贝' :
      stage.cat && s.idle > 4 ? '抓住跑来跑去的小猫，听它说个秘密' : '点开家具，再点宝贝把它收好'
    draw.capsule(ctx, b.speech, '#FFFAEC')
    ui.label(ctx, text, w / 2, b.speech.y + b.speech.h / 2, b.width - 26, b.compact ? 14 : 16, theme.ink)
    if (confetti && s.finish < 7) ui.drawConfetti(ctx, confetti)
  }

  return {
    draw: paint, update, pointer, handlesCancel: true, blur: cancel, destroy: cancel,
    key(key) { if (key === 'Escape') back() },
  }
}

module.exports = { mission }
