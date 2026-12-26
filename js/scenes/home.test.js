const test = require('node:test')
const assert = require('node:assert/strict')
const { createHomeScene, layoutHome } = require('./home')
const { createCollectionScene } = require('./collection')
const { COLLECTABLE, dayKey } = require('../game/progress')
const { fresh } = require('../game/storage')

test('解锁前后主线和顶栏位置不变，四至五个玩法同排且触控区互不覆盖', function () {
  for (const [w, h, top, bottom] of [[320, 568, 62, 20], [375, 667, 62, 0], [390, 844, 92, 34], [430, 932, 92, 34], [768, 1024, 60, 20]]) {
    const before = layoutHome(w, h, { top, bottom }, false)
    const after = layoutHome(w, h, { top, bottom }, true)
    assert.equal(before.mismatch, null)
    for (const id of ['header', 'card', 'main', 'levels', 'help', 'settings', 'stars', 'ach', 'preview']) {
      assert.deepEqual(after[id], before[id])
    }
    for (const box of [before, after]) {
      const controls = ['stars', 'ach', 'help', 'settings', 'adventure', 'main', 'levels', 'daily', 'relay', 'mismatch', 'home', 'album']
        .map(key => box[key]).filter(Boolean)
      assert.ok(box.preview.h >= 145)
      assert.ok(box.preview.y + box.preview.h <= box.card.y)
      assert.ok(box.main.w >= 185 && box.levels.w >= 50)
      controls.forEach((a, i) => {
        assert.ok(a.w >= 44 && a.h >= 44 && a.x >= 0 && a.y >= top && a.x + a.w <= w && a.y + a.h <= h - bottom)
        for (const b of controls.slice(i + 1)) {
          assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y || b.y + b.h <= a.y)
        }
      })
    }
  }
})

// 记录绘制位置，按画面上的文字点按。
function stage(createScene, tutorialDone, collection, daily = null, clears = 6) {
  const noop = () => {}
  const calls = []
  const labels = new Map()
  const ctx = new Proxy({
    fillText(text, x, y) {
      labels.set(text, { x, y, size: parseInt(this.font.split(' ')[1]), width: this.measureText(text).width })
    },
    measureText(text) {
      // 中文按全角估算，数字约占六成字宽。
      const em = Array.from(String(text)).reduce((n, c) => n + (c === ' ' ? 0.3 : /[0-9/]/.test(c) ? 0.6 : 1), 0)
      return { width: parseInt(this.font.split(' ')[1]) * em }
    },
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (target, key) => target[key] || noop })
  const scene = createScene({
    platform: { width: 320, height: 568, safe: { top: 62, bottom: 20 }, setBgm: noop },
    save: { load: () => ({ ...fresh(), tutorialDone, daily, collection, clearsBy: { checklist: clears, mismatch: 2 } }) },
    images: { penguin: { width: 256 } },
    openAdventure: key => calls.push(key),
    openMismatch: () => calls.push('mismatch'),
    openFree: () => calls.push('free'),
    openDecor: () => calls.push('decor'),
    openRelay: () => calls.push('relay'),
    openDaily: () => calls.push('daily'),
    openCollection: () => calls.push('album'),
    openTutorial: () => calls.push('help'),
    openSettings: () => calls.push('settings'),
    begin: mode => calls.push(mode),
    toastMessage: text => calls.push(text),
  })
  function draw() {
    labels.clear()
    scene.draw(ctx)
  }
  function tap(point) {
    scene.pointer({ type: 'down', ...point })
    scene.pointer({ type: 'up', ...point })
  }
  draw()
  return { scene, draw, labels, tap, calls }
}

test('320 宽首页各状态的居中文字在各自按钮内，顶栏和底部入口分别响应', function () {
  const lastDate = dayKey(new Date())
  for (const [done, daily, caption] of [[false, null, '先过教程'], [true, null, '今日未玩'], [true, { lastDate, streak: 1 }, '今日已玩'], [true, { lastDate, streak: 365 }, '连续365天']]) {
    const boxes = layoutHome(320, 568, { top: 62, bottom: 20 }, done)
    const { labels, tap, calls } = stage(createHomeScene, done, COLLECTABLE.map(item => item.id), daily)
    const rows = [['daily', '今日难题', caption], ['album', '图鉴', '98/98']]
    if (done) rows.push(['relay', '双人接力', '一人一半'], ['mismatch', '不速之客', '稀客 12/12'], ['home', '我的小屋', '星星装修'])
    for (const [id, title, subtitle] of rows) {
      const box = boxes[id]
      for (const text of [title, subtitle]) {
        const label = labels.get(text)
        assert.ok(label.size >= (text === title ? 13 : 10), text)
        assert.ok(label.x - label.width / 2 >= box.x + 2 && label.x + label.width / 2 <= box.x + box.w - 2, text)
      }
    }
    for (const box of [boxes.daily, boxes.album, boxes.help, boxes.settings]) {
      tap({ x: box.x + box.w / 2, y: box.y + box.h / 2 })
    }
    assert.deepEqual(calls, ['daily', 'album', 'help', 'settings'])
  }
})

test('首页新玩家和 200 关后的老玩家均可独立打开奇遇手册', () => {
  for (const n of [0, 199, 200, 381]) {
    const g = stage(createHomeScene, n > 0, [], null, n)
    g.tap(g.labels.get('小屋奇遇'))
    assert.deepEqual(g.calls, ['book'])
  }
})

test('首页只在教程结束后开放稀客挑战，主线仍走清单，稀客不重复计数', function () {
  const locked = stage(createHomeScene, false, [])
  assert.ok(!locked.labels.has('不速之客'))
  locked.tap({ x: 160, y: 200 })
  assert.deepEqual(locked.calls, [])

  const home = stage(createHomeScene, true, ['penguin', 'frog', 'frog', 'mug'])
  assert.ok(home.labels.has('稀客 2/12'))
  for (const text of ['双人接力', '不速之客', '我的小屋', '开始第 7 关']) home.tap(home.labels.get(text))
  assert.deepEqual(home.calls, ['relay', 'mismatch', 'decor', 'checklist'])
})

test('首页只看清单进度，200 关起点击或回车都去自由选房，不再显示第 201 关', function () {
  for (const n of [199, 200, 209, 423]) {
    const { labels, calls, tap, scene } = stage(createHomeScene, true, [], null, n)
    const free = n >= 200
    const button = labels.get(free ? '选择小屋' : '开始第 200 关')
    assert.ok(button)
    assert.ok(!labels.has('第 201 / 200 关'))
    if (free) assert.ok(Array.from(labels.keys()).some(text => text.includes('第 ' + (n - 199) + ' 局')))
    tap(button)
    scene.key('Enter')
    assert.deepEqual(calls, free ? ['free', 'free'] : ['checklist', 'checklist'])
  }
})

test('启动后房屋分包晚到，首页会刷新为实际开局的小屋', function (t) {
  const houses = require('../world/houses/index')
  const extra = houses.HOUSES.splice(1)
  t.after(() => houses.register(extra))
  t.mock.method(require('../room3d'), 'available', () => false)
  const game = stage(createHomeScene, true, [], null, 1)
  assert.ok(game.labels.has('温馨小屋'))
  houses.register(extra)
  game.scene.update(1 / 60)
  game.draw()
  assert.ok(game.labels.has('海边小屋'))
  assert.ok(!game.labels.has('温馨小屋'))
  game.tap(game.labels.get('开始第 2 关'))
  assert.deepEqual(game.calls, ['checklist'])
})

test('图鉴稀客空格指向正确玩法，快捷按钮受教程限制，普通格仍能看详情', function () {
  const collection = COLLECTABLE.map(item => item.id).filter(id => id !== 'anchor' && id !== 'pen')
  for (const done of [false, true]) {
    const { scene, labels, draw, tap, calls } = stage(createCollectionScene, done, collection)
    const shortcut = labels.get('去「不速之客」收集稀客')
    assert.equal(!!shortcut, done)
    tap(labels.get('？'))
    assert.match(calls.pop(), /房子里/)
    tap(labels.get('电脑'))
    scene.update(0.4)
    draw()
    assert.ok(labels.has('好的'))
    tap(labels.get('好的'))
    scene.wheel({ dy: 10000 })
    draw()
    assert.ok(!labels.has('好的'))
    tap(labels.get('？'))
    assert.match(calls.pop(), done ? /不速之客.*稀客/ : /完成新手教程.*不速之客/)
    if (done) tap(shortcut)
    assert.deepEqual(calls, done ? ['mismatch'] : [])
  }
})
