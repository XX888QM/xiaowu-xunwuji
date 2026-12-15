const test = require('node:test')
const assert = require('node:assert/strict')
const { createSettingsScene, layoutSettings, toggles } = require('./settings')
const { createCollectionScene } = require('./collection')
const { createAchievementsScene } = require('./achievements')
const { createDecorScene, layoutDecor } = require('./decor')
const { PAGES } = require('./legal')
const { fresh } = require('../game/storage')
const decor = require('../game/decor')
const room = require('../room3d')

const sizes = [[320, 568, 92, 34], [375, 667, 62, 20], [390, 844, 92, 34], [430, 932, 92, 34], [768, 1024, 64, 20]]

test('设置和装修在小屏和大屏保留完整点击区，家具选项不盖住小屋', function () {
  for (const [w, h, top, bottom] of sizes) {
    const safe = { top, bottom }
    const s = layoutSettings(w, h, safe, toggles({}))
    const d = layoutDecor(w, h, safe)
    assert.ok(d.board.y + d.board.h <= d.chips[0].y)
    for (const controls of [[s.back, ...s.rows, ...s.links, s.button], [d.back, d.share, ...d.chips, ...d.cards, d.act]]) {
      controls.forEach((a, i) => {
        assert.ok(a.w >= 44 && a.h >= 44)
        assert.ok(a.x >= 0 && a.x + a.w <= w && a.y >= top && a.y + a.h <= h - bottom)
        for (const b of controls.slice(i + 1)) {
          assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y)
        }
      })
    }
  }
})

function fixture() {
  const noop = () => {}
  const data = fresh()
  const texts = []
  const ctx = new Proxy({
    fillText(text) { texts.push(text) },
    measureText(text) { return { width: String(text).length * 10 } },
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (target, key) => target[key] || noop })
  const app = {
    platform: { width: 320, height: 568, safe: { top: 92, bottom: 34 }, setShare: noop },
    motion: { to: (state, end) => Object.assign(state, end) },
    save: { load: () => data },
    images: {},
  }
  function draw(scene, dt = 0.4) {
    texts.length = 0
    scene.update(dt)
    scene.draw(ctx)
    return texts
  }
  return { app, data, draw, ctx }
}

function tap(scene, box) {
  const point = { x: box.x + box.w / 2, y: box.y + box.h / 2 }
  scene.pointer({ type: 'down', ...point })
  scene.pointer({ type: 'up', ...point })
}

test('设置中开关可切换，三页说明均能滚到最后一节并返回设置', function () {
  const { app, draw } = fixture()
  let music = false
  let closed = false
  app.platform.getSettings = () => ({ music })
  app.platform.setMusic = value => { music = value }
  app.closeSettings = () => { closed = true }
  const scene = createSettingsScene(app)
  const box = layoutSettings(320, 568, app.platform.safe, toggles({}))
  draw(scene)
  tap(scene, box.rows[0])
  assert.equal(music, true)
  for (const [index, id] of ['age', 'privacy', 'about'].entries()) {
    tap(scene, box.links[index])
    assert.ok(draw(scene).includes(PAGES[id].title))
    scene.wheel({ dy: 10000 })
    assert.ok(draw(scene).includes(PAGES[id].blocks.at(-1).head))
    tap(scene, box.back)
    assert.ok(draw(scene).includes('设置'))
  }
  assert.equal(closed, false)
  tap(scene, box.button)
  assert.equal(closed, true)
})

test('图鉴和成就缺少菜单贴纸时仍能查看末行、返回首页', function () {
  for (const [create, title, last] of [[createCollectionScene, '图鉴', '船锚'], [createAchievementsScene, '成就', '称号到顶']]) {
    const { app, data, draw } = fixture()
    data.collection = ['anchor']
    let home = false
    app.openHome = () => { home = true }
    const scene = create(app)
    assert.ok(draw(scene).includes(title))
    scene.wheel({ dy: 10000 })
    assert.ok(draw(scene).includes(last))
    tap(scene, { x: 16, y: 96, w: 48, h: 48 })
    assert.equal(home, true)
  }
})

test('图鉴首屏能点开新入册的贴纸，滑动不误开，滚到底仍保留原格子顺序', function (t) {
  const { app, data, draw } = fixture()
  const stickers = t.mock.method(require('../ui-meta'), 'sticker')
  data.tutorialDone = true
  data.collection = ['penguin', 'anchor']
  data.seen = { anchor: { n: 3, at: '2026-01-02' } }
  app.images.anchor = { width: 64 }
  app.images.penguin = { width: 64 }
  const scene = createCollectionScene(app)
  const first = draw(scene)
  assert.ok(first.includes('我的收藏') && first.includes('去「不速之客」收集稀客'))
  assert.ok(first.indexOf('船锚') < first.indexOf('企鹅'))
  const [, , x, y] = stickers.mock.calls.find(c => c.arguments[1] === app.images.anchor).arguments
  tap(scene, { x, y, w: 0, h: 0 })
  assert.ok(draw(scene).includes('找到过 3 次'))
  scene.key('Escape')
  scene.pointer({ type: 'down', x, y })
  scene.pointer({ type: 'move', x, y: y - 30 })
  scene.pointer({ type: 'up', x, y: y - 30 })
  scene.wheel({ dy: 10000 })
  const end = draw(scene)
  assert.ok(!end.includes('好的') && !end.includes('我的收藏'))
  assert.ok(end.includes('企鹅') && end.indexOf('船锚') > end.indexOf('企鹅'))
  assert.deepEqual(data.collection, ['penguin', 'anchor'])
})

test('图鉴只认按下的手指，横滑折返、取消和切后台均不触发贴纸或关闭详情', function (t) {
  const { app, data, draw } = fixture()
  const stickers = t.mock.method(require('../ui-meta'), 'sticker')
  data.collection = ['ladybug']
  app.images.ladybug = { width: 64 }
  const scene = createCollectionScene(app)
  draw(scene)
  const [, , x, y] = stickers.mock.calls.find(c => c.arguments[1] === app.images.ladybug).arguments
  const send = (type, id, dx = 0) => scene.pointer({ type, id, x: x + dx, y })
  send('down', 1, -100)
  send('down', 2)
  send('move', 1)
  send('up', 1)
  assert.ok(!draw(scene).includes('好的'))
  send('up', 2)
  send('down', 1)
  send('move', 1, 55)
  send('move', 1)
  send('up', 1)
  assert.ok(!draw(scene).includes('好的'))
  send('down', 1)
  send('cancel', 1)
  send('up', 1)
  send('down', 1)
  scene.blur()
  send('up', 1)
  assert.ok(!draw(scene).includes('好的'))
  send('down', 3)
  send('up', 2)
  assert.ok(!draw(scene).includes('好的'))
  send('up', 3)
  assert.ok(draw(scene).includes('好的'))
  const outside = type => scene.pointer({ type, id: 3, x: 2, y: 2 })
  outside('down')
  scene.pointer({ type: 'up', id: 4, x: 2, y: 2 })
  assert.ok(draw(scene).includes('好的'))
  outside('cancel')
  outside('up')
  assert.ok(draw(scene).includes('好的'))
  outside('down')
  outside('up')
  assert.ok(!draw(scene).includes('好的'))
})

test('图鉴菜单图等比绘制，图片缺高度时退回书本图标和企鹅贴纸', function () {
  const { app, data, draw, ctx } = fixture()
  data.tutorialDone = true
  const album = { width: 139, height: 164 }
  const guest = { width: 137, height: 164 }
  app.images = { 'menu-album': album, 'menu-guest': guest, penguin: { width: 64 } }
  const sizes = new Map()
  ctx.drawImage = (img, x, y, w, h) => sizes.set(img, [w, h])
  const scene = createCollectionScene(app)
  draw(scene)
  for (const [img, size] of [[album, 52], [guest, 40]]) {
    const [w, h] = sizes.get(img)
    assert.ok(Math.abs(w / h - img.width / img.height) < 1e-6)
    assert.equal(h, size)
  }
  sizes.clear()
  delete album.height
  delete guest.height
  draw(scene)
  assert.ok(!sizes.has(album) && !sizes.has(guest))
  assert.deepEqual(sizes.get(app.images.penguin), [40, 40])
})

test('收藏条最多显示最近入册的五件，跳过旧档摆件，空图鉴和集齐时隐藏', function () {
  const { app, data, draw } = fixture()
  const all = require('../game/progress').COLLECTABLE.map(item => item.id)
  for (const collection of [[], ['mug'], all]) {
    data.collection = collection
    assert.ok(!draw(createCollectionScene(app)).includes('我的收藏'))
  }
  data.collection = all.slice(-6).concat('mug')
  const labels = draw(createCollectionScene(app))
  const start = labels.indexOf('点贴纸看详情') + 1
  assert.deepEqual(labels.slice(start, start + 5), ['船锚', '草莓', '章鱼', '瓢虫', '蘑菇'])
  assert.ok(!labels.includes('企鹅'))
})

test('试摆挂画时窄屏分享按钮靠右收窄，原先的 96×44 点击区仍可用', function (t) {
  let tx
  t.mock.method(room, 'paint', (_, opts) => { tx = opts.cam.tx })
  const card = t.mock.method(require('../draw'), 'card')
  for (const [width, height, top, bottom] of [...sizes, [320, 568, 62, 20], [320, 568, 20, 18], [350, 568, 20, 18], [351, 568, 20, 18], [355, 620, 62, 20], [360, 640, 90, 20]]) {
    const { app, draw } = fixture()
    const safe = { top, bottom }
    let shares = 0
    Object.assign(app.platform, { width, height, safe, share() { shares++ } })
    const scene = createDecorScene(app)
    const { chips, cards, share, shareFace } = layoutDecor(width, height, safe)
    draw(scene, 0)
    tap(scene, chips.find(c => c.id === 'art'))
    tap(scene, cards[0])
    card.mock.resetCalls()
    assert.ok(draw(scene, 11.78).includes('试摆中'))
    assert.ok(tx < -0.0999)
    assert.deepEqual([share.w, share.h], [96, 44])
    assert.ok(shareFace.w >= 76 && shareFace.w <= 96)
    if (width <= 355) assert.ok(shareFace.w <= 79)
    if (width >= 390) assert.equal(shareFace.w, 96)
    assert.equal(shareFace.x + shareFace.w, share.x + share.w)
    const face = card.mock.calls.find(c => c.arguments[2] === share.y)
    assert.deepEqual(face.arguments.slice(1, 5), [shareFace.x, share.y, shareFace.w, 44])
    tap(scene, { ...share, w: 2 })
    assert.equal(shares, 1)
  }
})

test('装修试摆不扣星，点击买下后更新使用状态和余额，切换已购风格不重复扣星', function (t) {
  t.mock.method(room, 'paint', () => {})
  const { app, data, draw } = fixture()
  data.stars = 8
  app.save.buyDecor = (slot, style) => ({ data, result: decor.buy(data, slot, style) })
  const scene = createDecorScene(app)
  const box = layoutDecor(320, 568, app.platform.safe)
  draw(scene)
  for (const card of box.cards.slice(0, 2)) {
    const before = decor.wallet(data)
    tap(scene, card)
    assert.ok(draw(scene).includes('试摆中'))
    assert.equal(decor.wallet(data), before)
    tap(scene, { ...box.act, w: (box.act.w - 8) / 2 })
    scene.update(3)
    assert.ok(draw(scene).includes('使用中'))
    assert.equal(data.decor.on.wall, card.id)
  }
  tap(scene, box.cards[0])
  assert.equal(data.decor.on.wall, box.cards[0].id)
  assert.equal(data.decor.spent, 8)
})
