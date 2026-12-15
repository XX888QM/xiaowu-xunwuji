// node --test js/game/decor.test.js —— 装修小屋：价钱、买/换、星星不够、存档清洗
const test = require('node:test')
const assert = require('node:assert/strict')
const D = require('./decor')
const { createSave } = require('./storage')

function memory() {
  const m = {}
  return { get: function (k) { return m[k] || '' }, set: function (k, v) { m[k] = v } }
}

test('价钱：温馨原木最便宜，另外两种贵 2 颗；一整套 36 颗，全买齐 140 颗', function () {
  assert.equal(D.priceOf('sofa', 'cozy'), 8)
  assert.equal(D.priceOf('sofa', 'candy'), 10)
  assert.equal(D.SLOTS.reduce(function (n, s) { return n + D.priceOf(s.id, 'cozy') }, 0), 36)
  assert.equal(D.totalPrice(), 140)
})

test('买：星星够就扣、摆上；买过的再点只是换上不扣；不够说还差几颗', function () {
  const data = { stars: 10, decor: D.clean(null) }
  assert.deepEqual(D.buy(data, 'sofa', 'beach'), { ok: true, reason: 'bought' })
  assert.equal(D.wallet(data), 0)
  assert.equal(data.decor.on.sofa, 'beach')
  assert.deepEqual(D.buy(data, 'sofa', 'cozy'), { ok: false, reason: 'short', short: 8 })
  data.stars = 30
  assert.equal(D.buy(data, 'sofa', 'cozy').reason, 'bought')
  assert.equal(D.buy(data, 'sofa', 'beach').reason, 'used')
  assert.equal(data.decor.on.sofa, 'beach')
  assert.equal(D.wallet(data), 30 - 10 - 8)
  assert.equal(D.buy(data, 'sofa', 'gold').reason, 'bad')
  assert.equal(D.placedCount(data.decor), 1)
})

test('存档清洗：不认识的去掉，没买过的不能摆，花掉的不超过买过的总价', function () {
  const d = D.clean({ spent: 999, own: ['sofa:cozy', 'sofa:cozy', 'tv:cozy', 'lamp:gold'], on: { sofa: 'cozy', lamp: 'beach', tv: 'cozy' } })
  assert.deepEqual(d, { spent: 8, own: ['sofa:cozy'], on: { sofa: 'cozy' }, chests: [] })
  assert.deepEqual(D.clean({ chests: [9, 9, -1, 'x', 19] }).chests, [9, 19])
})

test('存档：buyDecor 写进存档，花掉的星星不影响累计星数（称号、皮肤照旧）', function () {
  const save = createSave(memory())
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'formal' })
  save.addClear('checklist', 30, 3, { timeLimit: 0, timeLeft: 0, mistakes: 0, hintsUsed: 0 })
  assert.equal(save.load().stars, 3)
  const r = save.buyDecor('wall', 'cozy')
  assert.equal(r.result.reason, 'bought')
  const data = save.load()
  assert.equal(data.stars, 3)
  assert.equal(data.decor.spent, 3)
  assert.equal(D.wallet(data), 0)
  assert.equal(save.buyDecor('floor', 'cozy').result.reason, 'short')
})

test('宝箱：每关只算一次，每个多 2 颗能花的星星', function () {
  const save = createSave(memory())
  assert.equal(save.openChest(9).fresh, true)
  assert.equal(save.openChest(9).fresh, false)
  const data = save.load()
  assert.deepEqual(data.decor.chests, [9])
  assert.equal(D.wallet(data), 2)
  assert.equal(data.stars, 0)
})

test('整套换上：没买的一起买，星星不够一件都不买；都买过就只是换上', function () {
  const data = { stars: 20, decor: D.clean(null) }
  assert.equal(D.setCost(data.decor, 'cozy'), 36)
  assert.deepEqual(D.buySet(data, 'cozy'), { ok: false, reason: 'short', cost: 36, short: 16 })
  assert.equal(data.decor.own.length, 0, '不够就一件都不买')
  D.buy(data, 'sofa', 'cozy')
  data.stars = 100
  const r = D.buySet(data, 'cozy')
  assert.deepEqual(r, { ok: true, reason: 'bought', cost: 28 })
  assert.equal(D.wearsSet(data.decor, 'cozy'), true)
  assert.equal(D.wallet(data), 100 - 36)
  D.buy(data, 'lamp', 'beach')
  assert.equal(D.wearsSet(data.decor, 'cozy'), false)
  assert.deepEqual(D.buySet(data, 'cozy'), { ok: true, reason: 'used', cost: 0 })
  assert.equal(D.buySet(data, 'gold').reason, 'bad')
})
