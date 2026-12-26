const draw = require('../draw')
const ui = require('../ui-meta')
const theme = require('../theme')
const { icon } = require('../icons')
const room = require('../room3d')
const { THREE } = require('../world/kit')
const { fitDist } = require('../world/view')
const { sfx } = require('../content')
const { COSTS } = require('../game/adventure')
const { OUTFITS, actor } = require('./actors')
const { scenery } = require('./scenery')

const GEAR = ['magnifier', 'strawberry', 'anchor', 'mushroom', 'nightcap', 'crown']
const SYMBOL = ['search', 'cake-slice', 'waves', 'trees', 'sparkles', 'trophy']
const PLAY = [
  ['pet', '摸摸头', 'glove', 'sky', 1.18],
  ['eat', '喂饼干', 'bowl', 'butter', 1.65],
  ['fetch', '抛皮球', 'ball', 'pop', 2.32],
]
const BALL = [0.97, 0.119, 0.8]
const SNACK = [-0.96, 0.173, 0.8]
const SKY = ['#A4E3EF', '#DCFAEA', '#FFE5B7']
const { clamp } = ui

function buddy(bond) {
  return bond >= 12 ? '神探搭档' : bond >= 6 ? '好朋友' : bond >= 2 ? '小伙伴' : '初相识'
}

function layoutPuppy(w, h, safe) {
  const pad = Math.max(9, (w - 510) / 2)
  const top = safe.top + 4
  const bottom = h - Math.max(10, safe.bottom) - 8
  const short = bottom - top < 545
  const back = { x: pad, y: top, w: 48, h: 48 }
  const panel = { x: pad, y: bottom - (short ? 142 : 178), w: w - 2 * pad, h: short ? 142 : 178 }
  const row = short ? 46 : 56
  const actionW = (panel.w - 16) / 3
  const actions = PLAY.map(([id], i) => ({
    id, x: pad + i * (actionW + 8), y: panel.y - row - (short ? 9 : 15), w: actionW, h: row,
  }))
  const slot = (panel.w - 20) / GEAR.length
  const outfits = GEAR.map((_, i) => ({
    id: i, x: pad + 10 + i * slot, y: panel.y + (short ? 33 : 43), w: slot, h: short ? 48 : 59,
  }))
  const wearW = Math.min(148, panel.w * 0.39)
  const wear = { x: w - pad - 12 - wearW, y: bottom - row - 8, w: wearW, h: row }
  const board = { x: 0, y: top + 48, w, h: actions[0].y - top - 79 }
  return { back, board, panel, short, actions, outfits, wear }
}

function kennel(root, k) {
  const { box, cyl, sphere, torus, pal, group } = k
  const cream = '#FFF2D1'
  const jade = '#1DAFA3'
  const coral = '#FF735E'
  cyl(root, [1.65, 1.73, 0.14], [0, -0.24, 0], '#D38145', { scale: [1, 1, 0.86], seg: 48 })
  cyl(root, [1.74, 1.74, 0.085], [0, -0.1, 0], cream, { scale: [1, 1, 0.86], seg: 48 })
  k.plane(root, [3.24, 2.64], [0, -0.015, 0], '#9BDFCB', { round: true, outline: false, thick: 0.015 })
  k.plane(root, [2.05, 1.62], [0, 0, 0.31], '#FFF2AC', { round: true, outline: false })
  k.plane(root, [1.85, 1.44], [0, 0.012, 0.31], '#FFCCA2', { round: true, outline: false })
  const hut = group(root, [-0.78, 0, -0.62], 0.26)
  k.extrude(hut, [[-0.56, 0], [0.56, 0], [0.56, 0.84], [0, 1.26], [-0.56, 0.84]], 0.79, [0, 0, -0.395], '#FFBE69')
  for (const s of [-1, 1]) {
    box(hut, [0.92, 0.14, 1.02], [s * 0.34, 1.055, 0], coral, { center: true, rot: [0, 0, -s * 0.64], r: 0.06 })
    box(hut, [0.89, 0.079, 0.055], [s * 0.34, 1.055, 0.498], '#FFB790', { center: true, rot: [0, 0, -s * 0.64] })
  }
  for (const [r, z, color] of [[0.367, 0.42, cream], [0.296, 0.443, '#794743']]) {
    box(hut, [2 * r, 0.35, 0.023], [0, 0, z], color, { r: 0, outline: false })
    cyl(hut, [r, r, 0.022], [0, 0.35, z], color, { rot: [Math.PI / 2, 0, 0], center: true, outline: false })
  }
  sphere(hut, 0.29, [0, 0.046, 0.465], '#F57576', { scale: [1, 0.3, 0.62], seg: 14 })
  function bone(parent, color) {
    box(parent, [0.28, 0.072, 0.045], [0, -0.036, 0], color, { outline: false, cast: false })
    for (const x of [-0.135, 0.135]) {
      for (const y of [-0.039, 0.039]) sphere(parent, 0.055, [x, y, 0], color, { seg: 8, outline: false, cast: false, scale: [1, 1, 0.61] })
    }
  }
  bone(group(hut, [0, 0.91, 0.44]), cream)
  const shelf = group(root, [0.92, 0, -0.68], -0.32)
  box(shelf, [0.89, 0.08, 0.5], [0, 0.34, 0], '#EFB772')
  for (const s of [-1, 1]) box(shelf, [0.09, 0.34, 0.44], [s * 0.37, 0, 0], '#EFB772')
  k.books(shelf, [-0.32, 0, 0.013], 9)
  k.plant(shelf, [0.155, 0.42, 0], 0.83, { pot: '#FF9570' })
  for (let i = 0; i < 2; i++) box(shelf, [0.185, 0.185, 0.185], [-0.205, 0.42 + i * 0.185, 0], i ? pal.lilac : pal.butter, { r: 0.034, rot: i * 0.32 })
  const bowl = group(root, [SNACK[0], 0, SNACK[2]])
  cyl(bowl, [0.255, 0.203, 0.138], [0, 0, 0], jade)
  torus(bowl, 0.204, 0.025, [0, 0.138, 0], cream, { rot: [Math.PI / 2, 0, 0] })
  cyl(bowl, [0.19, 0.19, 0.005], [0, 0.135, 0], '#843F28')
  const cookie = group(root, SNACK)
  bone(cookie, '#FFCE76')
  const ball = group(root, BALL)
  sphere(ball, BALL[1], [0, 0, 0], coral, { cast: false, seg: 18 })
  torus(ball, 0.111, 0.016, [0, 0, 0], cream, { rot: [1.22, 0, -0.26], cast: false, outline: false })
  sphere(ball, 0.033, [0, 0, 0.095], pal.butter, { cast: false, seg: 9 })
  return { ball, cookie }
}

function smooth(t) {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}

function puppy(app) {
  const platform = app.platform
  const images = app.images || {}
  const cam = room.makeCamera()
  let data = app.adventure.load()
  let outfit = data.outfit
  let clock = 0
  let down, layout, action, targets, carry
  let side = 1
  let note = ''
  let until = 0

  function build(root, kit) {
    const { ball, cookie } = kennel(root, kit)
    const dog = actor(root, kit, 'dog', outfit)
    dog.root.scale.setScalar(1.37)
    const mouth = new THREE.Vector3()
    return function (t) {
      const verb = action && action.id
      const u = action ? Math.min(1, (t - action.at) / action.duration) : 0
      let pose = verb || 'idle'
      let phase = u
      let x = 0
      let yaw = 0
      if (verb === 'fetch') {
        x = side * 0.85 * (smooth((u - 0.05) / 0.36) - smooth((u - 0.54) / 0.3))
        yaw = side * (smooth(u / 0.14) - 2 * smooth((u - 0.42) / 0.17) + smooth((u - 0.74) / 0.14)) * 1.23
        phase = clamp((u - 0.24) / 0.28, 0, 1)
        pose = phase > 0 && phase < 1 ? 'fetch' : u > 0.05 && u < 0.84 ? 'run' : 'idle'
        if (pose === 'run') {
          phase = u < 0.24 ? smooth((u - 0.05) / 0.04) * (1 - smooth((u - 0.19) / 0.05)) :
            smooth((u - 0.52) / 0.05) * (1 - smooth((u - 0.79) / 0.05))
        }
      } else if (verb === 'eat') yaw = -0.53 * Math.sin(Math.PI * u)
      else if (verb === 'pet') {
        phase = action.stroke + (1 - action.stroke) * u
        yaw = action.turn * (1 - smooth(u * 4))
      }
      if (down && down.id === 'pet' && !action) {
        pose = 'pet'
        const elapsed = clock - down.at
        phase = down.stroke = smooth(elapsed * 7) * (0.28 + 0.13 * Math.sin(elapsed * 8))
        yaw = down.turn = clamp((down.x - down.startX) * 0.008, -0.42, 0.42)
      }
      dog.root.position.set(x, 0.024, 0.25)
      dog.root.rotation.y = yaw
      dog.pose(t, pose, phase)
      cookie.visible = true
      cookie.position.set(...SNACK)
      cookie.scale.setScalar(1)
      cookie.rotation.set(-1.12, 0, 0)
      ball.position.set(...BALL)
      ball.rotation.set(0, 0, -0.33)
      if (carry) {
        const tool = down.id === 'eat' ? cookie : ball
        tool.position.copy(carry)
        tool.rotation.x = 0
      } else if (verb === 'eat' || verb === 'fetch') {
        dog.mouth.getWorldPosition(mouth)
        const feeding = verb === 'eat'
        const tool = feeding ? cookie : ball
        const p = Math.min(1, u / (feeding ? 0.41 : 0.38))
        if (!feeding && p < 1) {
          tool.position.set(side * 1.16, 1.48, 0.42).lerp(mouth, smooth((p - 0.81) / 0.19))
        } else tool.position.copy(mouth)
        tool.position.lerp(action.from, 1 - p)
        tool.position.y += 4 * p * (1 - p) * (feeding ? 0.16 : 0.59 - 0.27 * action.from.y)
        if (feeding) {
          const scale = 1 - smooth((u - 0.43) / 0.16) + smooth((u - 0.82) / 0.18)
          cookie.visible = scale > 0.01
          cookie.scale.setScalar(Math.max(0.01, scale))
          if (u > 0.6) cookie.position.set(...SNACK)
          cookie.rotation.x = (u > 0.6 ? -1.12 : -1.12 * (1 - p))
        } else {
          const drop = clamp((u - 0.81) / 0.19, 0, 1)
          ball.position.z += 1.3 * p * (1 - p)
          ball.rotation.z += side * (p + drop) * Math.PI * 2
          ball.position.lerp(action.home, drop)
          ball.position.y += 0.59 * drop * (1 - drop)
        }
      }
    }
  }

  function act(id) {
    if (id === 'back') {
      sfx(platform, 'tap')
      app.openAdventure('book')
    } else if (typeof id === 'number') {
      sfx(platform, 'tap')
      outfit = id
    } else if (id === 'wear') {
      if (outfit === data.outfit) return
      if (COSTS[outfit] > data.paws.length) return act('back')
      data = app.adventure.wear(outfit)
      if (outfit === data.outfit) {
        sfx(platform, 'star')
        note = '穿好啦！一起去找东西吧'
        until = clock + 2
      }
    } else if (!action) {
      action = { id, at: clock, duration: PLAY.find(row => row[0] === id)[4] }
      if (id === 'pet') {
        action.stroke = down.stroke || 0
        action.turn = down.turn || 0
      } else {
        if (id === 'fetch') side = carry ? (carry.x < 0 ? -1 : 1) : -side
        action.home = new THREE.Vector3(...(id === 'eat' ? SNACK : BALL))
        action.from = carry || action.home
      }
      sfx(platform, id === 'pet' ? 'tap' : 'open')
    }
  }

  function hint() {
    if (action) return { pet: '耳朵后面也要摸摸！', eat: '咔嚓，咔嚓！', fetch: '看我接住它！' }[action.id]
    if (clock < until) return note
    return Math.floor(clock / 5) % 2 ? '每天每种互动首次增加 1 点亲密度' : '摸摸小狗，也可以把皮球拖起来抛给它'
  }

  function pick(e) {
    const zones = [layout.back, ...layout.actions, ...layout.outfits, layout.wear, ...targets]
    const hit = zones.find(b => draw.hit(e.x, e.y, b))
    if (hit === layout.back) return 'back'
    if (hit === layout.wear) return 'wear'
    return hit && hit.id
  }

  function cancel() {
    down = carry = null
  }

  return {
    update(dt) {
      clock += dt
      if (action && clock - action.at >= action.duration) {
        const before = data.bond
        data = app.adventure.bond(action.id)
        note = buddy(before) !== buddy(data.bond) ? '我们成为「' + buddy(data.bond) + '」啦！' :
          data.bond > before ? '亲密度 +1  ·  我们更默契啦！' :
          { pet: '最喜欢你摸我的头啦！', eat: '真香！还想再来一块', fetch: '接住啦！再来一球？' }[action.id]
        sfx(platform, data.bond > before ? 'star' : 'ok')
        until = clock + 2
        action = null
      }
    },
    draw(ctx) {
      const { width: w, height: h, safe } = platform
      const b = layout = layoutPuppy(w, h, safe)
      const board = b.board
      const press = down && down.id
      draw.drawSky(ctx, w, h, SKY)
      ui.cloud(ctx, w * 0.04, board.y + board.h * 0.24, 24)
      ui.cloud(ctx, w * 0.94, board.y + board.h * 0.12, 32)
      scenery(ctx, board, clock, 0, 0.305)
      cam.tx = cam.tz = 0
      cam.ty = 0.51
      cam.pitch = 0.21
      cam.yaw = 0
      cam.dist = fitDist(w / Math.max(1, board.h), 3.77, 2.91)
      room.paint(ctx, { platform, board, cam, clock, maxDpr: 2, renderEvery: action || down ? 1 : 2, custom: { key: 'puppy-' + outfit, build, live: true } })
      targets = []
      for (const [id, p, radius] of [['eat', SNACK, 0.32], ['fetch', BALL, 0.28], ['pet', [0, 0.85, 0.3], 0.66]]) {
        const center = room.toScreen(...p, board)
        if (!center) continue
        const r = Math.max(24, radius * board.h / (cam.dist * 2 * Math.tan(room.FOV * Math.PI / 360)))
        targets.push({ id, x: center.x - r, y: center.y - r, w: r * 2, h: r * 2 })
        if (id === 'pet' && ((action && action.id === id) || clock < until)) {
          const t = action ? (clock - action.at) / action.duration : 1 - (until - clock) / 2
          draw.drawHeart(ctx, center.x + r * 0.77, center.y - r * (0.6 + 0.87 * t), 11 * Math.sin(Math.PI * t))
        }
      }
      ui.pageHeader(ctx, b.back, w, '侦探小狗', press === 'back')
      const heart = { x: w - b.back.x - 82, y: b.back.y + 2, w: 82, h: 44 }
      draw.capsule(ctx, heart, '#FFE3E0')
      draw.drawHeart(ctx, heart.x + 17, heart.y + 21, 10)
      ui.label(ctx, buddy(data.bond), heart.x + 51, heart.y + 12, 48, 12, theme.inkSoft)
      ui.label(ctx, String(data.bond), heart.x + 51, heart.y + 29, 43, 16, theme.ink)
      ui.label(ctx, hint(), w / 2, b.actions[0].y - 18, b.panel.w, b.short ? 13 : 15, theme.teal)
      for (let i = 0; i < PLAY.length; i++) {
        const [id, label, image, fill] = PLAY[i]
        const rect = b.actions[i]
        draw.pressable(ctx, rect, press === id, () => {
          draw.button(ctx, rect, '', { fill, radius: 16 })
          const x = rect.x + rect.w / 2
          const y = rect.y + rect.h / 2 - 3
          const size = images[image] ? Math.min(31, rect.w - 65) : 0
          if (size) ui.sticker(ctx, images[image], x - 24, y, size)
          ui.label(ctx, label, x + size / 2, y, rect.w - size - 14, b.short ? 14 : 16)
        })
      }
      const panel = b.panel
      draw.card(ctx, panel.x, panel.y, panel.w, panel.h, 23)
      ui.label(ctx, '小狗衣橱', panel.x + 15, panel.y + (b.short ? 17 : 23), 120, b.short ? 16 : 19, theme.teal, 'left')
      ui.label(ctx, '爪印 ' + data.paws.length + '/12', panel.x + panel.w - 15, panel.y + (b.short ? 17 : 23), 125, 14, theme.inkSoft, 'right')
      b.outfits.forEach((r, i) => {
        const selected = i === outfit
        const x = r.x + r.w / 2
        const y = r.y + r.h / 2
        const size = Math.min(r.w - 4, r.h)
        draw.pressable(ctx, r, press === i, () => {
          if (selected) {
            draw.roundRect(ctx, x - size / 2, y - size / 2, size, size, 14)
            ctx.fillStyle = '#C7EFE3'
            ctx.fill()
            ctx.strokeStyle = theme.teal
            ctx.lineWidth = 2
            ctx.stroke()
          }
          const locked = COSTS[i] > data.paws.length
          const image = images[GEAR[i]]
          if (image) ui.sticker(ctx, image, x, y, size * 0.82)
          else icon(ctx, SYMBOL[i], x, y, size * 0.61, theme.teal)
          if (locked || i === data.outfit) {
            const bx = x + size * 0.33
            const by = y + size * 0.29
            ctx.beginPath()
            ctx.arc(bx, by, 9, 0, Math.PI * 2)
            ctx.fillStyle = locked ? theme.inkSoft : theme.teal
            ctx.fill()
            icon(ctx, locked ? 'lock' : 'check', bx, by, 12, theme.white, 2.6)
          }
        })
      })
      const missing = COSTS[outfit] - data.paws.length
      const worn = outfit === data.outfit
      const y = b.wear.y + b.wear.h / 2
      const width = b.wear.x - panel.x - 21
      ui.label(ctx, (worn ? '' : '试穿 · ') + OUTFITS[outfit], panel.x + 15, y - 11, width, 16, theme.ink, 'left')
      const tip = data.paws.length === 12 ? '六套新装都到手啦！' : missing > 0 ? '奇遇里再找 ' + missing + ' 枚爪印' : '在奇遇里找爪印解锁新装'
      ui.label(ctx, tip, panel.x + 15, y + 9, width, 12, theme.inkSoft, 'left', 600)
      if (worn) {
        icon(ctx, 'badge-check', b.wear.x + b.wear.w / 2 - 30, y, 21, theme.teal)
        ui.label(ctx, '已穿戴', b.wear.x + b.wear.w / 2 + 12, y, 74, 16, theme.teal)
      } else draw.button(ctx, b.wear, missing > 0 ? '去找爪印' : '穿上这套', { fill: missing > 0 ? 'sky' : 'pop', pressed: press === 'wear', radius: 16 })
    },
    pointer(e) {
      if (!layout) return
      if (e.type === 'down') {
        if (down) return
        const id = pick(e)
        if (id == null || (action && PLAY.some(row => row[0] === id))) return
        down = { id, finger: e.id, startX: e.x, startY: e.y, x: e.x, at: clock }
        return
      }
      if (!down || e.id !== down.finger) return
      if (e.type === 'move') {
        down.x = e.x
        if (down.id !== 'eat' && down.id !== 'fetch') return
        const b = layout.board
        if (!draw.hit(e.x, e.y, b) || Math.hypot(e.x - down.startX, e.y - down.startY) < 8) return
        const p = room.toScreen(0, 0, 0.89, b)
        const q = room.toScreen(1, 0, 0.89, b)
        if (!p || !q || q.x <= p.x) return
        const scale = q.x - p.x
        carry = { x: clamp((e.x - p.x) / scale, -1.27, 1.27), y: clamp((p.y - e.y) / scale, 0.13, 1.31), z: 0.89 }
      } else if (e.type === 'cancel') cancel()
      else if (e.type === 'up') {
        const id = down.id
        if ((carry && draw.hit(e.x, e.y, layout.board)) || pick(e) === id) act(id)
        cancel()
      }
    },
    handlesCancel: true,
    blur: cancel,
    destroy: cancel,
    key(key) {
      if (key === 'Escape') act('back')
    },
  }
}

module.exports = { puppy, layoutPuppy }
