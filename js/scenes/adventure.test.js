const test = require('node:test')
const assert = require('node:assert/strict')
const kit = require('../world/kit')
const room = require('../room3d')
const { createAdventure, encodeHunt, decodeHunt } = require('../game/adventure')
const { createAdventureScene } = require('../adventure/game')
const { mission } = require('../adventure/mission')
const { EPISODES, ITEMS, TYPES, seasonal, remix } = require('../adventure/episodes')
const { puzzle } = require('../adventure/puzzle')
const { PALETTES } = require('../adventure/roomset')
const { hideout } = require('../adventure/hideouts')
const { POS, TABLE } = require('../adventure/stage')
const { layout } = require('../adventure/panel')

const oldKey = 'zhaoyizhao-save-v3'
const oldSave = JSON.stringify({ clears: 205, clearsBy: { checklist: 205 }, stars: 490, decor: { spent: 12, chests: [9, 199] } })
const targets = TYPES.map((type, i) => {
  const slot = hideout(new kit.THREE.Group(), kit, type, PALETTES[0])
  slot.root.position.set(...POS[i])
  slot.open(1)
  const item = slot.anchor.localToWorld(new kit.THREE.Vector3(0, 0.23, 0))
  return { closed: POS[i].map((n, d) => n + slot.hit[d]), item: item.toArray() }
})

function game(t, width = 390, height = 844) {
  const memory = new Map([[oldKey, oldSave]])
  const adventure = createAdventure(memory)
  const noop = () => {}
  const safe = { top: 92, bottom: 34 }
  const b = layout(width, height, safe)
  const labels = new Map()
  const routes = []
  const sounds = []
  const app = {
    platform: { width, height, safe, storage: memory, setBgm: noop, play: id => sounds.push(id) },
    adventure, images: {},
    openAdventure: (page, param) => routes.push([page, param]),
    openDecor: () => routes.push(['decor']),
  }
  const ctx = new Proxy({
    globalAlpha: 1,
    fillText: (label, x, y) => labels.set(label, { x, y }),
    measureText: s => ({ width: String(s).length * 14 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (o, key) => key in o ? o[key] : noop })
  const camera = new kit.THREE.PerspectiveCamera(room.FOV, b.board.w / b.board.h, 0.5, 140)
  let scene, model
  t.mock.method(room, 'paint', (_, { custom, cam, clock }) => {
    if (!model || model.build !== custom.build) {
      const root = new kit.THREE.Group()
      model = { root, build: custom.build, pose: custom.build(root, kit) }
    }
    const r = Math.cos(cam.pitch) * cam.dist
    camera.position.set(cam.tx + r * Math.sin(cam.yaw), cam.ty + cam.dist * Math.sin(cam.pitch), cam.tz + r * Math.cos(cam.yaw))
    camera.lookAt(cam.tx, cam.ty, cam.tz)
    camera.updateMatrixWorld(true)
    model.pose(clock)
    model.root.updateMatrixWorld(true)
  })
  function project(x, y, z) {
    const p = new kit.THREE.Vector3(x, y, z).project(camera)
    return { x: b.board.x + (1 + p.x) * b.board.w / 2, y: b.board.y + (1 - p.y) * b.board.h / 2 }
  }
  t.mock.method(room, 'toScreen', project)
  function step(seconds = 0) {
    for (let i = 0; i < Math.round(seconds * 20); i++) scene.update(0.05, 0.05)
    labels.clear()
    scene.draw(ctx)
  }
  function start(spec) {
    if (scene) scene.destroy()
    sounds.length = 0
    if (spec.day) scene = mission(app, spec)
    else scene = spec.id ? createAdventureScene(app, 'story', EPISODES.indexOf(spec)) : createAdventureScene(app, 'hunt', spec)
    step()
    return scene
  }
  function send(type, point, id = 1) {
    scene.pointer({ type, id, x: point.x + (point.w || 0) / 2, y: point.y + (point.h || 0) / 2 })
  }
  function tap(point, seconds = 0.05) {
    send('down', point)
    send('up', point)
    step(seconds)
  }
  function collect(i) {
    tap(project(...targets[i].closed), 0.45)
    tap(project(...targets[i].item), 0.65)
  }
  function finish(spec) {
    const c = project(TABLE[0], 0.92, TABLE[2])
    if (spec.pattern) {
      step(3.2)
      tap(b.parts[(spec.pattern[0] + 1) % 3])
      for (const n of spec.pattern) tap(b.parts[n])
      assert.ok(!sounds.includes('win'))
      step(3.2)
      for (const n of spec.pattern) tap(b.parts[n])
    } else {
      send('down', c)
      let end = c
      if (spec.action === 'hold') step(1.3)
      if (spec.action === 'spin') {
        for (let i = 0; i <= 16; i++) {
          const a = i * Math.PI / 8
          send('move', { x: c.x + 25 * Math.cos(a), y: c.y + 25 * Math.sin(a) })
        }
      }
      if (spec.action === 'down') end = { x: c.x, y: c.y + 40 }
      if (spec.action === 'up') end = { x: c.x, y: c.y - 40 }
      if (spec.action === 'right') end = { x: c.x + 40, y: c.y }
      send('up', end)
    }
    step(1.5)
    assert.equal(sounds.filter(s => s === 'win').length, 1, spec.id)
  }
  t.after(() => assert.equal(memory.get(oldKey), oldSave))
  return { b, labels, sounds, routes, memory, adventure, start, send, tap, step, collect, finish, project }
}

test('12 个故事逐关翻找、收齐爪印和亲手收尾，错序重试不丢零件，末关返回手册', t => {
  const g = game(t, 320, 568)
  assert.equal(EPISODES.length, 12)
  EPISODES.forEach((e, i) => {
    g.start(e)
    if (e.lock != null) {
      g.collect(e.spots[e.lock])
      assert.ok(!g.sounds.includes('ok'), e.id)
    }
    g.collect(e.paw)
    for (const [part, slot] of e.spots.entries()) {
      if (part === e.moon) {
        const before = g.sounds.length
        g.collect(slot)
        assert.ok(!g.sounds.slice(before).includes('ok'), e.id)
        g.tap(g.b.light, 0.7)
      }
      g.collect(slot)
    }
    assert.equal(g.adventure.load().done.length, i)
    g.finish(e)
    const saved = createAdventure(g.memory).load()
    assert.deepEqual(saved.done, EPISODES.slice(0, i + 1).map((_, n) => n))
    assert.deepEqual(saved.paws, saved.done)
    assert.equal(saved.bond, i + 1)
    g.tap(g.b.right)
    assert.deepEqual(g.routes.pop(), i === 11 ? ['book', undefined] : ['story', i + 1])
  })
})

test('生日关点抽屉、企鹅、小狗不能点燃蜡烛，只有点蛋糕才会庆祝', t => {
  const g = game(t)
  const cake = EPISODES[0]
  g.start(cake)
  cake.spots.forEach(g.collect)
  g.tap(g.project(1.02, 0.56, 1.26))
  g.tap(g.project(-1.04, 0.56, 1.25))
  g.tap(g.project(...targets[1].closed))
  assert.deepEqual(g.adventure.load().done, [])
  g.tap(g.project(TABLE[0], 1.23, TABLE[2]))
  assert.deepEqual(g.adventure.load().done, [0])
})

test('补找爪印和逆序重玩保留首通奖励，未收齐时不能点燃蛋糕', t => {
  const g = game(t)
  const cake = EPISODES[0]
  g.start(cake)
  g.tap(g.project(TABLE[0], 0.92, TABLE[2]))
  for (const i of [2, 1, 0]) g.collect(cake.spots[i])
  g.finish(cake)
  assert.deepEqual(g.adventure.load().paws, [])
  const extra = [...g.labels].find(([text]) => text.includes('爪印'))
  assert.ok(extra)
  g.tap(extra[1], 1)
  g.collect(cake.paw)
  g.step(1)
  const saved = g.adventure.load()
  assert.deepEqual(saved.paws, [0])
  assert.equal(saved.bond, 1)
  g.tap(g.b.left)
  assert.deepEqual(g.routes.pop(), ['decor'])
  g.start(cake)
  cake.spots.forEach(g.collect)
  g.finish(cake)
  assert.deepEqual(g.adventure.load(), saved)
})

test('先看爪印线索再收下爪印，小狗继续指向缺少的材料', t => {
  const g = game(t)
  const cake = EPISODES[0]
  g.start(cake)
  g.tap(g.b.left)
  g.collect(cake.paw)
  g.tap(g.b.right)
  assert.ok([...g.labels.keys()].some(text => text.includes(ITEMS[cake.items[0]]) && text.length > 2))
})

test('风车和火箭收齐三件再翻抽屉，收尾动作不会抢走金爪印点击', t => {
  const g = game(t)
  for (const i of [3, 6]) {
    const e = EPISODES[i]
    g.start(e)
    if (e.moon != null) g.tap(g.b.light, 0.7)
    e.spots.forEach(g.collect)
    g.collect(e.paw)
    assert.ok(g.sounds.includes('bonus'), e.id)
    assert.ok(!g.adventure.load().done.includes(i))
    g.finish(e)
    assert.ok(g.adventure.load().paws.includes(i))
  }
})

test('拖动取消、后台打断、另一根手指抬起和新关收到旧触点都不误领', t => {
  const g = game(t)
  const cake = EPISODES[0]
  const scene = g.start(cake)
  const hit = g.project(...targets[cake.paw].closed)
  g.send('down', hit)
  g.send('move', { x: hit.x - 54, y: hit.y })
  g.send('cancel', hit)
  g.send('up', hit)
  g.step(0.7)
  g.send('down', hit)
  g.send('up', hit, 2)
  scene.blur()
  g.send('up', hit)
  g.step(0.7)
  assert.deepEqual(g.sounds, [])
  const rocket = EPISODES.find(e => e.id === 'rocket')
  const next = g.start(rocket)
  g.tap(g.b.light)
  rocket.spots.forEach(g.collect)
  g.send('down', g.b.next)
  g.step(0.25)
  next.blur()
  g.step(2)
  g.send('up', g.b.next)
  assert.ok(!g.sounds.includes('win'))
  g.send('down', g.b.next)
  g.start(cake)
  g.send('up', g.b.next)
  g.step(2)
  assert.equal(g.adventure.load().bond, 0)
})

test('换藏处重玩保留原故事和收尾，宝物与爪印不重复、不落在各自的老位置', () => {
  for (const spec of EPISODES) {
    const before = spec.spots.concat(spec.paw)
    for (let n = 0; n < 64; n++) {
      const replay = remix(spec, n)
      const after = replay.spots.concat(replay.paw)
      assert.deepEqual(after, remix(spec, n).spots.concat(remix(spec, n).paw))
      assert.equal(new Set(after).size, 4)
      after.forEach((v, i) => assert.ok(TYPES[v] && v !== before[i]))
      assert.equal(replay.action, spec.action)
      assert.deepEqual(replay.items, spec.items)
    }
    assert.deepEqual(spec.spots.concat(spec.paw), before)
  }
})

test('线索更换或切换昼夜时，不再指向上一件的藏处', () => {
  const spec = EPISODES[6]
  const game = puzzle(spec, false, () => {}, () => {})
  game.hint(0, true)
  assert.equal(game.s.look, spec.spots[0])
  game.hint(2, true)
  assert.equal(game.s.look, null)
  game.light()
  game.hint(2, true)
  assert.equal(game.s.look, spec.spots[2])
  game.light()
  assert.equal(game.s.look, null)
})

test('四季同日同题，好友交接先盖住答案，挑战局通关不改变已领摆件和星星', t => {
  const g = game(t, 768, 1024)
  g.adventure.complete(3, true)
  const before = new Map(g.memory)
  for (const month of [2, 5, 8, 11]) {
    const date = new Date(2026, month, 5)
    const e = seasonal(date)
    assert.deepEqual(e, seasonal(date))
    assert.equal(e.season, (month - 2) / 3)
    g.start(e)
    e.spots.forEach(g.collect)
    g.finish(e)
    assert.deepEqual(g.memory, before)
  }
  const challenge = decodeHunt(encodeHunt({ room: 1, spots: [2, 4, 5], items: [5, 8, 35] }))
  g.start(challenge)
  g.tap(g.b.board)
  g.step(8)
  assert.deepEqual(g.sounds, [])
  g.tap(g.b.next)
  challenge.spots.forEach(g.collect)
  assert.equal(g.sounds.filter(s => s === 'win').length, 1)
  g.tap(g.b.right)
  assert.deepEqual(g.routes.pop(), ['workshop', undefined])
  assert.deepEqual(g.memory, before)
})
