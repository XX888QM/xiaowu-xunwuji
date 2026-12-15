const test = require('node:test')
const assert = require('node:assert/strict')
const { bindPointer } = require('../input')
const { createMotion } = require('../motion')
const room = require('../room3d')
const { createPlayScene, layoutPlay, stageTitle } = require('./play')
const { layoutMap } = require('./room-map')

const width = 390
const height = 844
const safe = { top: 20, bottom: 18, left: 0, right: 0 }
const layout = layoutPlay(width, height, safe, 1, true)

function touch(id, x, y) {
  return { identifier: id, clientX: x, clientY: y }
}

function center(id, box) {
  return touch(id, box.x + box.w / 2, box.y + box.h / 2)
}

function wxTouches(t, receive) {
  const previous = global.wx
  const handlers = {}
  global.wx = {
    onTouchStart: function (fn) { handlers.down = fn },
    onTouchMove: function (fn) { handlers.move = fn },
    onTouchEnd: function (fn) { handlers.up = fn },
    onTouchCancel: function (fn) { handlers.cancel = fn },
  }
  const unbind = bindPointer({ kind: 'wx' }, receive)
  t.after(function () {
    unbind()
    if (previous === undefined) delete global.wx
    else global.wx = previous
  })
  return function emit(type, touches, changedTouches = touches) {
    handlers[type]({ touches: touches, changedTouches: changedTouches })
  }
}

function stage(t, configure) {
  let now = 0
  let picture = null
  const labels = []
  const textPositions = new Map()
  const painted = []
  const toasts = []
  const results = []
  const motion = createMotion()
  const noop = function () {}
  const gradient = { addColorStop: noop }
  const ctx = new Proxy({
    fillText: function (label, x, y) {
      labels.push(label)
      painted.push({ label, x, y })
      textPositions.set(label, { x: x, y: y, color: this.fillStyle })
    },
    measureText: function (label) { return { width: String(label).length * 7 } },
    createLinearGradient: function () { return gradient },
    createRadialGradient: function () { return gradient },
  }, {
    get: function (target, key) { return target[key] || noop },
  })
  const pick = t.mock.method(room, 'pick', function (views, x, y) {
    const item = views.find(function (item) { return !item.found })
    return item ? { item: item, tight: true, vis: { x: x, y: y, size: 30 } } : null
  })
  t.mock.method(room, 'paint', function (_ctx, options) {
    picture = { hintUid: options.hintUid, distance: options.cam.dist }
  })
  const platform = { kind: 'wx', now: function () { return now }, width: width, height: height, safe: safe }
  const app = {
    platform,
    save: {
      load: function () { return { stars: 0 } },
      addClear: function () { return { clearsBy: { checklist: 1 } } },
    },
    motion: motion,
    images: {},
    toastMessage: function (text) { toasts.push(text) },
    openResult: function (result) { results.push(result) },
  }
  const payload = {
    phase: 'formal',
    selectedMode: 'checklist',
    clears: 0,
    level: {
      house: 'classic',
      mode: 'checklist',
      items: [{ id: 'apple', uid: 'apple-0', name: '苹果', ax: 1, ay: 0.7, az: 1, room: 'kitchen', target: true, mine: true }],
    },
  }
  if (configure) configure(app, payload)
  const scene = createPlayScene(app, payload)
  const emit = wxTouches(t, scene.pointer)
  function advanceTime(seconds) {
    now += seconds * 1000
  }
  function tick(frames, dt = 0.05, activeDt = dt, wallDt = activeDt) {
    for (let i = 0; i < frames; i++) {
      advanceTime(wallDt)
      motion.tick(dt)
      scene.update(dt, activeDt)
    }
  }
  function draw() {
    labels.length = 0
    painted.length = 0
    textPositions.clear()
    scene.draw(ctx)
    return picture
  }
  function tap(at) {
    emit('down', [at])
    emit('up', [], [at])
  }
  function tapLabel(label) {
    draw()
    const button = textPositions.get(label)
    assert.ok(button, label)
    tap(touch(0, button.x, button.y))
  }
  function resume() { tapLabel('继续') }
  draw()
  return { scene, emit, advanceTime, tick, draw, tap, tapLabel, resume, pick, labels, textPositions, painted, toasts, results, platform }
}

function travelStage(t) {
  const g = stage(t, function (app, payload) {
    app.platform.storage = new Map()
    app.save.load = () => ({ clearsBy: { checklist: 200 }, stars: 401 })
    payload.clears = 200
    payload.seed = 0
    const base = payload.level.items[0]
    payload.level.items = ['apple', 'apple', 'key', 'pen', 'pen'].map(function (id, i) {
      return { ...base, uid: id + i, id, name: { apple: '苹果', key: '钥匙', pen: '钢笔' }[id] }
    })
  })
  t.mock.method(room, 'canSee', item => item.id === 'pen')
  t.mock.method(room, 'onScreen', item => item.id === 'pen')
  g.tick(42)
  g.draw()
  return g
}

test('集章编号贴在相应盒子上，线索用深色字，主动选盒时以玩家为准', function (t) {
  const g = travelStage(t)
  const L = layoutPlay(width, height, safe, 3, true)
  for (let i = 0; i < 3; i++) {
    const c = L.cells[i]
    assert.ok(g.painted.some(p => p.label === String(i + 1) &&
      p.x >= c.x && p.x < c.x + c.s && p.y >= c.y && p.y < c.y + c.h))
  }
  assert.equal(g.textPositions.get('集章先找苹果，点盒看线索').color, require('../theme').ink)
  g.tap(center(0, L.board))
  g.tick(3)
  g.scene.key('h')
  assert.equal(g.draw().hintUid, 'key2', '当前屏幕只有钢笔，集章第二步仍优先找钥匙')
  g.tick(20)
  const cell = L.cells[2]
  g.tap(touch(0, cell.x + cell.s / 2, cell.y + cell.h / 2))
  g.scene.key('h')
  assert.equal(g.draw().hintUid, 'pen3', '点了钢笔盒后不用再看集章提示')
})

for (const automatic of [false, true]) {
  test((automatic ? '自动提示' : '看一眼') + '亮起时找到了同类另一件，下一步不再圈住上一件', function (t) {
    const g = travelStage(t)
    if (automatic) g.tick(366)
    else g.scene.key('h')
    assert.equal(g.draw().hintUid, 'apple0')
    g.tick(18)
    g.pick.mock.mockImplementation((items, x, y) => ({
      item: items.find(item => item.uid === 'apple1'), tight: true, vis: { x, y, size: 30 },
    }))
    g.tap(center(0, layout.board))
    assert.ok(!g.draw().hintUid)
    g.scene.key('h')
    assert.equal(g.draw().hintUid, 'key2')
  })
}

test('集章时自动提示优先当前步骤；连找数字在限定时间后恢复房间进度', function (t) {
  const g = travelStage(t)
  const point = center(0, layout.board)
  g.tap(point)
  g.tick(4)
  g.tap(point)
  g.draw()
  assert.ok(g.labels.includes('连找 ×2'))
  g.tick(48)
  g.draw()
  assert.ok(g.labels.includes('0/1 间'))
  g.tick(320)
  assert.equal(g.draw().hintUid, 'key2')
})

test('微信缺少 changedTouches 时按消失的编号抬起或取消，编号可重用', function (t) {
  const events = []
  const emit = wxTouches(t, e => events.push(e.type + e.id))
  const a = touch(0, 22, 40)
  const b = touch(1, 42, 60)
  emit('down', [a], null)
  emit('down', [a, b], null)
  emit('up', [a], [])
  emit('cancel', [], null)
  emit('down', [b], null)
  assert.deepEqual(events, ['down0', 'down1', 'up1', 'cancel0', 'down1'])
})

test('读线索、全屋切换和分屏期间均不扣提示次数，飞行途中改尺寸也可以继续点物', function (t) {
  const game = stage(t)
  game.tick(42)
  const cell = layout.cells[0]
  game.tap(touch(0, cell.x + cell.s / 2, cell.y + cell.h / 2))
  game.draw()
  assert.ok(game.labels.includes('去厨房找找苹果'))
  const all = center(0, layout.all)
  game.tap(all)
  game.tick(3)
  game.platform.width = 768
  game.platform.height = 1024
  game.draw()
  game.tick(50)
  game.draw()
  assert.ok(game.labels.includes('厨房'))
  game.platform.width = width
  game.platform.height = height
  const map = game.draw()
  assert.equal(map.distance, room.limits(layout.board.w / layout.board.h).distMax)
  for (const button of layoutMap(layout.board)) assert.ok(game.labels.includes(button.pin.name))
  game.tap(center(0, layoutMap(layout.board).find(b => b.pin.id === 'kitchen')))
  game.tick(50)
  assert.ok(game.draw().distance < map.distance)
  assert.equal(game.pick.mock.callCount(), 0)
  game.tap(center(0, layout.board))
  game.tick(90)
  assert.equal(game.results[0].stats.hintsUsed, 0)
  assert.equal(game.results[0].stats.foundCount, 1)
})

test('微信新增一根手指时只发送那根手指的按下', function (t) {
  const events = []
  const emit = wxTouches(t, function (event) { events.push(event) })
  const first = center(0, layout.board)
  const second = center(1, layout.hint)
  emit('down', [first])
  emit('down', [first, second], [second])
  assert.deepEqual(events.map(function (event) { return [event.type, event.id] }), [['down', 0], ['down', 1]])
})

test('切换窗口漏掉抬手后，新一轮单指按下能取消旧手势，不会永久卡住地图和暂停', function (t) {
  const game = stage(t)
  game.tick(42)
  const first = center(5, layout.hint)
  game.emit('down', [first])
  // 没收到第 5 指的结束事件，新按下时的 touches 只剩新的手指。
  game.tap(center(8, layout.back))
  assert.ok(!game.draw().hintUid)
  assert.ok(game.labels.includes('先停一下'))
  game.resume()
  game.tap(center(10, layout.all))
  game.tick(50)
  game.draw()
  assert.ok(game.labels.includes('客厅'))
})

test('单指编号被复用时取消旧按压，双指真实交叠时保留先按住的手指', function (t) {
  const seen = []
  const emit = wxTouches(t, e => seen.push(e.type + e.id))
  const old = center(0, layout.hint)
  const next = center(0, layout.back)
  const second = center(9, layout.board)
  emit('down', [old])
  emit('down', [next], [next])
  emit('down', [next, second], [second])
  emit('up', [next], [second])
  emit('up', [], [next])
  assert.deepEqual(seen, ['down0', 'cancel0', 'down0', 'down9', 'up9', 'up0'])
})

test('暂停按钮由按下它的手指触发，别的手指滑过来抬起时不触发', function (t) {
  const game = stage(t)
  game.tick(40)
  const other = touch(0, layout.bar.x + layout.bar.w / 2, layout.bar.y + layout.bar.h / 2)
  const owner = center(1, layout.back)
  const moved = touch(0, owner.clientX + 4, owner.clientY)
  game.emit('down', [other])
  game.emit('down', [other, owner], [owner])
  game.emit('move', [moved, owner], [moved])
  game.emit('up', [owner], [moved])
  game.draw()
  assert.ok(!game.labels.includes('先停一下'))
  game.emit('up', [], [owner])
  game.draw()
  if (game.labels.includes('先停一下')) game.resume()
  game.tap(owner)
  game.draw()
  assert.ok(game.labels.includes('先停一下'))
})

test('一根手指按提示时，另一根手指接触画面不会点中物品', function (t) {
  const game = stage(t)
  game.tick(40)
  const button = center(0, layout.hint)
  const item = center(1, layout.board)
  game.emit('down', [button])
  game.emit('down', [button, item], [item])
  game.emit('up', [item], [button])
  game.emit('up', [], [item])
  assert.equal(game.pick.mock.callCount(), 0)
})

for (const interrupted of [false, true]) test((interrupted ? '漏掉按钮抬手并复用编号后，' : '') + '两指缩放改变镜头，抬起双指不会点中物品', function (t) {
  const game = stage(t)
  game.tick(40)
  const before = game.draw().distance
  const mid = center(0, layout.board)
  const left = touch(0, mid.clientX - 40, mid.clientY)
  const right = touch(1, mid.clientX + 40, mid.clientY)
  const spreadLeft = touch(0, mid.clientX - 75, mid.clientY)
  const spreadRight = touch(1, mid.clientX + 75, mid.clientY)
  if (interrupted) game.emit('down', [center(0, layout.hint)])
  game.emit('down', [left, right])
  game.emit('move', [spreadLeft, spreadRight])
  game.emit('up', [], [spreadLeft, spreadRight])
  assert.ok(game.draw().distance < before)
  assert.equal(game.pick.mock.callCount(), 0)
})

test('切后台后即使暂停层还没画出来，点按也不会穿透到物品', function (t) {
  const game = stage(t)
  game.tick(40)
  game.scene.blur()
  game.tap(center(0, layout.board))
  assert.equal(game.pick.mock.callCount(), 0)
  game.draw()
  assert.ok(game.labels.includes('先停一下'))
})

test('微信双指手势取消或被切后台打断后，继续仍可正常点物', function (t) {
  const game = stage(t)
  game.tick(40)
  const left = center(0, layout.board)
  const right = touch(1, left.clientX + 50, left.clientY)
  game.emit('down', [left])
  game.emit('down', [left, right], [right])
  game.emit('cancel', [left], [right])
  game.emit('up', [], [left])
  assert.equal(game.pick.mock.callCount(), 0)

  game.emit('down', [left])
  game.scene.blur()
  game.emit('cancel', [], [left])
  game.resume()
  game.tap(left)
  assert.equal(game.pick.mock.callCount(), 1)
})

test('提示生效期间连点不重复消耗次数，消失后还可以继续使用', function (t) {
  const game = stage(t)
  game.tick(40)
  const hint = center(0, layout.hint)
  game.tap(hint)
  assert.equal(game.draw().hintUid, 'apple-0')
  game.tap(hint)
  game.tick(60)
  assert.equal(game.draw().hintUid, null)
  game.tap(hint)
  assert.equal(game.draw().hintUid, 'apple-0')
  assert.deepEqual(game.toasts, [])
  game.tick(60)
  game.tap(center(0, layout.board))
  game.tick(90)
  assert.equal(game.results[0].stats.hintsUsed, 2)
})

test('成绩按前台游玩的实际时间累计，开场、暂停和结算动画期间不累计', function (t) {
  const game = stage(t)
  game.tick(40)
  game.tick(100, 0.05, 0.1)
  game.scene.blur()
  game.tick(50, 0.05, 0.1)
  game.resume()
  game.tap(center(0, layout.board))
  game.tick(100, 0.05, 0.1)
  assert.equal(game.results.length, 1)
  assert.ok(Math.abs(game.results[0].elapsed - 10) < 1e-6, '结算用时 ' + game.results[0].elapsed)
})

test('继续后的首帧只计恢复后的时间，忽略间隔中已暂停的部分', function (t) {
  const game = stage(t)
  game.tick(40)
  game.tick(20, 0.05, 0.1)
  game.scene.blur()
  game.advanceTime(60)
  game.resume()
  // 前一帧距现在 60.1 秒，其中恢复后只过了 0.1 秒。
  game.tick(1, 0.05, 60.1, 0.1)
  game.tick(1, 0.05, 0.1)
  game.tap(center(0, layout.board))
  game.tick(90)
  assert.equal(game.results.length, 1)
  assert.ok(Math.abs(game.results[0].elapsed - 2.2) < 1e-6, '结算用时 ' + game.results[0].elapsed)
})

test('找齐后连续点按和后续帧只结算一次', function (t) {
  const game = stage(t)
  game.tick(42)
  game.tap(center(0, layout.board))
  game.tap(center(0, layout.board))
  game.tick(200)
  game.tap(center(0, layout.board))
  game.tick(200)
  assert.equal(game.pick.mock.callCount(), 1)
  assert.equal(game.results.length, 1)
  assert.equal(game.results[0].kind, 'win')
  assert.equal(game.results[0].stats.foundCount, 1)
})

test('关数越过 200 时仅正式清单切换自由局标题，暂停重开沿用实际房子、局号和种子', function (t) {
  const level = { mode: 'checklist' }
  assert.equal(stageTitle(level, { phase: 'formal', clears: 199 }), '第 200 关')
  assert.equal(stageTitle(level, { phase: 'daily', clears: 200 }), '每日一房')
  assert.equal(stageTitle({ mode: 'relay' }, { phase: 'formal', seat: 'a', clears: 200 }), '双人接力 · 第 201 关')
  let replay
  const g = stage(t, function (app, payload) {
    payload.seed = 987
    payload.clears = 200
    payload.level.house = 'forest'
    app.openPlay = function (spec) { replay = spec }
  })
  assert.ok(g.labels.includes('自由寻物 · 第 1 局'))
  g.tick(41)
  g.scene.blur()
  g.tapLabel('重开这一局')
  assert.equal(replay.clears, 200)
  assert.equal(replay.seed, 987)
  assert.equal(replay.house, 'forest')
  assert.equal(replay.level, undefined)
})

test('教程欢迎、认识收纳盒、逐件提示、装箱语音和完成卡能连贯走完', function (t) {
  const lines = []
  const sounds = []
  const actions = []
  const g = stage(t, function (app, payload) {
    payload.phase = 'tutorial'
    payload.nextMode = 'checklist'
    payload.level = require('../game/level').buildLevel({ seed: 1, phase: 'tutorial', mode: 'checklist' })
    app.platform.say = key => lines.push(key)
    app.platform.play = key => sounds.push(key)
    app.platform.hush = () => lines.push('hush')
    app.save.clearsFor = () => 200
    app.save.markTutorial = () => actions.push('done')
    app.save.addClear = () => assert.fail('教程不应写入正式成绩')
    app.begin = (mode, skip) => actions.push([mode, skip])
  })
  g.tick(2)
  g.tapLabel('开始练习')
  g.tick(2)
  g.draw()
  const at = center(0, layout.board)
  g.tap(at)
  g.tick(2)
  g.draw()
  assert.equal(g.pick.mock.callCount(), 0)
  for (let i = 0; i < 3; i++) {
    g.tap(at)
    g.tick(4)
    g.draw()
    g.tick(40)
    g.draw()
  }
  g.tick(30)
  g.draw()
  assert.deepEqual(lines, ['welcome', 'shelf', 'point', 'praise1', 'again', 'praise2', 'last', 'done'])
  assert.equal(sounds.filter(x => x === 'open').length, 3)
  assert.equal(sounds.filter(x => x === 'close').length, 3)
  assert.equal(sounds.filter(x => x === 'win').length, 1)
  assert.deepEqual(actions, ['done'])
  g.tapLabel('开始自由寻物')
  assert.deepEqual(actions, ['done', ['checklist', true]])
  assert.equal(g.results.length, 0)
  g.scene.destroy()
  assert.equal(lines.at(-1), 'hush')
})

test('中途跳过教程仍收集本局已找到的物品，第一次进入所选模式并跳过重复引导', function (t) {
  const actions = []
  const voice = []
  const g = stage(t, function (app, payload) {
    payload.phase = 'tutorial'
    payload.nextMode = 'mismatch'
    app.platform.say = key => voice.push(key)
    payload.level = require('../game/level').buildLevel({ seed: 1, phase: 'tutorial', mode: 'checklist' })
    app.save.collect = ids => actions.push(ids)
    app.save.markTutorial = () => actions.push('done')
    app.begin = (mode, skip) => actions.push([mode, skip])
  })
  g.scene.key('Enter')
  g.scene.key('Enter')
  g.tap(center(0, layout.board))
  g.tick(2)
  assert.deepEqual(voice, ['praise1'])
  g.tapLabel('跳过 ›')
  g.tick(60)
  assert.deepEqual(voice, ['praise1'], '离开后的预热期间，不再播放下一条教程语音')
  assert.deepEqual(actions, [['apple'], 'done', ['mismatch', true]])
})

test('最后一件装箱时跳过教程，下一局加载期间旧场景继续更新也不会重复结算', function (t) {
  const actions = []
  const g = stage(t, function (app, payload) {
    payload.phase = 'tutorial'
    payload.nextMode = 'checklist'
    app.save.collect = ids => actions.push(ids)
    app.save.markTutorial = () => actions.push('done')
    app.save.clearsFor = () => 0
    app.begin = (mode, skip) => actions.push([mode, skip])
  })
  g.scene.key('Enter')
  g.scene.key('Enter')
  g.tap(center(0, layout.board))
  g.tapLabel('跳过 ›')
  g.tick(90, 0.05, 0)
  assert.deepEqual(actions, [['apple'], 'done', ['checklist', true]])
})

for (const mode of ['mismatch', 'relay']) {
  test(mode + ' 初次进入显示玩法卡，过早点击不穿透，关卡开始后才计时', function (t) {
    const seen = new Map()
    const g = stage(t, function (app, payload) {
      payload.selectedMode = mode
      payload.level.mode = mode
      payload.seed = 1
      app.platform.storage = seen
    })
    const at = center(0, layout.board)
    assert.ok(g.labels.includes('知道了，开始找'))
    g.tap(at)
    assert.equal(g.pick.mock.callCount(), 0)
    assert.equal(seen.size, 0)
    g.tick(30)
    g.tap(at)
    assert.equal(seen.size, 1)
    g.tick(5)
    g.tap(at)
    g.tick(18)
    g.draw()
    g.tick(64)
    assert.equal(g.results.length, 1)
    assert.equal(g.results[0].kind, mode === 'relay' ? 'relay-offer' : 'win')
    assert.equal(g.results[0].elapsed, 0.25)
  })
}

test('机会用完先巡视，跳过和后续帧不会重复收图鉴或结算', function (t) {
  const collected = []
  const g = stage(t, function (app, payload) {
    payload.clears = 200
    payload.seed = 9527
    payload.level.showMistakes = true
    payload.level.maxMistakes = 1
    const apple = payload.level.items[0]
    payload.level.items.push(Object.assign({}, apple, { uid: 'apple-1' }), { uid: 'book', id: 'book' })
    app.save.collect = ids => collected.push(ids)
    app.save.addClear = () => assert.fail('失败不应增加通关进度')
  })
  const at = center(0, layout.board)
  g.tick(41)
  g.tap(at)
  g.pick.mock.mockImplementation(function (items, x, y) {
    const book = items.find(item => item.uid === 'book')
    return { item: book, tight: true, vis: { x, y, size: 30 } }
  })
  g.tap(at)
  g.tick(3)
  g.draw()
  assert.ok(g.labels.includes('机会用完'))
  g.tick(40)
  g.draw()
  assert.ok(g.labels.includes('还差这几个 · 点一下跳过'))
  g.tap(at)
  g.tap(at)
  g.tick(100)
  assert.deepEqual(collected, [['apple']])
  assert.equal(g.results.length, 1)
  assert.equal(g.results[0].kind, 'lose')
  assert.equal(g.results[0].replay.clears, 200)
  assert.equal(g.results[0].stats.mistakes, 1)
})

test('网页预览批量找齐超过 16 件时，最后一件落箱后只庆祝一次', function (t) {
  const sounds = []
  const g = stage(t, function (app, payload) {
    app.platform.kind = 'web'
    app.platform.play = sound => sounds.push(sound)
    const apple = payload.level.items[0]
    payload.level.items = Array.from({ length: 22 }, (_, i) => Object.assign({}, apple, { uid: 'apple-' + i }))
  })
  g.scene.key('f')
  g.scene.key('n')
  g.tick(5)
  g.draw()
  assert.equal(sounds.includes('win'), false)
  g.tick(10)
  g.draw()
  assert.equal(sounds.filter(s => s === 'win').length, 1)
  assert.equal(g.results.length, 0)
  g.tick(100)
  assert.equal(g.results.length, 1)
  assert.equal(g.results[0].stats.foundCount, 22)
})

test('自由局开宝箱按原编号只发一次奖励，重叠的杂物宽容圈仍能点中目标', function (t) {
  const opened = []
  const g = stage(t, function (app, payload) {
    payload.clears = 209
    payload.seed = 125
    payload.level.showMistakes = true
    payload.level.maxMistakes = 1
    payload.level.items.push({ uid: 'bonus', id: 'chest', bonus: true }, { uid: 'extra', id: 'book' })
    app.save.openChest = function (index) {
      opened.push(index)
      return { fresh: true }
    }
  })
  const at = center(0, layout.board)
  let target = 'bonus'
  g.pick.mock.mockImplementation(function (views, x, y) {
    const item = views.find(item => item.uid === target) || views[0]
    return { item, tight: item.uid !== 'extra', vis: { x, y, size: 30 } }
  })
  g.tick(40)
  g.tap(at)
  g.tap(at)
  assert.deepEqual(opened, [209])
  assert.equal(g.toasts.length, 1)
  target = 'extra'
  g.tap(at)
  g.tick(90)
  assert.equal(g.results.length, 1)
  assert.equal(g.results[0].stats.foundCount, 1)
  assert.equal(g.results[0].stats.mistakes, 0)
  assert.deepEqual(g.results[0].stats.foundIds, ['apple'])
})
