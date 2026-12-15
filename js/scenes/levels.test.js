const test = require('node:test')
const assert = require('node:assert/strict')
const { createLevelsScene, layoutLevels, cellCount } = require('./levels')
const { createSave, fresh } = require('../game/storage')

const sizes = [[320, 568, 92, 34], [375, 667, 62, 20], [390, 844, 92, 34], [430, 932, 92, 34], [768, 1024, 64, 20]]

function stage(n, size = sizes[0], legacy = false, save) {
  const [width, height, top, bottom] = size
  const safe = { top, bottom }
  const data = fresh()
  data.clearsBy = { checklist: n, mismatch: 3 }
  data.tutorialDone = true
  if (!legacy) {
    data.levels = { checklist: {}, mismatch: { 0: { stars: 2 } } }
    for (let i = 0; i < n; i++) data.levels.checklist[i] = { stars: 3, best: 12.3 }
    data.stars = n * 3 + 2
  }
  const calls = []
  const scene = createLevelsScene({
    platform: { width, height, safe },
    save: save || {
      load: () => data,
      setSkin: id => { calls.push(['skin', id]); data.skin = id; return data },
    },
    begin: mode => calls.push(['begin', mode]),
    openPlay: spec => calls.push(['replay', spec.selectedMode, spec.clears]),
    openFree: () => calls.push(['free']),
    openHome: () => calls.push(['home']),
    toastMessage: message => calls.push(['toast', message]),
  }, 'mismatch')
  const labels = new Map()
  const noop = () => {}
  const ctx = new Proxy({
    fillText(text, x, y) { labels.set(text, { x, y }) },
    measureText(text) { return { width: String(text).length * 9 } },
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (target, key) => target[key] || noop })
  function draw() {
    labels.clear()
    scene.update(0.4)
    scene.draw(ctx)
  }
  function tap(p) {
    scene.pointer({ ...p, type: 'down' })
    scene.pointer({ ...p, type: 'up' })
  }
  draw()
  return { scene, calls, labels, draw, tap, box: layoutLevels(width, height, safe, n) }
}

test('关卡地图仅展示主线 200 格，当前关首次定位可见，通关后自由寻物另列', function () {
  for (const size of sizes) {
    for (const n of [0, 5, 89, 199, 200, 210]) {
      const { labels, calls, tap, box } = stage(n, size)
      assert.equal(cellCount(n), 200)
      assert.equal(box.count, 200)
      assert.equal(box.cols, 5)
      assert.equal(!!box.free, n >= 200)
      assert.ok(box.grid.y + box.grid.h < box.shelf.y)
      assert.ok(box.shelf.y + box.shelf.h <= size[1] - size[3])
      assert.ok(box.tiles.every(tile => tile.w >= 44 && tile.h >= 44))
      const done = Math.min(n, 200)
      assert.ok(labels.has('主线 ' + done + '/200 关'))
      assert.ok(labels.has('主线星 ' + done * 3 + '/600'))
      assert.ok(labels.has('总星 ' + (n * 3 + 2)))
      assert.ok(!labels.has('201'))
      const focus = labels.get(String(Math.min(n + 1, 200)))
      assert.ok(focus.y > box.grid.y && focus.y < box.grid.y + box.grid.h)
      tap(focus)
      if (n < 200) {
        assert.deepEqual(calls, [['begin', 'checklist']])
        assert.ok(!labels.has('自由寻物'))
      } else {
        assert.ok(labels.has('已完成 ' + (n - 200) + ' 局'))
        assert.ok(box.free.h >= 44 && box.free.y + box.free.h < box.grid.y)
        tap(labels.get('自由寻物'))
        assert.deepEqual(calls, [['replay', 'checklist', 199], ['free']])
      }
    }
  }
})

test('老档过关无星仍可补星，锁定关和锁定皮肤只提示，已解锁皮肤可换', function () {
  const { draw, tap, calls, labels, box } = stage(1, sizes[0], true)
  assert.ok(labels.has('主线星 0/600') && labels.has('总星 0') && labels.has('拿星'))
  tap(labels.get('1'))
  tap(labels.get('3'))
  tap(labels.get('150 星'))
  draw()
  assert.ok(labels.has('差 150 星解锁「金宝盒」'))
  tap(box.back)
  assert.deepEqual(calls, [['replay', 'checklist', 0], ['toast', '先过第 2 关才能解锁'], ['home']])
  const free = stage(210, sizes[0], true)
  assert.ok(free.labels.has('主线星 0/600') && free.labels.has('已完成 10 局'))
  const rich = stage(200)
  rich.tap(rich.labels.get('金宝盒'))
  assert.deepEqual(rich.calls, [['skin', 'gold']])
})

test('拖动不误进关，滚回起点仍能重玩，松手离开自由入口不跳转', function () {
  const { scene, calls, draw, tap, labels } = stage(210)
  const p = labels.get('200')
  scene.pointer({ ...p, type: 'down' })
  scene.pointer({ x: p.x, y: p.y + 20, type: 'move' })
  scene.pointer({ x: p.x, y: p.y + 20, type: 'up' })
  scene.pointer({ ...labels.get('自由寻物'), type: 'down' })
  scene.pointer({ ...p, type: 'up' })
  assert.deepEqual(calls, [])
  scene.wheel({ dy: -10000 })
  draw()
  assert.ok(labels.has('第 1–10 关') && labels.has('30/30'))
  tap(labels.get('1'))
  assert.deepEqual(calls, [['replay', 'checklist', 0]])
})

test('另一实例通关第 200 关后，换皮肤同步刷新总星、主线星、分段和关卡记录', function () {
  const checklist = {}
  for (let i = 0; i < 199; i++) checklist[i] = { stars: 3 }
  let raw = JSON.stringify({ clears: 199, levels: { checklist }, tutorialDone: true })
  const memory = { get: () => raw, set: (_, value) => { raw = value } }
  const a = createSave(memory)
  const b = createSave(memory)
  const { draw, tap, labels } = stage(199, sizes[2], false, a)
  assert.ok(labels.has('主线星 597/600') && labels.has('27/30'))
  b.beginRound({ mode: 'checklist', phase: 'formal', clears: 199 })
  b.addClear('checklist', 42, 0, { mistakes: 0, hintsUsed: 0 })
  tap(labels.get('原木盒'))
  draw()
  assert.equal(a.load().skin, 'wood')
  assert.ok(labels.has('总星 600') && labels.has('主线 200/200 关') && labels.has('自由寻物'))
  assert.ok(labels.has('主线星 600/600') && labels.has('30/30') && !labels.has('27/30'))
  assert.ok(labels.has('42.0 秒') && !labels.has('拿星'))
})
