const test = require('node:test')
const assert = require('node:assert/strict')
const { createDailyScene, layoutDaily } = require('./daily')
const { fresh } = require('../game/storage')
const { dayKey, DAILY_CLEARS } = require('../game/progress')
const { scheduledHouse } = require('../world/houses/index')

const sizes = [[320, 568, 92, 34], [360, 640, 90, 20], [375, 667, 62, 0], [390, 844, 92, 34], [430, 932, 92, 34], [768, 1024, 64, 20]]

function stage(daily, allowed, joined = true) {
  const noop = () => {}
  const calls = []
  const labels = new Map()
  const ctx = new Proxy({
    measureText: text => ({ width: String(text).length * 12 }),
    fillText: (text, x, y) => labels.set(String(text), { x, y }),
    createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (o, key) => o[key] || noop })
  const rank = allowed === 'web' ? undefined : {
    supported: allowed !== 'old', check: done => done(allowed), join: (denied, done) => { calls.push(['join', denied]); done(joined) },
    report: (record, done) => { calls.push(['report', record]); done() }, show: (box, day) => calls.push(['show', day]), hide: () => calls.push(['hide']),
  }
  const app = {
    platform: { width: 390, height: 844, safe: { top: 92, bottom: 34 }, rank, setShare: card => { app.menu = card }, share: card => calls.push(['share', card]) },
    images: {}, save: { load: () => ({ ...fresh(), daily }) }, prepareNext: noop,
    openPlay: spec => calls.push(['play', spec]), openHome: () => calls.push(['home']), toastMessage: text => calls.push(['toast', text]),
  }
  const scene = createDailyScene(app)
  function draw(dt = 0.5) {
    labels.clear()
    scene.update(dt)
    scene.draw(ctx)
  }
  function tap(text) {
    const at = labels.get(text)
    scene.pointer({ type: 'down', ...at })
    scene.pointer({ type: 'up', ...at })
  }
  draw()
  return { app, scene, calls, labels, draw, tap }
}

test('今日难题页在各种屏幕上按钮不重叠，热区够大，榜单至少放得下两行', function () {
  for (const [w, h, top, bottom] of sizes) {
    const b = layoutDaily(w, h, { top, bottom })
    for (const box of [b.back, b.go, b.share, b.join]) {
      assert.ok(box.w >= 44 && box.h >= 44)
      assert.ok(box.x >= 0 && box.x + box.w <= w && box.y >= top && box.y + box.h <= h - bottom)
    }
    assert.ok(b.go.x + b.go.w < b.share.x)
    assert.ok(b.list.h >= 104, w + 'x' + h)
    assert.ok(b.join.y + b.join.h <= b.panel.y + b.panel.h && b.panel.y + b.panel.h < b.go.y)
  }
})

test('所有人开同一关，没有成绩也能发群里挑战', function () {
  const g = stage(null, 'web')
  assert.ok(g.labels.has('在微信里打开就能和好友比'))
  g.tap('发群里挑战')
  g.tap('开始挑战')
  assert.match(g.calls[0][1].title, /看谁先找齐/)
  assert.deepEqual(g.calls[0][1], g.app.menu)
  const spec = g.calls[1][1]
  assert.equal(spec.clears, DAILY_CLEARS)
  assert.equal(spec.house, scheduledHouse({ phase: 'daily', day: dayKey() }))
})

test('点了同意才显示好友排名，进页先补传成绩，开局和离开时收起榜单', function () {
  const day = dayKey()
  const daily = { lastDate: day, best: 88.4, clears: DAILY_CLEARS, streak: 1, house: scheduledHouse({ phase: 'daily', day }) }
  const g = stage(daily, undefined)
  g.draw()
  assert.deepEqual(g.calls, [])
  assert.match(g.app.menu.title, /88\.4 秒/)
  g.tap('看好友排名')
  g.draw()
  assert.deepEqual(g.calls.map(c => c[0]), ['join', 'report', 'show'])
  assert.deepEqual(g.calls[1][1], daily)
  g.tap('再刷一次')
  g.draw()
  assert.deepEqual(g.calls.slice(3).map(c => c[0]), ['hide', 'play'])
  g.scene.destroy()
  assert.equal(g.calls.at(-1)[0], 'hide')
  const denied = stage(null, false)
  denied.tap('去设置里打开')
  assert.deepEqual(denied.calls[0], ['join', true])
  const failed = stage(null, undefined, null)
  failed.tap('看好友排名')
  assert.deepEqual(failed.calls.map(c => c[0]), ['join', 'toast'])
  assert.ok(stage(null, 'old').labels.has('升级微信后就能看好友排名'))
})
