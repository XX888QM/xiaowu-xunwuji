const test = require('node:test')
const assert = require('node:assert/strict')
const room = require('../room3d')
const kit = require('../world/kit')
const { createAdventure } = require('../game/adventure')
const { puppy, layoutPuppy } = require('../adventure/puppy')

test('小狗衣橱六套试穿与三个动作在窄屏和大屏都可点击，避开安全区与舞台', () => {
  for (const [w, h, top, bottom] of [[320, 568, 92, 34], [375, 667, 62, 0], [390, 844, 92, 34], [768, 1024, 60, 20]]) {
    const b = layoutPuppy(w, h, { top, bottom })
    const boxes = [b.back, b.board, ...b.actions, ...b.outfits, b.wear]
    assert.equal(b.outfits.length, 6)
    assert.equal(b.actions.length, 3)
    assert.ok(b.board.h >= 150)
    boxes.forEach((a, i) => {
      assert.ok(a.w >= 44 && a.h >= 44)
      assert.ok(a.x >= 0 && a.y >= top && a.x + a.w <= w && a.y + a.h <= h - bottom)
      for (const b of boxes.slice(i + 1)) {
        assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y || b.y + b.h <= a.y)
      }
    })
  }
})

function stage(t, paws = 0) {
  const storage = new Map()
  const adventure = createAdventure(storage)
  for (let i = 0; i < paws; i++) adventure.complete(i, true)
  const labels = []
  const routes = []
  const platform = { width: 320, height: 568, safe: { top: 92, bottom: 34 } }
  const scene = puppy({ platform, adventure, images: {}, openAdventure: page => routes.push(page) })
  const b = layoutPuppy(platform.width, platform.height, platform.safe)
  const noop = () => {}
  const ctx = new Proxy({
    createLinearGradient: () => ({ addColorStop: noop }),
    measureText: text => ({ width: text.length * 13 }),
    fillText: text => labels.push(text),
  }, { get: (obj, key) => obj[key] || noop })
  const v = new kit.THREE.Vector3()
  const camera = new kit.THREE.PerspectiveCamera(room.FOV, b.board.w / b.board.h, 0.1, 140)
  let key, model, animate
  t.mock.method(room, 'paint', (_, { cam, custom, clock }) => {
    assert.equal(custom.live, true)
    if (key !== custom.key) {
      key = custom.key
      model = new kit.THREE.Group()
      animate = custom.build(model, kit)
      kit.bake(model, { parts: true, item: true })
    }
    camera.position.set(0, cam.ty + Math.sin(cam.pitch) * cam.dist, Math.cos(cam.pitch) * cam.dist)
    camera.lookAt(cam.tx, cam.ty, cam.tz)
    camera.updateMatrixWorld(true)
    animate(clock)
    model.updateMatrixWorld(true)
  })
  t.mock.method(room, 'toScreen', (x, y, z, box) => {
    const p = v.set(x, y, z).project(camera)
    return { x: box.x + (1 + p.x) * box.w / 2, y: box.y + (1 - p.y) * box.h / 2 }
  })
  function checkFrame() {
    model.traverseVisible(m => {
      if (!m.isMesh) return
      const attr = m.geometry.attributes.position
      for (let i = 0; i < attr.count; i++) {
        v.fromBufferAttribute(attr, i).applyMatrix4(m.matrixWorld).project(camera)
        if (!(Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1)) assert.fail('小狗或道具被裁切')
      }
    })
  }
  function step(dt) {
    scene.update(dt)
    labels.length = 0
    scene.draw(ctx)
  }
  function send(type, box, id = 0) {
    scene.pointer({ type, id, x: box.x + (box.w || 0) / 2, y: box.y + (box.h || 0) / 2 })
  }
  function tap(box) {
    send('down', box)
    send('up', box)
    step(0)
  }
  step(0)
  return { b, labels, routes, tap, step, send, scene, adventure, checkFrame }
}

test('试穿不改搭档，未解锁只能回奇遇，已解锁需确认穿上', t => {
  const g = stage(t, 1)
  g.tap(g.b.outfits[5])
  assert.ok(g.labels.includes('试穿 · 金冠队长') && g.labels.includes('去找爪印'))
  assert.equal(g.adventure.load().outfit, 0)
  g.tap(g.b.outfits[1])
  assert.ok(g.labels.includes('穿上这套'))
  assert.equal(g.adventure.load().outfit, 0)
  g.tap(g.b.wear)
  assert.ok(g.labels.includes('已穿戴'))
  assert.equal(g.adventure.load().outfit, 1)
  g.tap(g.b.outfits[4])
  g.tap(g.b.wear)
  assert.deepEqual(g.routes, ['book'])
  assert.equal(g.adventure.load().outfit, 1)
})

test('抚摸、投喂、抛球动作结束才加亲密度，每项每天只算一次，接球不出镜', t => {
  const g = stage(t)
  g.checkFrame()
  for (let i = 0; i < 3; i++) {
    const target = g.b.actions[i]
    g.tap(target)
    g.tap(target)
    assert.equal(g.adventure.load().bond, i)
    for (let k = 0; k < 25; k++) {
      g.step(0.1)
      if (i === 2) g.checkFrame()
    }
    assert.equal(g.adventure.load().bond, i + 1)
    g.tap(target)
    g.step(2.5)
    assert.equal(g.adventure.load().bond, i + 1)
  }
  assert.ok(g.labels.includes('小伙伴'))
  g.tap(g.b.back)
  assert.deepEqual(g.routes, ['book'])
})

test('直接摸头、拖球和拖饼干，取消和其他手指松开不会误领奖', t => {
  const g = stage(t)
  const head = room.toScreen(0, 0.85, 0.3, g.b.board)
  const ball = room.toScreen(0.97, 0.119, 0.8, g.b.board)
  const bowl = room.toScreen(-0.96, 0.173, 0.8, g.b.board)
  g.send('down', ball, 1)
  g.send('move', head, 1)
  g.send('up', head, 2)
  g.step(3)
  g.scene.blur()
  g.send('up', head, 1)
  g.send('down', bowl)
  g.send('cancel', bowl)
  g.send('up', bowl)
  g.step(3)
  assert.equal(g.adventure.load().bond, 0)
  for (const target of [ball, bowl, head]) {
    g.send('down', target)
    g.send('move', { x: head.x - 16, y: head.y })
    g.step(0.1)
    g.send('up', head)
    g.step(3)
  }
  assert.equal(g.adventure.load().bond, 3)
})
