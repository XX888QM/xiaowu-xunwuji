// node --test js/game/legacy-rewards.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { createSave } = require('./storage')
const { wallet } = require('./decor')
const { buildLevel } = require('./level')
const { getTier } = require('./difficulty')

// 从旧版原文启动。每次重建存档实例，只共享已写入的字符串。
function memory(old) {
  const key = 'zhaoyizhao-save-v3'
  let raw = JSON.stringify(old)
  const store = {
    get: function (k) { assert.equal(k, key); return raw },
    set: function (k, value) { assert.equal(k, key); raw = value },
  }
  function restart() { return createSave(store, function (kind) { assert.fail(kind) }) }
  restart.raw = function () { return raw }
  return restart
}

const perfect = { mistakes: 0, hintsUsed: 0 }

function win(save, n, stats, seconds, layout) {
  save.beginRound({ mode: 'checklist', phase: 'formal', clears: n, ...layout })
  return save.addClear('checklist', seconds || 90, 0, stats)
}

function threeStarRows(count) {
  const rows = {}
  for (let n = 0; n < count; n++) rows[n] = { stars: 3, best: 42 }
  return rows
}

// 新局还可以附带房号和种子。这里核对旧档已有的成绩字段。
function checkScore(row, stars, best) {
  assert.equal(row.stars, stars)
  assert.equal(row.best, best)
}

test('只存总过关数的老档：零进度、主线终点前后和多轮自由寻物都接着原编号记星', function () {
  for (const n of [0, 199, 200, 201, 210, 609]) {
    const restart = memory({ clears: n })
    const save = restart()
    assert.equal(save.clearsFor('checklist'), n)
    assert.equal(save.load().stars, 0)
    const result = win(save, n, perfect)
    assert.equal(result.last.mode, 'checklist')
    assert.equal(result.last.level, n)
    assert.equal(result.last.first, true)
    assert.equal(result.last.ahead, false)
    const saved = restart().load()
    assert.equal(saved.clears, n + 1)
    assert.deepEqual(saved.clearsBy, { checklist: n + 1 })
    assert.deepEqual(Object.keys(saved.levels), ['checklist'])
    assert.deepEqual(Object.keys(saved.levels.checklist), [String(n)])
    checkScore(saved.levels.checklist[n], 3, 90)
    assert.equal(saved.stars, 3)
    assert.equal(wallet(saved), 3)
  }
  const restart = memory({ clears: 210, lastMode: 'mismatch' })
  win(restart(), 0, perfect)
  assert.deepEqual(restart().load().clearsBy, { mismatch: 210, checklist: 1 })
})

test('混合旧档：续玩保留历史成绩、其他玩法、每日、图鉴、成就、皮肤和已花星星', function () {
  const old = {
    clears: 214, clearsBy: { checklist: 210, mismatch: 1, relay: 1, memory: 1, rush: 1 },
    lastMode: 'checklist', best: { checklist: 17, mismatch: 36, relay: 28, memory: 31 }, bestFound: { rush: 27 },
    levels: {
      checklist: { 0: { stars: 3, best: 17 }, 199: { stars: 3, best: 38 }, 200: { stars: 2, best: 34 }, 209: { stars: 1, best: 56 } },
      mismatch: { 0: { stars: 2, best: 36 } }, relay: { 0: { stars: 2, best: 28 } },
      memory: { 0: { stars: 1, best: 31 } }, rush: { 0: { stars: 3 } },
    },
    skin: 'wood', decor: { spent: 8, own: ['sofa:cozy'], on: { sofa: 'cozy' }, chests: [199, 209] },
    collection: ['frog'], seen: { frog: { at: '2026-09-01', n: 17 } },
    daily: { date: '2026-11-01', lastDate: '2026-11-01', best: 38, streak: 7, clears: 72, house: 'beach' },
    ach: { got: { clears200: 1700000000000, combo10: 1700000000001 }, houses: ['classic', 'beach'], seen: 2 },
  }
  const restart = memory(old)
  const save = restart()
  const before = save.load()
  assert.equal(before.stars, 17)
  assert.equal(wallet(before), 13)
  for (const n of [199, 209]) assert.equal(save.openChest(n).fresh, false)
  win(save, 210, { mistakes: 1, hintsUsed: 1 }, 133)
  const after = restart().load()
  assert.equal(after.clears, 215)
  assert.deepEqual(after.clearsBy, { ...old.clearsBy, checklist: 211 })
  const { 210: current, ...previous } = after.levels.checklist
  checkScore(current, 2, 133)
  assert.deepEqual({ ...after.levels, checklist: previous }, old.levels)
  for (const field of ['best', 'bestFound', 'skin', 'decor', 'collection', 'seen', 'daily', 'lastMode']) {
    assert.deepEqual(after[field], old[field], field)
  }
  assert.deepEqual(after.ach, before.ach)
  assert.deepEqual(after.ach.houses, old.ach.houses)
  assert.equal(after.ach.seen, old.ach.seen)
  for (const id of Object.keys(old.ach.got)) assert.equal(after.ach.got[id], old.ach.got[id])
  assert.equal(after.stars, 19)
  assert.equal(wallet(after), 15)
})

test('从第 200 关连续玩到第 210 关：终点成就、每局星值和两个大关宝箱都独立结算', function () {
  const restart = memory({ clears: 199, levels: { checklist: threeStarRows(199) } })
  let stars = 597
  let bonus = 0
  for (let n = 199; n <= 209; n++) {
    const save = restart()
    const level = buildLevel({ mode: 'checklist', phase: 'formal', seed: n + 1, tier: getTier(n) })
    const boss = n === 199 || n === 209
    assert.equal(level.items.filter(function (item) { return item.bonus }).length, boss ? 1 : 0)
    if (boss) {
      assert.equal(save.openChest(n).fresh, true)
      assert.equal(restart().openChest(n).fresh, false)
      bonus += 2
    }
    const earned = [3, 1, 2][(n - 199) % 3]
    const stats = [null, { mistakes: 3 }, { hintsUsed: 1 }, perfect][earned]
    const data = win(save, n, stats)
    assert.equal(data.last.first, true)
    assert.equal(data.last.stars, earned)
    for (const id of ['clears200', 'stars600']) assert.equal(data.last.newAchievements.includes(id), n === 199, id)
    stars += earned
    const saved = restart().load()
    assert.equal(saved.clearsBy.checklist, n + 1)
    checkScore(saved.levels.checklist[n], earned, 90)
    assert.equal(saved.stars, stars)
    assert.equal(wallet(saved), stars + bonus)
  }
  assert.deepEqual(restart().load().decor.chests, [199, 209])
})

test('自由寻物跨 150 星照常解锁，重复过关和超前挑战不重复发奖', function () {
  const restart = memory({ clears: 200, levels: { checklist: threeStarRows(49) } })
  const first = win(restart(), 200, perfect)
  assert.equal(first.stars, 150)
  assert.equal(first.last.newTitle, '火眼金睛')
  assert.equal(first.last.newSkinId, 'gold')
  for (const id of ['stars150', 'skins', 'three50']) assert.ok(first.last.newAchievements.includes(id), id)
  for (const n of [200, 409]) {
    const result = win(restart(), n, perfect, 110)
    assert.equal(result.last.first, false)
    assert.equal(result.last.ahead, n === 409)
    assert.equal(result.last.newTitle, '')
    assert.equal(result.last.newSkinId, '')
    assert.deepEqual(result.last.newAchievements, [])
    const saved = restart().load()
    assert.equal(saved.clears, 201)
    assert.deepEqual(saved.clearsBy, { checklist: 201 })
    assert.deepEqual(saved.levels, first.levels)
    assert.equal(wallet(saved), 150)
  }
})

test('主线和自由旧局没有星级记录也能重玩，只补星差，最快成绩独立保留', function () {
  const restart = memory({ clears: 210, best: { checklist: 27 } })
  for (const n of [199, 200, 209]) {
    const before = restart().load().stars
    const missing = win(restart(), n, { hintsUsed: 1 }, 60)
    assert.equal(missing.last.first, false)
    assert.equal(missing.stars, before + 2)
    const better = win(restart(), n, perfect, 65)
    assert.equal(better.stars, before + 3)
    const faster = win(restart(), n, { hintsUsed: 1 }, 45)
    assert.equal(faster.last.record, true)
    assert.equal(faster.last.prevBest, 60)
    assert.equal(faster.stars, before + 3)
    const saved = restart().load()
    assert.equal(saved.clears, 210)
    assert.equal(saved.clearsBy.checklist, 210)
    assert.equal(saved.best.checklist, 27)
    checkScore(saved.levels.checklist[n], 3, 45)
  }
  assert.equal(wallet(restart().load()), 9)
})

test('超前挑战：主线保留旧规则，自由寻物练习不改全局最快和关卡成绩，图鉴照收', function () {
  for (const n of [199, 200, 209]) {
    const restart = memory({ clears: 198, best: { checklist: 45 }, decor: { chests: [209] } })
    const result = win(restart(), n, { ...perfect, foundIds: ['frog'] }, 23)
    assert.equal(result.last.ahead, true)
    const saved = restart().load()
    assert.equal(saved.best.checklist, n < 200 ? 23 : 45, '关卡下标 ' + n)
    assert.deepEqual(saved.collection, ['frog'])
    assert.deepEqual(saved.clearsBy, { checklist: 198 })
    assert.deepEqual(saved.levels, {})
    assert.equal(saved.stars, 0)
    assert.deepEqual(saved.decor.chests, [209])
    assert.equal(wallet(saved), 2)
  }
})

test('自由寻物练习不能提前开箱，自己走到同一局时仍可领取一次', function () {
  const restart = memory({ clears: 210, clearsBy: { checklist: 200, mismatch: 10 }, decor: { chests: [199] } })
  const save = restart()
  save.beginRound({ mode: 'checklist', phase: 'formal', clears: 209 })
  assert.equal(save.openChest(209).fresh, false)
  assert.deepEqual(restart().load().decor.chests, [199])
  assert.equal(wallet(restart().load()), 2)
  for (let n = 200; n < 209; n++) win(restart(), n, perfect)
  assert.equal(restart().openChest(209).fresh, true)
  assert.equal(restart().openChest(209).fresh, false)
  const saved = restart().load()
  assert.deepEqual(saved.decor.chests, [199, 209])
  assert.equal(saved.stars, 27)
  assert.equal(wallet(saved), 31)
})

test('自由局保存实际房屋和零种子，另一进程从存档原文恢复相同布局', function () {
  const restart = memory({ clears: 200 })
  const tier = getTier(200)
  const level = buildLevel({ mode: 'checklist', phase: 'formal', tier, house: 'beach', seed: 0 })
  win(restart(), 200, perfect, 39, { house: level.house, seed: level.seed })

  // 子进程只经标准输入接收原文，不共享模块缓存、存档实例或测试文件。
  const loaded = JSON.parse(execFileSync(process.execPath, ['-e', `
    const raw = require('node:fs').readFileSync(0, 'utf8')
    const save = require('./storage').createSave({ get: () => raw })
    process.stdout.write(JSON.stringify(save.load()))
  `], { cwd: __dirname, input: restart.raw(), encoding: 'utf8' }))
  assert.equal(loaded.last, null)
  assert.deepEqual(loaded.levels.checklist[200], { stars: 3, best: 39, house: 'beach', seed: 0 })
  const { freeSpec } = require('./free')
  const replay = freeSpec(loaded, { clears: 200, house: 'city', seed: 123 })
  assert.equal(replay.house, 'beach')
  assert.equal(replay.seed, 0)
  const rebuilt = buildLevel({ mode: replay.selectedMode, phase: replay.phase, tier, house: replay.house, seed: replay.seed })
  assert.deepEqual(rebuilt.items, level.items)
})

test('自由旧成绩首次重玩补齐布局，低星慢局不降分，之后换房刷纪录不替换布局', function () {
  const restart = memory({ clears: 201, levels: { checklist: { 200: { stars: 3, best: 24 } } } })
  const layout = { house: 'sweet', seed: 0xffffffff }
  const result = win(restart(), 200, { mistakes: 1 }, 48, layout)
  assert.equal(result.last.first, false)
  assert.deepEqual(restart().load().levels.checklist[200], { stars: 3, best: 24, ...layout })
  win(restart(), 200, perfect, 18, { house: 'forest', seed: 0 })
  const saved = restart().load()
  assert.deepEqual(saved.levels.checklist[200], { stars: 3, best: 18, ...layout })
  assert.equal(saved.clears, 201)
  assert.equal(wallet(saved), 3)
})

test('不合法或不完整的房号和种子按一对丢弃，原星级和用时保留', function () {
  const score = { stars: 2, best: 32 }
  const invalid = [
    { house: 'none', seed: 1 }, { seed: 1 }, { house: 'city' },
    ...[-1, 1.5, 0x100000000, null, '0'].map(function (seed) { return { house: 'city', seed } }),
  ]
  for (const layout of invalid) {
    const restart = memory({ clears: 201, levels: { checklist: { 200: { ...score, ...layout } } } })
    assert.deepEqual(restart().load().levels.checklist[200], score)
    win(restart(), 200, { mistakes: 3 }, 42, layout)
    assert.deepEqual(restart().load().levels.checklist[200], score)
    assert.equal(restart().load().stars, 2)
  }
})
