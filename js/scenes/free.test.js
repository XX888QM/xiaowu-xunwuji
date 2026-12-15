const test = require('node:test')
const assert = require('node:assert/strict')
const { createFreeScene, layoutFree } = require('./free')
const { layoutPassport } = require('./passport')
const { HOUSES } = require('../game/achievements')
const { ITEMS } = require('../game/items')
const { LEVEL_COUNT } = require('../game/plan')
const { createSave } = require('../game/storage')
const { buildRound, roundOf, resolveSeed } = require('../game/round-spec')
const { routeFor } = require('../game/souvenirs')
const houses = require('../world/houses/index')

const viewports = [
  [320, 568, 20, 18], [320, 568, 62, 20], [320, 568, 92, 34],
  [375, 667, 62, 20], [390, 844, 92, 34], [430, 932, 92, 34], [768, 1024, 60, 34],
]
const saveKey = 'zhaoyizhao-save-v3'

function center(box) {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

function stage(options = {}) {
  const [width, height, top, bottom] = options.viewport || viewports[1]
  const safe = { top, bottom }
  const free = layoutFree(width, height, safe)
  const passport = layoutPassport(width, height, safe)
  const memory = new Map([[saveKey, JSON.stringify(options.save || { clears: LEVEL_COUNT })]])
  for (const id of options.owned || []) memory.set('zhaoyizhao-stamp-' + id, 'earned-v1')
  for (const id of options.unconfirmed || []) memory.set('zhaoyizhao-stamp-' + id, 'unrecognized')
  const storage = { get: key => memory.get(key), set: (key, value) => memory.set(key, value) }
  const save = createSave(storage)
  const labels = new Map()
  const art = []
  const prepared = []
  const played = []
  const returned = []
  const images = {}
  const noop = () => {}
  function image(id) { images[id] = { id, width: 128, height: 128 } }
  if (!options.missingItems) ITEMS.forEach(item => image(item.id))
  if (!options.missingStamps) HOUSES.forEach(house => image('menu-stamp-' + house.id))
  if (!options.missingCompass) image('menu-compass')
  const gradient = { addColorStop: noop }
  const ctx = new Proxy({
    fillText(text, x, y) { labels.set(text, { x, y }) },
    measureText(text) { return { width: Array.from(String(text)).length * 8 } },
    drawImage(img, x, y, w, h) { art.push({ id: img.id, x, y, w, h }) },
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
  }, { get: (target, key) => target[key] || noop })
  function build(input) {
    const data = save.load()
    const spec = roundOf(input, data)
    assert.ok(spec)
    return buildRound(spec, data, houses)
  }
  const scene = createFreeScene({
    platform: { width, height, safe, storage },
    save, images,
    prepareNext(input, preparedCallback) {
      const full = build(input)
      prepared.push(full)
      preparedCallback(full)
    },
    openPlay(input) { played.push(build(input)) },
    openHome() { returned.push('home') },
  })
  function draw() {
    labels.clear()
    art.length = 0
    scene.draw(ctx)
  }
  function point(type, at, id = 0) { scene.pointer({ type, x: at.x, y: at.y, id }) }
  function tap(box) {
    const at = center(box)
    point('down', at)
    point('up', at)
  }
  function tapText(text) {
    const at = labels.get(text)
    assert.ok(at, text)
    point('down', at)
    point('up', at)
  }
  function itemArt() {
    return art.filter(img => img.x >= free.list.x - 0.01 && img.x + img.w <= free.shuffle.x + 0.01 &&
      img.y >= free.list.y && img.y + img.h <= free.list.y + free.list.h).map(img => img.id)
  }
  draw()
  return { scene, free, passport, memory, labels, art, prepared, played, returned, draw, point, tap, tapText, itemArt }
}

function within(box, width, top, floor) {
  return box.x >= 0 && box.y >= top && box.x + box.w <= width && box.y + box.h <= floor
}

function overlaps(a, b) {
  return a.x + a.w > b.x + 0.01 && b.x + b.w > a.x + 0.01 &&
    a.y + a.h > b.y + 0.01 && b.y + b.h > a.y + 0.01
}

test('自由选房、记录和旅行册从 320×568 到平板的触控区都在安全区且不重叠', function () {
  for (const [width, height, top, bottom] of viewports) {
    const safe = { top, bottom }
    const f = layoutFree(width, height, safe)
    const p = layoutPassport(width, height, safe)
    assert.deepEqual(f.houses.map(box => box.id), houses.ORDER)
    assert.deepEqual(p.cells.map(box => box.id), houses.ORDER)
    for (const boxes of [
      [f.back, f.history, f.go, f.shuffle, f.book, ...f.houses],
      [f.back, f.grid],
      [p.back, p.cta, ...p.cells],
    ]) {
      for (const [index, box] of boxes.entries()) {
        assert.ok(box.w >= 44 && box.h >= 44 && within(box, width, top, height - bottom), JSON.stringify({ width, height, safe, box }))
        for (const other of boxes.slice(index + 1)) {
          assert.ok(!overlaps(box, other), JSON.stringify({ width, height, safe, box, other }))
        }
      }
    }
    assert.ok(within(p.hero, width, top, height - bottom))
    assert.ok(p.hero.h > 0 && p.hero.y + p.hero.h <= p.cells[0].y)
  }
})

test('六栋小屋都可点选，预览名单与实际出发的房子、种子和物品一致', function () {
  const game = stage({ owned: houses.ORDER })
  for (const [index, house] of HOUSES.entries()) {
    game.tap(game.free.houses[index])
    game.draw()
    const preview = game.prepared.at(-1)
    assert.equal(preview.level.house, house.id)
    assert.ok(game.labels.has(house.name))
    const mine = [...new Set(preview.level.items.filter(item => item.mine).map(item => item.id))]
    assert.ok(mine.length >= 3)
    assert.deepEqual(game.itemArt(), mine)
    game.tap(game.free.go)
    const played = game.played.at(-1)
    assert.equal(played.seed, preview.seed)
    assert.equal(played.house, house.id)
    assert.deepEqual(played.level.items, preview.level.items)
    assert.notEqual(played.level.items, preview.level.items)
  }
  assert.deepEqual(game.played.map(round => round.house), houses.ORDER)
})

test('换一批刷新集章顺序，跨日以后按画面预览的种子正式开局', function (t) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 15, 23, 59, 59).getTime() })
  const game = stage()
  const initial = game.prepared.at(-1)
  game.tap(game.free.shuffle)
  game.draw()
  const shuffled = game.prepared.at(-1)
  assert.equal(shuffled.house, initial.house)
  assert.notEqual(shuffled.seed, initial.seed)
  const order = routeFor(shuffled.level)
  assert.equal(order.length, 3)
  assert.deepEqual(game.itemArt(), order)
  t.mock.timers.tick(2000)
  assert.notEqual(resolveSeed({ ...shuffled, seed: undefined }), shuffled.seed)
  game.tap(game.free.go)
  assert.equal(game.played[0].seed, shuffled.seed)
  assert.deepEqual(game.played[0].level.items, shuffled.level.items)
})

test('空记录能返回选房，旧档没有成绩也能回顾，已存的种子 0 按原布局回顾', function () {
  const empty = stage()
  empty.tap(empty.free.history)
  empty.draw()
  assert.ok(empty.labels.has('自由记录'))
  assert.ok(empty.labels.has('完成第一局后，就能回来重玩'))
  empty.tapText('去选小屋')
  empty.draw()
  assert.ok(empty.labels.has('自由寻物'))

  const game = stage({ save: {
    clears: LEVEL_COUNT + 2,
    levels: { checklist: {
      [LEVEL_COUNT + 1]: { stars: 2, house: 'beach', seed: 0 },
      [LEVEL_COUNT + 2]: { stars: 3, house: 'forest', seed: 1 },
    } },
  } })
  const stored = game.memory.get(saveKey)
  game.tap(game.free.history)
  game.draw()
  assert.ok(game.labels.has('暂无用时'))
  assert.ok(game.labels.has('旧局 · 重新布置'))
  assert.ok(game.labels.has('第 1 局'))
  assert.ok(game.labels.has('第 2 局'))
  assert.ok(!game.labels.has('第 3 局'))
  game.tap({ x: game.free.grid.x, y: game.free.grid.y + game.free.grid.h - 20, w: 10, h: 10 })
  assert.deepEqual(game.played, [])
  game.tapText('第 2 局')
  assert.deepEqual([game.played[0].clears, game.played[0].house, game.played[0].seed], [LEVEL_COUNT + 1, 'beach', 0])
  game.tapText('第 1 局')
  assert.equal(game.played[1].clears, LEVEL_COUNT)
  assert.equal(game.played[1].house, houses.scheduledHouse({ mode: 'checklist', clears: LEVEL_COUNT }))
  assert.ok(Number.isInteger(game.played[1].seed))
  assert.equal(game.memory.get(saveKey), stored)
})

test('拖动和取消不会误开记录，滚轮在最早和最近一局处限位', function () {
  const game = stage({ save: { clears: LEVEL_COUNT + 24 } })
  game.tap(game.free.history)
  game.draw()
  const recent = game.labels.get('第 24 局')
  assert.ok(recent)
  game.point('down', recent, 1)
  game.point('cancel', recent, 1)
  game.point('up', recent, 1)
  const from = { x: recent.x, y: game.free.grid.y + 220 }
  const to = { x: from.x, y: game.free.grid.y + 50 }
  game.point('down', from, 2)
  game.point('move', to, 2)
  game.point('up', to, 2)
  game.draw()
  assert.ok(!game.labels.has('第 24 局'))
  assert.deepEqual(game.played, [])

  game.scene.wheel({ dy: 10000 })
  game.draw()
  game.tapText('第 1 局')
  game.scene.wheel({ dy: -10000 })
  game.draw()
  game.tapText('第 24 局')
  assert.deepEqual(game.played.map(round => round.clears), [LEVEL_COUNT, LEVEL_COUNT + 23])
})

test('单条自由记录下拉回弹时，卡片下方的空白点不到记录', function (t) {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const game = stage({ viewport: [320, 568, 62, 20], save: { clears: LEVEL_COUNT + 1 } })
  game.tap(game.free.history)
  game.draw()
  const from = { x: 160, y: 195 }
  const to = { x: from.x, y: from.y + 200 }
  game.point('down', from)
  t.mock.timers.tick(16)
  game.point('move', to)
  t.mock.timers.tick(100)
  game.point('up', to)
  for (let frame = 0; frame < 4; frame++) {
    t.mock.timers.tick(16)
    game.scene.update(0.016)
    game.draw()
  }
  const blank = { x: from.x, y: 270 }
  game.point('down', blank)
  game.point('up', blank)
  assert.equal(game.played.length, 0, '点卡片下方空白处不应打开第 1 局')
  game.draw()
  game.tapText('第 1 局')
  assert.deepEqual(game.played.map(round => round.clears), [LEVEL_COUNT])
})

test('Esc 关闭记录或旅行册后，先前按住返回的手指抬起不会再回首页', function () {
  const departures = {}
  for (const key of ['history', 'book']) {
    const game = stage({ save: { clears: LEVEL_COUNT + 1 } })
    game.tap(game.free[key])
    game.draw()
    const back = center(key === 'book' ? game.passport.back : game.free.back)
    game.point('down', back, 1)
    game.scene.key('Escape')
    game.draw()
    assert.ok(game.labels.has('自由寻物'))
    game.point('up', back, 1)
    const onRelease = game.returned.length
    game.tap(game.free.back)
    departures[key] = [onRelease, game.returned.length]
  }
  assert.deepEqual(departures, { history: [0, 1], book: [0, 1] })
})

test('旅行册可浏览六枚印章，返回保留原选房和种子，确认才切换房子', function () {
  const game = stage({ owned: ['classic', 'beach'] })
  game.tap(game.free.houses[2])
  game.tap(game.free.shuffle)
  const selected = game.prepared.at(-1)
  const prepCount = game.prepared.length
  game.tap(game.free.book)
  game.draw()
  assert.ok(game.labels.has('旅行册'))
  assert.ok(game.labels.has('2/6'))
  assert.ok(game.labels.has('去森林木屋'))
  for (const [index, cell] of game.passport.cells.entries()) {
    game.tap(cell)
    game.draw()
    assert.ok(game.labels.has('去' + HOUSES[index].name))
    const expectedStamp = 'menu-stamp-' + cell.id
    assert.equal(game.art.filter(img => img.id === expectedStamp).length, 2)
  }
  assert.equal(game.prepared.length, prepCount)
  assert.deepEqual(game.played, [])
  game.tap(game.passport.back)
  game.draw()
  game.tap(game.free.go)
  assert.equal(game.played[0].house, selected.house)
  assert.equal(game.played[0].seed, selected.seed)
  assert.equal(game.prepared.length, prepCount)
  assert.deepEqual(game.returned, [])

  game.tap(game.free.book)
  game.draw()
  game.tap(game.passport.cells[5])
  game.draw()
  game.tap(game.passport.cta)
  game.draw()
  assert.ok(game.labels.has('自由寻物'))
  assert.equal(game.prepared.at(-1).house, 'sweet')
  assert.equal(game.played.length, 1)
  game.tap(game.free.go)
  assert.equal(game.played[1].house, 'sweet')
})

test('旅行册缺印章图时回退指南针，缺所有图时仍可以查看和选房', function () {
  for (const missingCompass of [false, true]) {
    const game = stage({ missingStamps: true, missingCompass, missingItems: missingCompass })
    game.tap(game.free.book)
    game.draw()
    assert.equal(game.art.filter(img => img.id === 'menu-compass').length, missingCompass ? 0 : 7)
    if (missingCompass) assert.deepEqual(game.art, [])
    game.tap(game.passport.cells[4])
    game.draw()
    assert.ok(game.labels.has('去雪山小屋'))
    game.tap(game.passport.cta)
    game.draw()
    assert.equal(game.prepared.at(-1).house, 'snow')
  }
})

test('旅行册有读不到的印章时隐藏总数，重新打开会再读并显示已确认数量', function () {
  const game = stage({ owned: ['classic'], unconfirmed: ['forest'] })
  const forestKey = 'zhaoyizhao-stamp-forest'
  assert.ok(game.labels.has('旅行册'))
  assert.ok(!Array.from(game.labels.keys()).some(label => /\d+\/6/.test(label)))
  game.tap(game.free.book)
  game.draw()
  game.tap(game.passport.cells[2])
  game.draw()
  assert.ok(Array.from(game.labels.keys()).some(label => label.includes('待确认')))
  assert.ok(!Array.from(game.labels.keys()).some(label => /\d+\/6/.test(label)))
  assert.equal(game.memory.get(forestKey), 'unrecognized')
  game.tap(game.passport.back)
  game.draw()
  assert.ok(game.labels.has('自由寻物'))

  game.memory.set(forestKey, 'earned-v1')
  game.tap(game.free.book)
  game.draw()
  game.tap(game.passport.cells[2])
  game.draw()
  assert.ok(game.labels.has('2/6'))
  assert.ok(Array.from(game.labels.keys()).some(label => label.includes('已盖章')))
})
