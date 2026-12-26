const ui = require('../ui-meta')
const draw = require('../draw')
const theme = require('../theme')
const { icon } = require('../icons')
const { sfx } = require('../content')
const room = require('../room3d')
const { paintAmbience } = require('../scenes/ambience')
const { EPISODES, MUSIC, ROOMS, seasonal, illustration } = require('./episodes')
const { PALETTES } = require('./roomset')
const { actor } = require('./actors')
const { toy } = require('./toys')
const { scenery } = require('./scenery')

function layoutBook(w, h, safe) {
  const top = safe.top + 4
  const bottom = h - Math.max(12, safe.bottom) - 9
  const space = bottom - top
  const small = space < 570
  const x = Math.max(14, (w - 500) / 2)
  const width = w - x * 2
  const back = { x, y: top, w: 46, h: 46 }
  const list = { x: w - x - 66, y: top, w: 66, h: 46 }
  const gap = small ? 8 : 14
  const rowH = small ? 46 : 59
  const half = (width - gap) / 2
  const workshop = { x, y: bottom - rowH, w: half, h: rowH }
  const pet = { ...workshop, x: w - x - half }
  const start = { x, y: workshop.y - gap - rowH, w: width, h: rowH }
  const nameY = start.y - (small ? 51 : 70)
  const prev = { x, y: nameY - 22, w: 46, h: 46 }
  const next = { ...prev, x: w - x - 46 }
  const season = { x: w / 2 - 90, y: top + 49, w: 180, h: 44 }
  const board = { x: 0, y: top + 81, w, h: nameY - top - 117 }
  const grid = EPISODES.map((_, i) => {
    const step = (space - 76) / 6
    return { x: x + (i % 2) * (half + gap), y: top + 63 + Math.floor(i / 2) * step, w: half, h: step - 6 }
  })
  return { x, small, top, back, prev, next, list, board, start, nameY, season, workshop, pet, grid }
}

function display(root, k, episode, outfit) {
  const color = PALETTES[episode.room]
  const bowl = k.group(root)
  const shape = { scale: [1, 1, 0.76], seg: 44 }
  k.cyl(bowl, [1.51, 1.66, 0.16], [0, -0.275, 0], color.accent, shape)
  k.cyl(bowl, [1.665, 1.65, 0.094], [0, -0.115, 0], color.trim, shape)
  k.cyl(bowl, [1.59, 1.59, 0.036], [0, -0.025, 0], color.soft, shape)
  for (let i = 0; i < 18; i++) {
    const r = Math.PI * i / 17
    k.sphere(bowl, 0.038, [Math.cos(r) * 1.591, -0.186, Math.sin(r) * 1.217], '#FFE491', { seg: 8 })
  }
  const main = toy(bowl, k, episode.id)
  main.root.position.set(0, 0.015, 0.25)
  main.root.scale.setScalar(1.11)
  const guest = actor(bowl, k, episode.guest)
  const pup = actor(bowl, k, 'dog', outfit)
  guest.root.position.set(-1.03, 0.013, -0.015)
  guest.root.rotation.y = 0.38
  pup.root.position.set(1.03, 0.013, -0.12)
  pup.root.rotation.y = -0.31
  for (const s of [-1, 1]) {
    const spray = k.group(bowl, [s * 0.88, 0, -0.77])
    for (let j = 0; j < 3; j++) {
      const angle = (j - 1) * 0.223
      const balloon = k.group(spray, [0, 0, 0.05 * j])
      balloon.rotation.z = angle
      const y = 1.01 + (j === 1 ? 0.29 : j * 0.04)
      k.cyl(balloon, [0.008, 0.007, y], [0, 0, 0], '#FFFAEA', { seg: 6, outline: false, cast: false })
      k.sphere(balloon, 0.185, [0, y, 0], ['#FF758B', '#FFD656', '#56D9CB'][j], { scale: [1, 1.22, 1], seg: 15 })
      k.sphere(balloon, 0.036, [-0.066, y + 0.082, 0.153], '#FFF7E4', { outline: false, cast: false, seg: 8 })
    }
  }
  return t => {
    guest.pose(t, 'idle')
    pup.pose(t + 1.3, 'idle')
    main.pose(t, 7, episode.id === 'rocket' || episode.id === 'balloon' ? -1 : t + 3, 0)
  }
}

function book(app, focus) {
  const data = app.adventure.load()
  const p = app.platform
  let current = Number.isInteger(focus) && EPISODES[focus] ? focus : Math.max(0, EPISODES.findIndex((_, i) => !data.done.includes(i)))
  let down, box, custom
  let clock = 0, age = 0, swipe = 0
  let list = false
  let event = seasonal()
  const cam = room.makeCamera()

  function select(index) {
    current = (index + EPISODES.length) % EPISODES.length
    age = 0
    swipe = 0
    list = false
    const e = EPISODES[current]
    p.setBgm(MUSIC[e.room])
    custom = { key: 'book-' + current, live: true, build: (root, k) => k.withDetail(0.83, () => display(root, k, e, data.outfit)) }
  }
  select(current)

  function action(id) {
    sfx(p, 'tap')
    if (id === 'back') {
      if (list) list = false
      else app.openHome()
    } else if (id === 'list') list = !list
    else if (id === 'workshop' || id === 'pet') app.openAdventure(id)
    else if (id === 'prev' || id === 'next') select(current + (id === 'next' ? 1 : -1))
    else if (id === 'season') app.openAdventure('season', event)
    else if (id === 'place') {
      const index = data.display === current ? -1 : current
      const after = app.adventure.place(index)
      if (after.display === index) app.openDecor()
      else app.toastMessage('摆件没有换好，请再试一下')
    } else if (id === 'start' || id === 'board') app.openAdventure(data.done.includes(current) ? 'remix' : 'story', current)
    else if (typeof id === 'number') select(id)
  }

  function target(x, y) {
    if (draw.hit(x, y, box.back)) return 'back'
    if (list) return box.grid.findIndex(b => draw.hit(x, y, b))
    for (const key of ['list', 'prev', 'next', 'start', 'workshop', 'pet', 'season', 'place', 'board']) {
      if (draw.hit(x, y, box[key])) return key
    }
    return null
  }

  function drawList(ctx, b) {
    b.grid.forEach((r, i) => {
      const x = r.x + 8
      const y = r.y + r.h / 2
      const e = EPISODES[i]
      const chosen = current === i
      draw.pressable(ctx, r, down && down.key === i, () => {
        draw.roundRect(ctx, r.x, r.y, r.w, r.h, 14)
        ctx.fillStyle = chosen ? theme.teal : '#FFFAEF'
        ctx.fill()
        const sz = Math.min(r.h - 10, r.w * 0.245, 58)
        if (!illustration(ctx, app.images, 36 + i, x + sz / 2, y, sz)) ui.menuArt(ctx, app.images, 'stamp-' + MUSIC[e.room], x + sz / 2, y, sz)
        const left = x + sz + 5
        const width = r.x + r.w - left - 6
        const state = data.paws.includes(i) ? '已得爪印' : data.done.includes(i) ? '已完成' : ''
        ui.label(ctx, (i + 1) + '  ' + state, left, y - 11, width, 12, chosen ? '#FFF1A2' : theme.teal, 'left')
        ui.label(ctx, e.title, left, y + 9, width, 16, chosen ? theme.white : theme.ink, 'left', 800)
      })
    })
  }

  function paint(ctx) {
    const { width: w, height: h, safe } = p
    const b = box = layoutBook(w, h, safe)
    const e = EPISODES[current]
    const colors = PALETTES[e.room]
    const done = data.done.includes(current)
    const press = down && down.key
    draw.drawSky(ctx, w, h, [colors.sky, colors.ground, '#FFF5D9'])
    if (list) {
      ui.pageHeader(ctx, b.back, w, '故事目录', press === 'back')
      drawList(ctx, b)
      return
    }
    const board = b.board
    ui.cloud(ctx, w * 0.04 + 12 * Math.sin(clock * 0.33), board.y + board.h * 0.32, 26)
    ui.cloud(ctx, w * 0.96 + 8 * Math.cos(clock * 0.36), board.y + board.h * 0.18, 19)
    paintAmbience(ctx, board, MUSIC[e.room], clock, swipe, false)
    scenery(ctx, board, clock, 0, 0.33)
    cam.tx = 0
    cam.ty = 0.53
    cam.tz = 0
    cam.pitch = 0.36
    cam.yaw = 0.12 + 0.136 * Math.sin(clock * 0.64) - swipe
    cam.dist = Math.max(3.65 * board.h / board.w, 2.48) / (2 * Math.tan(room.FOV * Math.PI / 360)) * (1 + 0.095 * Math.exp(-8 * age))
    room.paint(ctx, { platform: p, cam, board, clock, custom, maxDpr: 2, renderEvery: down || age < 0.45 ? 1 : 2 })
    ui.pageHeader(ctx, b.back, w, '小屋奇遇', press === 'back')
    draw.button(ctx, b.list, '目录', { fill: 'paper', pressed: press === 'list' })
    draw.pressable(ctx, b.season, press === 'season', () => {
      const mid = b.season.y + 22
      draw.capsule(ctx, { x: w / 2 - 84, y: mid - 16, w: 168, h: 32 }, '#FFF9E8')
      icon(ctx, ['trees', 'waves', 'trees', 'snowflake'][event.season], w / 2 - 66, mid, 17, theme.teal)
      ui.label(ctx, event.title + ' · 今日限定', w / 2 + 2, mid, 119, 13, theme.teal)
      icon(ctx, 'chevron-right', w / 2 + 71, mid, 15, theme.teal)
    })
    const cardTop = b.nameY - (b.small ? 41 : 55)
    draw.card(ctx, b.x - 5, cardTop, w - 2 * b.x + 10, b.workshop.y + b.workshop.h - cardTop + 9, 25, theme.paper)
    const cy = b.nameY
    for (const id of ['prev', 'next']) {
      const a = b[id]
      draw.pressable(ctx, a, press === id, () => {
        draw.capsule(ctx, { x: a.x + 4, y: a.y + 4, w: 38, h: 38 }, '#F5E9D6')
        icon(ctx, id === 'prev' ? 'chevron-left' : 'chevron-right', a.x + 23, a.y + 23, 22, theme.ink)
      })
    }
    const short = b.small
    const width = b.start.w - 94
    const status = data.paws.includes(current) ? ' · 已得爪印' : done ? ' · 已完成' : ''
    ui.label(ctx, (current + 1) + ' / 12   ' + ROOMS[e.room] + status, w / 2, cy - (short ? 22 : 29), width, 14, theme.teal)
    ui.label(ctx, e.title, w / 2, cy, width, short ? 21 : 26, theme.ink, 'center', 800)
    ui.label(ctx, e.line, w / 2, cy + (short ? 25 : 32), b.start.w - 14, short ? 13 : 15, theme.inkSoft)
    const play = b.start
    if (done) {
      play.w = (play.w - 8) / 2
      b.place = { ...play, x: play.x + play.w + 8 }
      draw.button(ctx, b.place, data.display === current ? '收起摆件' : '摆进小屋', { fill: 'butter', pressed: press === 'place' })
    }
    draw.button(ctx, play, done ? '换藏处重玩' : '走进故事', { fill: 'pop', pressed: press === 'start' })
    for (const id of ['workshop', 'pet']) {
      const a = b[id]
      const x = a.x + a.w / 2
      draw.pressable(ctx, a, press === id, () => {
        const pet = id === 'pet'
        draw.button(ctx, a, '', { fill: pet ? 'sky' : 'moss' })
        const y = a.y + a.h / 2 - 2
        const size = Math.min(a.w * 0.29, a.h - 4)
        ui.menuArt(ctx, app.images, pet ? 'scout' : 'compass', x - a.w * 0.29, y, size)
        ui.label(ctx, pet ? '侦探小狗' : '你藏我找', x + a.w * 0.12, y, a.w * 0.59, 18, theme.teal, 'center', 800)
      })
    }
  }

  function cancel() { down = null }
  return {
    update(dt) {
      const before = clock
      clock += dt
      age += dt
      if (Math.floor(before) !== Math.floor(clock)) event = seasonal()
      if (!down) swipe *= Math.exp(-dt * 12)
    },
    draw: paint,
    pointer(e) {
      if (!box) return
      if (e.type === 'down' && !down) down = { id: e.id, key: target(e.x, e.y), x: e.x, y: e.y }
      if (!down || e.id !== down.id) return
      const dx = e.x - down.x
      if (e.type === 'move' && down.key === 'board') swipe = ui.clamp(dx / p.width, -0.7, 0.7)
      if (e.type === 'cancel') return cancel()
      if (e.type !== 'up') return
      const key = down.key
      cancel()
      if (key === 'board' && Math.abs(dx) > 34) action(dx < 0 ? 'next' : 'prev')
      else if (key != null && key !== -1 && key === target(e.x, e.y)) action(key)
    },
    key(key) {
      if (key === 'Escape') action('back')
      if (list) return
      if (key === 'Enter') action('start')
      if (key === 'ArrowRight') action('next')
      if (key === 'ArrowLeft') action('prev')
    },
    handlesCancel: true, blur: cancel, destroy: cancel,
  }
}

module.exports = { book, layoutBook }
