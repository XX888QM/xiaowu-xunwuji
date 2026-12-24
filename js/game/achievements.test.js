// 成就自检：node --test js/game/achievements.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const A = require('./achievements')
const { COLLECTABLE, DAILY_CLEARS } = require('./progress')
const { createSave } = require('./storage')
const { ORDER } = require('../world/houses/index')

function memory(raw) {
  const map = new Map()
  if (raw) map.set('zhaoyizhao-save-v3', JSON.stringify(raw))
  return {
    get: function (key) { return map.get(key) || '' },
    set: function (key, value) { map.set(key, String(value)) },
  }
}

const IDS = COLLECTABLE.map(function (item) { return item.id })
// 一局漂亮的过关：没点错、没用看一眼、连找 5 件（用时在 addClear 的参数里）
const GOOD = { timeLimit: 100, timeLeft: 60, mistakes: 0, hintsUsed: 0, maxCombo: 5, foundIds: [], house: 'beach' }

test('定义：30–40 个、id 不重复、每组都有、房子和 houses/index.js 的 ORDER 一致', function () {
  assert.ok(A.LIST.length >= 30 && A.LIST.length <= 40, '共 ' + A.LIST.length + ' 个')
  const seen = {}
  A.LIST.forEach(function (a) {
    assert.ok(!seen[a.id], '重复 id ' + a.id)
    seen[a.id] = true
    assert.ok(a.name && a.desc && a.mark && a.goal >= 1, a.id)
    assert.equal(A.groupOf(a).id, a.group, a.id + ' 的分组不存在')
  })
  A.GROUPS.forEach(function (g) {
    assert.ok(A.LIST.some(function (a) { return a.group === g.id }), g.id + ' 组是空的')
  })
  assert.deepEqual(A.HOUSE_IDS, ORDER)
  assert.deepEqual(A.housesFromClears({ checklist: 2, mismatch: 1 }), ['classic', 'beach'])
  assert.deepEqual(A.housesFromClears({ relay: 40 }), ORDER)
})

test('新玩家：第一次过关解锁一串，同一局 collect 不重复；结算数据带 newAchievements', function () {
  const save = createSave(memory())
  assert.deepEqual(A.summary(save.load()), { got: 0, total: A.LIST.length, fresh: false })
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'formal' })
  let data = save.addClear('checklist', 20, 3, GOOD)
  const got = data.last.newAchievements
  ;['first', 'three1', 'nomiss', 'fast60', 'fast120', 'nohint', 'combo5', 'house-beach'].forEach(function (id) {
    assert.ok(got.indexOf(id) >= 0, '应该解锁 ' + id)
    assert.ok(data.ach.got[id] > 0, id + ' 要记解锁时间')
  })
  assert.equal(got.indexOf('combo10'), -1)
  assert.equal(got.indexOf('tutorial'), -1)
  save.collect([])
  assert.deepEqual(save.load().last.newAchievements, got)
  assert.equal(A.summary(save.load()).fresh, true)
  save.seeAchievements()
  assert.equal(A.summary(save.load()).fresh, false)
  // 第二关点错了、用了看一眼：不再有新成就
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'formal' })
  data = save.addClear('checklist', 20, 3, { timeLimit: 100, timeLeft: 10, mistakes: 2, hintsUsed: 1, maxCombo: 2, foundIds: [], house: 'beach' })
  assert.deepEqual(data.last.newAchievements, [])
  // 进度条
  const p = A.progressOf(A.byId('clears10'), save.load())
  assert.deepEqual([p.have, p.goal, p.done], [2, 10, false])
  assert.equal(A.progressOf(A.byId('first'), save.load()).done, true)
})

test('stats 缺字段（老版本 play.js）不白送技巧成就', function () {
  const save = createSave(memory())
  save.beginRound({ mode: 'mismatch', clears: 0, phase: 'formal' })
  const data = save.addClear('mismatch', 200, 3, { timeLimit: 300, timeLeft: 100, mistakes: 1 })
  assert.deepEqual(data.last.newAchievements, ['first'])
})

test('老存档：按已有进度静默补算（时间记 0），之后的过关只弹真正新解锁的', function () {
  const old = {
    clears: 13,
    clearsBy: { checklist: 8, relay: 5 },
    levels: { checklist: { 0: { stars: 3 }, 1: { stars: 2 } } },
    collection: IDS.slice(0, 30),
    daily: { date: '2026-11-10', best: 50, streak: 3, lastDate: '2026-11-10' },
    lastMode: 'checklist',
  }
  const save = createSave(memory(old))
  let data = save.load()
  ;['tutorial', 'first', 'clears10', 'three1', 'nomiss', 'daily1', 'streak3', 'album25'].forEach(function (id) {
    assert.equal(data.ach.got[id], 0, '应该补算 ' + id)
  })
  assert.deepEqual(data.ach.houses, ORDER) // 有一种玩法过了 ≥6 关：每栋都去过
  ;['fast60', 'fast120', 'nohint', 'combo5', 'streak7', 'album50', 'clears50'].forEach(function (id) {
    assert.equal(data.ach.got[id], undefined, '不该补算 ' + id)
  })
  assert.equal(A.summary(data).fresh, true) // 首页红点：引玩家去看
  save.beginRound({ mode: 'checklist', clears: 8, phase: 'formal' })
  data = save.addClear('checklist', 20, 3, GOOD)
  assert.deepEqual(data.last.newAchievements.slice().sort(), ['fast60', 'fast120', 'nohint', 'combo5'].sort())
  assert.equal(data.ach.got.clears10, 0) // 补算的保持 0（不知道哪天）
})

test('输了也收图鉴：凑满 25 件当场解锁，只带 newAchievements', function () {
  const save = createSave(memory({ clearsBy: { checklist: 1 }, collection: IDS.slice(0, 24), tutorialDone: true }))
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'formal' })
  save.collect([IDS[24]])
  const last = save.load().last
  assert.deepEqual(last, { newAchievements: ['album25'] })
  // 下一局开始就清空
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'formal' })
  assert.equal(save.load().last, null)
})

test('教程、今日难题、星星和收集类', function () {
  const save = createSave(memory())
  save.markTutorial()
  assert.ok(save.load().ach.got.tutorial > 0)
  // 每日一房：过关算技巧、也记房子；连续天数到 3 解锁
  save.beginRound({ mode: 'checklist', clears: DAILY_CLEARS, phase: 'daily' })
  let data = save.recordDaily(30, Object.assign({}, GOOD, { house: 'snow', maxCombo: 10 }))
  ;['daily1', 'first', 'combo10', 'house-snow'].forEach(function (id) {
    assert.ok(data.last.newAchievements.indexOf(id) >= 0, id)
  })
  // 星星够了：皮肤全开、最高称号（直接给一个 250 星的存档）
  const levels = { checklist: {}, mismatch: {} }
  for (let i = 0; i < 84; i++) levels.checklist[i] = { stars: 3 }
  const rich = createSave(memory({ clearsBy: { checklist: 84 }, levels: levels, tutorialDone: true })).load()
  assert.equal(rich.stars, 252)
  ;['skins', 'topTitle', 'stars150', 'three50', 'clears50'].forEach(function (id) {
    assert.equal(rich.ach.got[id], 0, id)
  })
  assert.equal(rich.ach.got.stars300, undefined)
})

test('坏字段：不认识的成就 id、负数时间、乱七八糟的房子都清掉', function () {
  const save = createSave(memory({ ach: { got: { nope: 5, first: -1, clears10: 'x', fast60: 123 }, houses: ['mars', 'city', 'city'], seen: 'z' } }))
  const data = save.load()
  assert.deepEqual(data.ach.got, { fast60: 123, 'house-city': 0 }) // 账本里记着去过城市公寓：静默补上那栋的成就
  assert.deepEqual(data.ach.houses, ['city'])
  assert.equal(data.ach.seen, 0)
})
