// node --test js/world/visibility.test.js —— 每个物品位置从“看一眼”镜头看过去都没被家具挡住一半以上
// 逻辑在 tools/spot-visibility.mjs（单独跑它能看到每个位置的可见比例和挡住它的东西）。
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const { HOUSES } = require('./houses/index')
const { buildLevel } = require('../game/level')
const { getTier } = require('../game/difficulty')

HOUSES.forEach(function (house) {
test(house.name + '：所有物品位置都看得见（可见比例 ≥ 0.5，大小物品都算）', async function () {
  const tool = await import(pathToFileURL(path.join(__dirname, '../../tools/spot-visibility.mjs')).href)
  const list = tool.measure(house.id)
  assert.ok(list.length >= 180, 'spots ' + list.length)
  const bad = list.filter(function (s) { return s.vis < tool.PASS }).map(function (s) {
    return s.room + ' ' + s.kind + ' (' + [s.x, s.y, s.z].map(function (n) { return n.toFixed(2) }).join(',') + ') ' + s.vis.toFixed(2)
  })
  assert.deepEqual(bad, [], '被挡住的位置：node tools/spot-visibility.mjs --house ' + house.id + ' 看详情')
  // 能平放的东西会平躺在敞开的台面/地上：平躺时也要看得见，而且整片都托在台面上（不悬空、不压进家具）
  const badLie = list.filter(function (s) { return s.lie != null && (s.lie < tool.PASS || s.held < tool.SUPPORT) }).map(function (s) {
    return s.room + ' ' + s.kind + ' (' + [s.x, s.y, s.z].map(function (n) { return n.toFixed(2) }).join(',') + ') 看得见 ' + s.lie.toFixed(2) + ' 托得住 ' + s.held.toFixed(2)
  })
  assert.deepEqual(badLie, [], '平躺放不下的位置：在房间文件里给它加 stand: true')
  assert.ok(list.filter(function (s) { return s.lie != null }).length >= 100, '能平躺的位置太少')
})
})

// 摆上真 3D 模型以后，要找的东西不能被容器边沿、家具挡住大半（剪刀陷在玩具箱里那种），也不能被别的物品挡
test('关卡里要找的 3D 物品都看得清（露出 45% 以上，没被别的物品挡）', async function () {
  const tool = await import(pathToFileURL(path.join(__dirname, '../../tools/item-visibility.mjs')).href)
  const { total, bad } = tool.measureMany(4)
  const hidden = bad.filter(function (b) { return b.v < 0.45 || b.by !== 'furniture' }).map(function (b) {
    return b.id + ' ' + b.house + '/' + b.room + ':' + b.home + ' ' + b.v.toFixed(2) + ' (' + b.mode + ' clears=' + b.clears + ' seed=' + b.seed + ')'
  })
  assert.ok(total > 40, 'targets ' + total)
  assert.deepEqual(hidden, [], '详情：node tools/item-visibility.mjs')
})

test('已知遮挡位置从提示镜头看过去，三种玩法都能露出至少六成', async function () {
  const tool = await import(pathToFileURL(path.join(__dirname, '../../tools/item-visibility.mjs')).href)
  const cases = [
    ['forest', 'checklist', 162, 6146, 'fork', 'kitchen', 'bin'],
    ['forest', 'checklist', 198, 4534, 'kite', 'living', 'floor'],
    ['forest', 'relay', 38, 3358, 'kite', 'kids', 'floor'],
    ['city', 'relay', 159, 6551, 'shampoo', 'kitchen', 'shelf'],
    ['city', 'mismatch', 51, 4535, 'computer', 'kitchen', 'bin'],
    ['beach', 'checklist', 115, 2395, 'pencil', 'kids', 'bed'],
    ['beach', 'relay', 127, 1095, 'ruler', 'kids', 'bed'],
    ['sweet', 'checklist', 129, 2457, 'duck', 'kids', 'cubby'],
    ['sweet', 'mismatch', 197, 6953, 'camel', 'kids', 'cubby'],
  ]
  for (const [house, mode, n, seed, id, room, home] of cases) {
    const level = buildLevel({ house, mode, seed, tier: getTier(n) })
    const hit = tool.measureLevel(level).find(item => item.id === id && item.room === room && item.home === home)
    assert.ok(hit && hit.v >= 0.6, house + '/' + room + ' ' + id + ' ' + (hit ? hit.v : '缺少样例'))
  }
})

test('森林小屋帐篷口的低矮目标能看清，前排杂物保留原编号和位置', async function () {
  const tool = await import(pathToFileURL(path.join(__dirname, '../../tools/item-visibility.mjs')).href)
  for (const [seed, target, clutter] of [[1697701896, 'sock-10', 'globe-88'], [112, 'sock-9', 'speaker-85']]) {
    const level = buildLevel({ house: 'forest', mode: 'checklist', seed, tier: getTier(206) })
    const sock = level.items.find(item => item.uid === target && item.target)
    const front = level.items.find(item => item.uid === clutter && !item.target)
    assert.deepEqual([sock.home, sock.ax, sock.ay, sock.az], ['tent', -5.5992, 0.021, 3.122])
    assert.deepEqual([front.home, front.ax, front.ay, front.az], ['cushion', -5.2, 0.121, 3.7])
    const hit = tool.measureLevel(level).find(item => item.id === sock.id && item.home === sock.home)
    assert.ok(hit.v >= tool.PASS, target + ' 被 ' + hit.by + ' 遮挡，可见比例 ' + hit.v)
  }
})

// 摆上真 3D 模型以后不能悬空、不能戳进家具和墙里（tools/item-placement.mjs；容器里的东西本来就在容器里面，不算“戳进去”）
test('关卡里的 3D 物品摆得稳：悬空的不到 0.3%，戳进家具的不到 1.5%', async function () {
  const tool = await import(pathToFileURL(path.join(__dirname, '../../tools/item-placement.mjs')).href)
  const rows = tool.checkMany(8)
  assert.ok(rows.length > 400, 'items ' + rows.length)
  const CUPS = { hamper: 1, sink: 1, bin: 1, plant: 1, tub: 1, basket: 1, chest: 1, cubby: 1 }
  const floating = rows.filter(function (r) { return r.held < tool.HELD })
  const sunk = rows.filter(function (r) { return r.sunk >= tool.SUNK && !CUPS[r.home] })
  const show = function (list) { return list.slice(0, 6).map(function (r) { return r.id + ' ' + r.house + '/' + r.room + ':' + r.home }).join('、') }
  assert.ok(floating.length / rows.length < 0.003, '悬空 ' + floating.length + '/' + rows.length + '：' + show(floating))
  assert.ok(sunk.length / rows.length < 0.015, '戳进家具 ' + sunk.length + '/' + rows.length + '：' + show(sunk))
  // 大小在 0.2–0.46 米之间
  rows.forEach(function (r) { assert.ok(r.span >= 0.199 && r.span <= 0.461, r.id + ' 大小 ' + r.span.toFixed(2)) })
})
