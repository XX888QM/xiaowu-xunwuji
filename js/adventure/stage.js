const room = require('../room3d')
const ui = require('../ui-meta')
const { EPISODES, TYPES, seasonOf } = require('./episodes')
const { PALETTES, roomset } = require('./roomset')
const { actor } = require('./actors')
const { hideout } = require('./hideouts')
const { toy, trinket } = require('./toys')

const POS = [[-1.93, 0, -1.37], [0, 0, -1.4], [1.93, 0, -1.37], [-2, 0, 0], [2, 0, 0], [-2, 0, 1.36], [2, 0, 1.36]]
const TABLE = [0, 0.38, 0.94]
const { sin, cos, PI } = Math
const unit = v => ui.clamp(v, 0, 1)

function pawMedal(parent, k) {
  const g = k.group(parent)
  k.cyl(g, [0.23, 0.23, 0.074], [0, 0.245, 0], '#E8922B', { center: true, rot: [PI / 2, 0, 0] })
  k.torus(g, 0.211, 0.025, [0, 0.245, 0.038], '#FFE969')
  k.sphere(g, 0.092, [0, 0.20, 0.048], '#FFF6C4', { scale: [1.25, 0.86, 0.47], seg: 12 })
  for (let i = -1; i <= 1; i++) k.sphere(g, 0.045, [i * 0.1, 0.343 - Math.abs(i) * 0.041, 0.05], '#FFF7CB', { seg: 10 })
  g.rotation.x = -0.33
  return g
}

function prize(parent, k, value) {
  const g = k.group(parent)
  const obj = value < 0 ? pawMedal(g, k) : trinket(g, k, EPISODES[Math.floor(value / 3)].id, value % 3)
  const size = new k.THREE.Box3().setFromObject(obj, true).getSize(new k.THREE.Vector3())
  obj.scale.setScalar(Math.min(0.51 / size.x, 0.45 / size.y, 0.45 / size.z))
  g.traverse(o => { if (o.isMesh) o.castShadow = false })
  return g
}

function aim(cam, board, t, finish) {
  const close = finish < 0 ? 0 : unit(finish / 0.95)
  const lean = close * close * (3 - 2 * close)
  cam.tx = 0
  cam.ty = 1.37 - 0.13 * lean
  cam.tz = 0.24 * lean
  cam.yaw = 0.085 + lean * (0.06 + sin(t * 0.7) * 0.072)
  cam.pitch = 0.565 - 0.145 * lean
  cam.aspect = board.w / Math.max(1, board.h)
  cam.dist = Math.max(6.60 / cam.aspect, 5.70) / (2 * Math.tan(room.FOV * PI / 360)) * (1 - lean * 0.26)
  return cam
}

function populate(root, k, spec, state, outfit) {
  const colors = PALETTES[spec.room]
  const set = roomset(root, k, spec.room, spec.season == null ? seasonOf() : spec.season)
  const slots = TYPES.map((type, i) => {
    const slot = hideout(root, k, type, colors)
    slot.root.position.set(...POS[i])
    const part = spec.spots.indexOf(i)
    slot.part = part
    if (part >= 0 || i === spec.paw) slot.content = prize(slot.anchor, k, part < 0 ? -1 : spec.items[part])
    return slot
  })

  const lamp = new k.THREE.PointLight(0xffbb64, 0, 5, 1.8)
  lamp.position.set(0, 2.15, 1.45)
  root.add(lamp)
  const guests = spec.id === 'cake' || spec.id === 'carousel'
    ? ['rabbit', 'bear'].map(kind => actor(root, k, kind)) : []
  const dog = actor(root, k, 'dog', outfit)
  dog.root.position.set(spec.id ? 1.02 : 0, 0.022, spec.id ? 1.26 : 0.55)
  dog.root.scale.setScalar(spec.id ? 0.88 : 1.06)
  const friend = spec.guest && actor(root, k, spec.guest)
  const cat = spec.id && actor(root, k, 'cat')
  let center
  if (spec.id) {
    friend.root.position.set(-1.04, 0.022, 1.25)
    friend.root.rotation.y = 0.31
    cat.root.scale.setScalar(0.45)
    const table = k.group(root, [TABLE[0], 0.02, TABLE[2]])
    k.cyl(table, [0.46, 0.42, 0.08], [0, 0, 0], colors.ink)
    k.cyl(table, [0.24, 0.17, 0.26], [0, 0.048, 0], colors.accent)
    k.cyl(table, [0.78, 0.79, 0.11], [0, 0.219, 0], colors.wood)
    k.cyl(table, [0.79, 0.775, 0.044], [0, 0.316, 0], colors.trim)
    center = toy(root, k, spec.id)
    center.root.userData.launch = true
    center.root.position.set(...TABLE)
    center.root.scale.setScalar(0.91)
  }

  const anchor = new k.THREE.Vector3()
  let shadow = ''
  function pose(t) {
    const finish = state.finish
    const done = finish >= 0
    root.userData.night = state.night
    lamp.intensity = state.night * (done ? 4.4 + 0.28 * sin(t * 10) : 3.25)
    set(t, state.night, finish)
    for (let i = 0; i < guests.length; i++) {
      const guest = guests[i]
      const progress = unit((finish - 0.17 - i * 0.31) / 0.76)
      guest.root.visible = progress > 0
      if (!guest.root.visible) continue
      const side = i ? 1 : -1
      const stride = 1 - (1 - progress) ** 2
      const landing = unit(progress / 0.54)
      const rise = 4 * landing * (1 - landing)
      guest.root.position.set(side * (1.91 - 0.95 * stride), 0.02 + 0.92 * rise + (1 - landing) * 0.65, 0.04 + 0.32 * stride)
      guest.root.rotation.y = -side * (0.27 + 1.12 * (1 - stride))
      guest.root.scale.setScalar(0.69 * ui.outBack(unit(progress * 3.2)))
      guest.pose(t + 0.4 * i, progress < 1 ? 'run' : 'cheer')
    }
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i]
      const p = state.open[i]
      slot.open(p)
      const obj = slot.content
      if (!obj) continue
      const q = state.flight && state.flight.slot === i ? state.flight.progress : 0
      const got = slot.part < 0 ? state.paw : (state.mask & (1 << slot.part))
      obj.visible = !got && p > 0.67
      if (!obj.visible) continue
      obj.scale.setScalar(ui.outBack(unit((p - 0.67) * 3.1)) * (1 + 0.65 * sin(q * PI)) * (1 - unit((q - 0.76) * 4)))
      obj.rotation.y = 0.17 * sin(t * 3.3 + i) + 0.08 + q * PI * 1.92
      obj.position.set(0, 0.018 + 0.013 * sin(t * 4 + i), 0)
      if (q > 0) {
        anchor.set(0, 0, 0)
        slot.anchor.localToWorld(anchor)
        obj.position.x = -anchor.x * q
        obj.position.z = (TABLE[2] - anchor.z) * q
        obj.position.y = (0.86 - anchor.y) * q + sin(q * PI) * 1.08
      }
    }
    dog.root.rotation.y = done ? -0.41 : state.look == null ? 0 : POS[state.look][0] * 0.35
    dog.pose(t, done ? 'cheer' : state.flight ? 'fetch' : 'idle', state.flight ? state.flight.progress : 0)
    if (center) {
      center.pose(t, state.mask, finish, state.phase)
      friend.pose(t + 0.22, done ? 'cheer' : state.mask ? 'idle' : 'sad')
      const stride = t * 0.84
      const velocity = cos(stride)
      const walk = done ? unit(finish * 1.5) : 0
      cat.root.position.set(1.30 * sin(stride) * (1 - walk) - 0.58 * walk, 0.012, 1.956 - 0.074 * walk)
      cat.root.rotation.y = Math.atan(velocity * 9) * (1 - walk) + 0.25 * walk
      cat.pose(t, done ? 'cheer' : 'run', Math.abs(velocity))
    }
    const key = state.open.map(p => p === 0 ? 0 : p === 1 ? 2 : 1).join('') + ':' + state.mask + ':' + done
    if (key !== shadow) {
      shadow = key
      return true
    }
  }
  return { pose, slots, dog, friend, cat }
}

function createStage(app, spec, state) {
  const cam = room.makeCamera()
  const points = []
  const outfit = app.adventure.load().outfit
  let scene, unitPx
  const custom = {
    key: 'stage-' + spec.room, live: true,
    build(root, kit) {
      scene = kit.withDetail(0.69, () => populate(root, kit, spec, state, outfit))
      return scene.pose
    },
  }
  function draw(ctx, board, clock) {
    room.paint(ctx, { board, platform: app.platform, cam: aim(cam, board, clock, state.finish), custom,
      clock, maxDpr: 2, renderEvery: state.busy || state.flight || state.finish >= 0 && state.finish < 3 ? 1 : 2 })
    if (!scene) return
    function project(x, y, z) { return room.toScreen(x, y, z, board) }
    const table = project(TABLE[0], 0.92, TABLE[2])
    unitPx = Math.abs(project(1, 0.92, TABLE[2]).x - table.x)
    stage.center = table
    stage.radius = Math.max(26, unitPx * 0.72)
    const dog = scene.dog.root.position
    stage.dog = project(dog.x, 0.56, dog.z)
    if (scene.cat) {
      const cat = scene.cat.root.position
      stage.cat = project(cat.x, 0.24, cat.z)
    }
    for (let i = 0; i < scene.slots.length; i++) {
      const { hit, root, anchor } = scene.slots[i]
      const p = root.position
      const point = project(p.x + hit[0], p.y + hit[1], p.z + hit[2])
      if (state.open[i] > 0.6) {
        const a = anchor.matrixWorld.elements
        point.item = project(a[12], a[13] + 0.23, a[14])
      }
      points[i] = point
    }
  }
  function hit(x, y) {
    let index = -1
    let best = 1
    points.forEach((p, i) => {
      for (const a of p.item ? [p, p.item] : [p]) {
        const dx = (x - a.x) / Math.max(23, unitPx * (i === 1 ? 0.76 : 0.68))
        const dy = (y - a.y) / Math.max(22, unitPx * (i === 0 || i === 2 ? 0.88 : 0.56))
        const score = dx * dx + dy * dy
        if (score < best) { best = score; index = i }
      }
    })
    return index
  }
  const stage = { draw, hit, points }
  return stage
}

module.exports = { createStage, populate, aim, POS, TABLE }
