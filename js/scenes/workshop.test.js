const test = require('node:test')
const assert = require('node:assert/strict')
const { workshop } = require('../adventure/workshop')
const { ITEMS, ROOMS } = require('../adventure/episodes')
const { encodeHunt, decodeHunt } = require('../game/adventure')
const kit = require('../world/kit')
const room = require('../room3d')

function play(t, initial) {
  const empty = () => {}
  const labels = new Map()
  const events = []
  const platform = {
    width: 320, height: 568, safe: { top: 92, bottom: 34 },
    setBgm: empty, setShare(card) { this.card = card },
    share(card) { events.push(card.query) },
  }
  const app = {
    platform, images: {}, adventure: { load: () => ({ outfit: 0 }) },
    toastMessage: msg => events.push(msg),
    openAdventure: (page, param) => events.push([page, param]),
  }
  const ctx = new Proxy({
    fillText(label, x, y) {
      assert.ok(x >= 0 && x <= platform.width && y >= platform.safe.top && y <= platform.height - platform.safe.bottom, label)
      labels.set(label, { x, y })
    },
    measureText: text => ({ width: String(text).length * 12 }),
    createLinearGradient: () => ({ addColorStop: empty }),
    createRadialGradient: () => ({ addColorStop: empty }),
  }, { get: (target, k) => k in target ? target[k] : empty })
  const camera = new kit.THREE.PerspectiveCamera(room.FOV, 1, 0.5, 140)
  function screen(x, y, z, b) {
    const v = new kit.THREE.Vector3(x, y, z).project(camera)
    return { x: b.x + (1 + v.x) * b.w / 2, y: b.y + (1 - v.y) * b.h / 2 }
  }
  t.mock.method(room, 'toScreen', screen)
  let model
  let points
  t.mock.method(room, 'paint', (_, { custom, cam, clock, board: b }) => {
    camera.aspect = b.w / b.h
    camera.updateProjectionMatrix()
    const r = Math.cos(cam.pitch) * cam.dist
    camera.position.set(Math.sin(cam.yaw) * r, cam.ty + Math.sin(cam.pitch) * cam.dist, Math.cos(cam.yaw) * r)
    camera.lookAt(cam.tx, cam.ty, cam.tz)
    camera.updateMatrixWorld(true)
    if (!model || model.key !== custom.key || (custom.live && model.build !== custom.build)) {
      const root = new kit.THREE.Group()
      model = { ...custom, root, pose: custom.build(root, kit) }
    }
    if (custom.live) {
      model.pose(clock)
      model.root.updateMatrixWorld(true)
      points = []
    } else {
      assert.equal(model.root.children.length, 12)
      model.root.children.forEach((g, i) => {
        const { min, max } = new kit.THREE.Box3().setFromObject(g, true)
        for (const z of [min.z, max.z]) {
          const a = screen(min.x, max.y, z, b)
          const d = screen(max.x, min.y, z, b)
          const left = b.x + i % 3 * b.w / 3
          const top = b.y + Math.floor(i / 3) * b.h / 4
          assert.ok(a.x >= left + 7 && d.x <= left + b.w / 3 - 7)
          assert.ok(a.y >= top + 5 && d.y <= top + b.h / 4 - 26)
        }
      })
    }
  })
  ctx.arc = (x, y, r) => {
    if (model && model.live && (r === 5 || r === 11) && points.length < 7) points.push({ x, y })
  }
  const scene = workshop(app, initial)
  function draw() {
    labels.clear()
    scene.update(0.3)
    scene.draw(ctx)
  }
  function point(id) {
    const p = typeof id === 'number' ? points[id] : labels.get(id)
    assert.ok(p, String(id))
    return p
  }
  function tap(id, to) {
    const a = point(id)
    const b = to == null ? a : point(to)
    scene.pointer({ type: 'down', id: 1, ...a })
    if (b !== a) scene.pointer({ type: 'move', id: 1, ...b })
    scene.pointer({ type: 'up', id: 1, ...b })
    draw()
  }
  draw()
  return { scene, tap, point, labels, events, draw, platform }
}

test('你藏我找：七处都能点，三件可拖放、换位、改藏，交接和分享还原同一题', t => {
  const { tap, labels, events, platform, scene, point, draw } = play(t)
  tap('已藏 0/3')
  assert.equal(platform.card, undefined)
  const chip = Array.from(labels.keys()).find(s => s.startsWith('1  '))
  scene.pointer({ type: 'down', id: 2, ...point(chip) })
  scene.pointer({ type: 'move', id: 2, ...point(3) })
  scene.pointer({ type: 'cancel', id: 2 })
  scene.pointer({ type: 'up', id: 2, ...point(3) })
  draw()
  assert.ok(labels.has('已藏 0/3'))
  tap(chip, 0)
  tap(0)
  assert.match(events.pop(), /换个地方/)
  tap(1)
  tap(2)
  for (let i = 3; i < 7; i++) tap(i)
  tap(chip)
  tap(6)
  tap('藏好了')
  assert.ok(!labels.has('冰箱') && !labels.has('抽屉'))
  const code = platform.card.query.split('=')[2]
  assert.ok(labels.has(code))
  assert.deepEqual(decodeHunt(code).spots, [6, 1, 0])
  tap('改藏处')
  assert.equal(platform.card.query, '')
  tap(5)
  tap('藏好了')
  const revised = platform.card.query
  assert.notEqual(revised, 'mode=hunt&code=' + code)
  assert.deepEqual(events, [])
  tap('分享给朋友')
  assert.equal(events.pop(), revised)
  tap('交给朋友找')
  const [page, challenge] = events.pop()
  assert.equal(page, 'hunt')
  assert.deepEqual(challenge.spots, [5, 1, 0])
  assert.equal('mode=hunt&code=' + encodeHunt(challenge), revised)
})

test('换物品：六间屋、三层货架 36 件模型可选，重复选择和退回不改原题', t => {
  const original = { room: 0, items: [0, 1, 2], spots: [0, 1, 2] }
  const { scene, labels, events, platform, tap, draw } = play(t, original)
  for (let r = 0; r < 6; r++) {
    assert.ok(labels.has(ROOMS[r] + '  ' + (r + 1) + '/6'))
    scene.key('ArrowRight')
    draw()
  }
  tap('换物品')
  tap(ITEMS[1])
  assert.match(events.pop(), /不同/)
  for (const [w, h] of [[320, 568], [390, 844], [768, 1024]]) {
    Object.assign(platform, { width: w, height: h })
    for (let p = 0; p < 3; p++) {
      draw()
      for (const name of ITEMS.slice(p * 12, p * 12 + 12)) assert.ok(labels.has(name))
      scene.key('ArrowRight')
    }
  }
  scene.key('ArrowLeft')
  draw()
  tap(ITEMS[35])
  tap('藏好了')
  assert.equal(platform.card.query, 'mode=hunt&code=' + encodeHunt({ ...original, items: [35, 1, 2] }))
  assert.deepEqual(original.items, [0, 1, 2])
  scene.key('Escape')
  scene.key('Escape')
  assert.equal(events.pop()[0], 'book')
})

test('藏物码：错误不进关，删除改正、触控全键和实体键盘可用', t => {
  const { scene, tap, events, labels, draw } = play(t)
  tap('输藏物码')
  for (const c of '23456789ABCDEFGHJKMNPQRSTUVWXYZ') assert.ok(labels.has(c))
  tap('打开挑战')
  for (const c of '222FKS6') tap(c)
  tap('打开挑战')
  assert.deepEqual(events, [])
  assert.ok(labels.has('这个码没对上，请核对后再试'))
  tap('删除')
  tap('5')
  tap('打开挑战')
  assert.deepEqual(events.pop(), ['hunt', decodeHunt('222FKS5')])
  scene.key('Escape')
  draw()
  tap('输藏物码')
  for (const c of 'o5cyn6np') scene.key(c)
  scene.key('Enter')
  assert.deepEqual(events.pop(), ['hunt', decodeHunt('5CYN6NP')])
})
