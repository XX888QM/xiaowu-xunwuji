// 进度系统自检：node --test js/game/progress.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const {
  starsFor, dayKey, dayDiff, dailySeed, dailySeedFor, pastDay, dailyClears, dailyDay, nextDaily, streakNow, doneToday,
  mergeCollection, ITEM_TOTAL, COLLECTABLE, collectedCount, newSkin, TITLES, titleFor, newTitle, rivalTime, versus,
} = require('./progress')
const { createSave } = require('./storage')
const { buildLevel } = require('./level')
const { getTier } = require('./difficulty')

function memory() {
  const map = new Map()
  return {
    map: map,
    get: function (key) { return map.get(key) || '' },
    set: function (key, value) { map.set(key, String(value)) },
  }
}

test('星星（不限时）：没点错没用提示三星；点错 ≤2 两星；其余一星', function () {
  // 不限时：只看点错和提示
  assert.equal(starsFor({ mistakes: 0, hintsUsed: 0 }), 3)
  assert.equal(starsFor({ mistakes: 0, hintsUsed: 1 }), 2)
  assert.equal(starsFor({ mistakes: 2, hintsUsed: 0 }), 2)
  assert.equal(starsFor({ mistakes: 3, hintsUsed: 0 }), 1)
  assert.equal(starsFor({ timeLimit: 100, timeLeft: 0, mistakes: 0 }), 3, '时间不影响星星')
  assert.equal(starsFor(null), 1)
})

test('日期：跨月跨年也算对，同一天同一个种子', function () {
  assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05')
  assert.equal(dayDiff('2026-02-28', '2026-03-01'), 1)
  assert.equal(dayDiff('2025-12-31', '2026-01-01'), 1)
  assert.ok(Number.isNaN(dayDiff('', '2026-01-01')))
  assert.equal(dailySeed(new Date(2026, 10, 14, 8)), dailySeed(new Date(2026, 10, 14, 23)))
  assert.notEqual(dailySeed(new Date(2026, 10, 14)), dailySeed(new Date(2026, 10, 15)))
})

test('连续天数：昨天做过 +1，断一天从 1 数，同一天只更新最好用时', function () {
  let d = nextDaily(null, 50, '2026-11-12')
  assert.deepEqual(d, { date: '2026-11-12', best: 50, streak: 1, lastDate: '2026-11-12' })
  d = nextDaily(d, 40, '2026-11-13')
  assert.equal(d.streak, 2)
  assert.equal(d.best, 40)
  d = nextDaily(d, 45, '2026-11-13')
  assert.equal(d.streak, 2)
  assert.equal(d.best, 40)
  assert.equal(streakNow(d, '2026-11-14'), 2)
  assert.equal(doneToday(d, '2026-11-14'), false)
  assert.equal(streakNow(d, '2026-11-15'), 0)
  d = nextDaily(d, 60, '2026-11-15')
  assert.equal(d.streak, 1)
  assert.equal(d.best, 60)
})

test('图鉴合并：去重、只收认识的物品', function () {
  const m = mergeCollection(['frog', 'frog', 'nope'], ['frog', 'snowman', 'xx', 'snowman'])
  assert.deepEqual(m.list, ['frog', 'snowman'])
  assert.deepEqual(m.added, ['snowman'])
  // 图鉴总数只算能收集到的（prop 不会当目标）：老存档里的 prop（杯子）不计数
  assert.equal(ITEM_TOTAL, 98)
  assert.equal(collectedCount(['mug', 'frog', 'pen', 'nope']), 2)
})

test('图鉴：三种玩法各关能出的目标（接力两边）加教程，正好覆盖全部能收集的东西', function () {
  const seen = {}
  function take(level) {
    level.items.forEach(function (item) { if (item.target && item.mine) seen[item.id] = true })
  }
  ;['checklist', 'mismatch', 'relay'].forEach(function (mode) {
    for (let n = 0; n < 14; n++) {
      for (let seed = 1; seed <= 10; seed++) {
        ;(mode === 'relay' ? ['a', 'b'] : ['a']).forEach(function (seat) {
          take(buildLevel({ seed: seed * 7919 + n, mode: mode, tier: getTier(n), seat: seat, phase: 'formal' }))
        })
      }
    }
  })
  take(buildLevel({ seed: 1, mode: 'checklist', tier: getTier(0), seat: 'a', phase: 'tutorial' }))
  const missing = COLLECTABLE.filter(function (item) { return !seen[item.id] }).map(function (item) { return item.id })
  assert.deepEqual(missing, [])
  // 反过来：能出的目标全在图鉴格子里（没有永远点不亮的格子，也没有格子外的目标）
  const ids = {}
  COLLECTABLE.forEach(function (item) { ids[item.id] = true })
  assert.deepEqual(Object.keys(seen).filter(function (id) { return !ids[id] }), [])
})

test('收纳盒皮肤：星数跨过门槛才算解锁新皮肤，换皮肤只认解锁了的', function () {
  assert.equal(newSkin(13, 16).id, 'wood')
  assert.equal(newSkin(15, 18), null)
  assert.equal(newSkin(0, 0), null)
  assert.equal(newSkin(10, 45).id, 'mint') // 一下跨过两个取高的
  const save = createSave(memory())
  assert.equal(save.load().skin, 'candy')
  save.setSkin('wood') // 0 星：没解锁
  assert.equal(save.load().skin, 'candy')
  const three = { timeLimit: 100, timeLeft: 60, mistakes: 0, foundIds: [] }
  let data
  for (let n = 0; n < 5; n++) {
    save.beginRound({ mode: 'checklist', clears: n, phase: 'formal' })
    data = save.addClear('checklist', 20, 3, three)
    assert.equal(data.last.newSkin, n === 4 ? '原木盒' : '')
  }
  assert.equal(data.stars, 15)
  save.setSkin('wood')
  assert.equal(save.load().skin, 'wood')
  save.setSkin('nope')
  assert.equal(save.load().skin, 'wood')
})

test('图鉴详情：第一次找到的日期、找到过几局（同一局 collect 和 addClear 只记一次）', function () {
  const today = dayKey(new Date())
  const save = createSave(memory())
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'formal' })
  save.addClear('checklist', 20, 3, { timeLimit: 100, timeLeft: 60, mistakes: 0, foundIds: ['frog', 'pen'] })
  save.collect(['frog', 'pen'])
  let data = save.load()
  assert.deepEqual(data.seen.frog, { at: today, n: 1 })
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'formal' })
  save.collect(['frog'])
  data = save.load()
  assert.deepEqual(data.seen.frog, { at: today, n: 2 })
  assert.deepEqual(data.seen.pen, { at: today, n: 1 })
})

test('存档：过关记星和每关最好、重玩旧关不跳关、图鉴新收集', function () {
  const save = createSave(memory())
  assert.equal(save.load().lastMode, 'checklist')
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'formal' })
  const stats = { timeLimit: 120, timeLeft: 100, mistakes: 0, foundIds: ['ruler'], targetIds: ['ruler'], missedIds: [] }
  let data = save.addClear('checklist', 20, 3, stats)
  assert.equal(data.last.stars, 3)
  assert.deepEqual(data.last.newItems, ['ruler'])
  // 第一次过关不叫“新纪录”
  assert.equal(data.last.record, false)
  assert.equal(data.last.first, true)
  assert.equal(data.clearsBy.checklist, 1)
  assert.equal(data.stars, 3)
  assert.deepEqual(data.collection, ['ruler'])
  // 第 1 关再来一次：慢一点、点错了，关数不再往前跳，星星留最好的
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'formal' })
  data = save.addClear('checklist', 25, 3, { timeLimit: 120, timeLeft: 10, mistakes: 3, foundIds: ['ruler'] })
  assert.equal(data.clearsBy.checklist, 1)
  assert.equal(data.last.stars, 1)
  assert.equal(data.last.prevBest, 20)
  assert.equal(data.last.record, false)
  assert.equal(data.last.first, false)
  assert.deepEqual(data.last.newItems, [])
  assert.equal(data.levels.checklist[0].stars, 3)
  assert.equal(data.levels.checklist[0].best, 20)
  // 先 collect 再 addClear（或反过来），新收集都算在这一局上
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'formal' })
  save.collect(['mug', 'ruler'])
  data = save.addClear('checklist', 30, 6, { timeLimit: 100, timeLeft: 50, mistakes: 1, foundIds: ['mug', 'pen'] })
  assert.deepEqual(data.last.newItems.slice().sort(), ['mug', 'pen'])
  assert.equal(data.clearsBy.checklist, 2)
  assert.equal(data.stars, 5)
  save.collect(['egg'])
  assert.deepEqual(save.load().last.newItems.slice().sort(), ['egg', 'mug', 'pen'])
  // 新一局开始，上一局的结算不再挂着
  save.beginRound({ mode: 'checklist', clears: 2, phase: 'formal' })
  assert.equal(save.load().last, null)
})

test('存档：每日一房不算关数，同一天留最好用时', function () {
  const save = createSave(memory())
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'daily' })
  let data = save.addClear('checklist', 80, 16, { timeLimit: 140, timeLeft: 60, mistakes: 0, foundIds: ['frog'] })
  assert.equal(data.clearsBy.checklist || 0, 0)
  assert.equal(data.last.daily, true)
  assert.equal(data.daily.best, 80)
  assert.equal(data.daily.streak, 1)
  assert.equal(data.daily.lastDate, dayKey(new Date()))
  assert.equal(data.last.record, false)
  data = save.recordDaily(70, null)
  assert.equal(data.daily.best, 70)
  assert.equal(data.last.prevBest, 80)
  assert.equal(data.last.record, true)
  assert.equal(data.daily.streak, 1)
})

test('每日一房：记到开局那天；别的日子的房子只算练习', function () {
  const today = dayKey(new Date())
  const yesterday = dayKey(new Date(Date.now() - 86400000))
  // 跨零点：开局是昨天、玩的也是昨天那栋 → 记到昨天
  assert.equal(dailyDay({ day: yesterday, startDay: yesterday }, today), yesterday)
  // 朋友链接里的昨天那栋，今天才玩 → 练习
  assert.equal(dailyDay({ day: yesterday, startDay: today }, today), '')
  assert.equal(dailyDay({ day: today, startDay: today }, today), today)
  assert.equal(dailyDay(null, today), today)

  const save = createSave(memory())
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'daily', day: yesterday, startDay: yesterday })
  let data = save.recordDaily(50, { foundIds: ['frog'] })
  assert.equal(data.daily.lastDate, yesterday)
  assert.equal(data.last.practice, false)
  // 今天再玩朋友发来的昨天那栋：不动每日记录，图鉴照收
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'daily', day: yesterday, startDay: today })
  data = save.recordDaily(30, { foundIds: ['snowman'] })
  assert.equal(data.last.practice, true)
  assert.equal(data.last.record, false)
  assert.equal(data.daily.lastDate, yesterday)
  assert.equal(data.daily.best, 50)
  assert.deepEqual(data.collection.slice().sort(), ['frog', 'snowman'])
  // 朋友链接里今天那栋、但难度和自己的不一样（新手的 clears=0）：只算练习，不顶掉自己的今日最好
  save.beginRound({ mode: 'checklist', clears: 0, phase: 'daily', day: today, startDay: today })
  data = save.recordDaily(9.9, { foundIds: [] })
  assert.equal(data.last.practice, true)
  assert.equal(data.last.why, 'level')
  assert.equal(data.daily.lastDate, yesterday)
  // 自己那档：照常记，连续天数 +1
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'daily', day: today, startDay: today })
  data = save.recordDaily(40, { foundIds: [] })
  assert.equal(data.last.practice, false)
  assert.equal(data.daily.lastDate, today)
  assert.equal(data.daily.streak, 2)
})

test('每日一房：第一次完成后当天难度固定，主线推进、重启和好友练习都不改档', function () {
  const today = dayKey()
  const store = memory()
  const save = createSave(store)
  save.beginRound({ phase: 'daily', day: today, startDay: today, clears: 1 })
  save.recordDaily(14)
  for (let n = 0; n < 4; n++) {
    save.beginRound({ phase: 'formal', mode: 'checklist', clears: n })
    save.addClear('checklist', 20)
  }
  const again = createSave(store)
  const data = again.load()
  assert.equal(data.clearsBy.checklist, 4)
  assert.equal(dailyClears(data), 1)
  assert.equal(data.daily.clears, 1)
  again.beginRound({ phase: 'daily', day: today, startDay: today, clears: 4 })
  const practice = again.recordDaily(30)
  assert.equal(practice.last.why, 'level')
  assert.equal(practice.last.prevBest, 0)
  assert.deepEqual(practice.daily, data.daily)
  again.beginRound({ phase: 'daily', day: today, startDay: today, clears: 1 })
  const faster = again.recordDaily(12)
  assert.equal(faster.last.prevBest, 14)
  assert.equal(faster.last.record, true)
  assert.equal(faster.daily.best, 12)
})

test('每日一房：跨零点按开局日期核对难度，下一天按最新进度重新定档', function () {
  const a = '2026-11-14'
  const b = '2026-11-15'
  const store = memory()
  store.set('zhaoyizhao-save-v3', JSON.stringify({
    clearsBy: { checklist: 4 },
    daily: { date: a, lastDate: a, clears: 1, best: 14, streak: 5 },
  }))
  const save = createSave(store)
  assert.equal(dailyClears(save.load(), a), 1)
  assert.equal(dailyClears(save.load(), b), 4)
  save.beginRound({ phase: 'daily', day: a, startDay: a, clears: 1 })
  assert.equal(save.recordDaily(13).last.record, true)
  save.beginRound({ phase: 'daily', day: b, startDay: b, clears: 1 })
  assert.equal(save.recordDaily(8).last.practice, true)
  save.beginRound({ phase: 'daily', day: b, startDay: b, clears: 4 })
  const data = save.recordDaily(30)
  assert.equal(data.last.prevBest, 0)
  assert.deepEqual(data.daily, { date: b, lastDate: b, clears: 4, best: 30, streak: 6 })
})

test('每日一房：老档和非法难度不丢最好用时、连续天数，正式完成后补齐难度', function () {
  const today = dayKey()
  for (const clears of [undefined, 0, 5, -1, 1.5, '2', true]) {
    const store = memory()
    store.set('zhaoyizhao-save-v3', JSON.stringify({
      clearsBy: { checklist: 3 },
      daily: { date: today, lastDate: today, clears: clears, best: 14, streak: 8 },
    }))
    const save = createSave(store)
    assert.equal(dailyClears(save.load()), 3)
    save.beginRound({ phase: 'daily', day: today, startDay: today, clears: 3 })
    save.recordDaily(20)
    assert.deepEqual(createSave(store).load().daily, { date: today, lastDate: today, clears: 3, best: 14, streak: 8 })
  }
})

test('每日一房：好友的房子与计划不同不能打卡，同日同档也不能覆盖另一栋的成绩', function () {
  const store = memory()
  const day = dayKey()
  const save = createSave(store)
  const info = { phase: 'daily', day: day, startDay: day, clears: 1, expectedHouse: 'snow' }
  save.beginRound({ ...info, house: 'classic' })
  const first = save.recordDaily(13)
  assert.equal(first.last.why, 'house')
  assert.equal(first.daily, null)
  save.beginRound({ ...info, house: 'snow' })
  const valid = save.recordDaily(29)
  assert.equal(valid.daily.house, 'snow')
  const again = createSave(store)
  // 即便开局预计的房子已经换了，结算仍以这天锁定的房子为准。
  again.beginRound({ ...info, house: 'classic', expectedHouse: 'classic' })
  const other = again.recordDaily(13, { foundIds: ['frog'] })
  assert.equal(other.last.practice, true)
  assert.equal(other.last.why, 'house')
  assert.equal(other.last.record, false)
  assert.equal(other.last.prevBest, 0)
  assert.deepEqual(other.collection, ['frog'])
  assert.deepEqual(createSave(store).load().daily, valid.daily)
  again.beginRound({ ...info, house: 'snow' })
  assert.equal(again.recordDaily(24).last.record, true)
})

test('每日一房：跨零点按开局日锁房，第二天可以正式完成另一栋', function () {
  const a = '2026-11-14'
  const b = '2026-11-15'
  const save = createSave(memory())
  const round = { phase: 'daily', day: a, startDay: a, clears: 1, house: 'classic', expectedHouse: 'classic' }
  save.beginRound(round)
  const first = save.recordDaily(19)
  save.beginRound({ ...round, startDay: b })
  assert.equal(save.recordDaily(11).last.why, 'day')
  save.beginRound({ ...round, day: b, startDay: b, expectedHouse: 'snow' })
  const practice = save.recordDaily(15)
  assert.equal(practice.last.why, 'house')
  assert.deepEqual(practice.daily, first.daily)
  save.beginRound({ ...round, day: b, startDay: b, house: 'snow', expectedHouse: 'snow' })
  const next = save.recordDaily(30)
  assert.equal(next.last.prevBest, 0)
  assert.deepEqual(next.daily, { date: b, lastDate: b, clears: 1, house: 'snow', best: 30, streak: 2 })
})

test('每日一房：忽略存档非法房号，旧成绩和连续天数保留，旧调用不抹掉已锁的房子', function () {
  const day = dayKey()
  const info = { phase: 'daily', day: day, startDay: day, clears: 1 }
  for (const house of [undefined, 'mars', 12, ['classic']]) {
    const store = memory()
    const old = { date: day, lastDate: day, clears: 1, house: house, best: 15, streak: 7 }
    store.set('zhaoyizhao-save-v3', JSON.stringify({ daily: old }))
    const save = createSave(store)
    assert.equal(save.load().daily.house, undefined)
    save.beginRound({ ...info, house: 'city' })
    const locked = save.recordDaily(20)
    assert.deepEqual(locked.daily, { ...old, house: 'city' })
    save.beginRound(info)
    assert.equal(save.recordDaily(22).last.practice, false)
    assert.deepEqual(createSave(store).load().daily, locked.daily)
  }
  for (const house of [undefined, 'mars', 12, ['classic']]) {
    const save = createSave(memory())
    save.beginRound({ ...info, house: house, expectedHouse: house == null ? 'classic' : house })
    const invalid = save.recordDaily(10)
    assert.equal(invalid.last.why, 'house')
    assert.equal(invalid.daily, null)
  }
})

test('每日一房：链接日期、按进度给难度', function () {
  assert.equal(dailySeedFor('2026-11-14'), dailySeed(new Date(2026, 10, 14, 12)))
  assert.equal(pastDay('2026-11-13', '2026-11-14'), true)
  assert.equal(pastDay('2026-11-14', '2026-11-14'), true)
  assert.equal(pastDay('2026-11-15', '2026-11-14'), false)
  assert.equal(pastDay('20261114', '2026-11-14'), false)
  assert.equal(dailyClears({ clearsBy: {} }), 1) // 新玩家：第 2 关的难度
  assert.equal(dailyClears(null), 1)
  assert.equal(dailyClears({ clearsBy: { checklist: 3, relay: 1 } }), 3)
  assert.equal(dailyClears({ clearsBy: { mismatch: 30 } }), 4) // 最多第 5 关
})

test('称号：按总星数，跨过里程碑才算新称号', function () {
  assert.equal(TITLES[0].stars, 0)
  assert.equal(titleFor(0).name, '找物新手')
  assert.equal(titleFor(14).need, 1)
  assert.equal(titleFor(15).name, '整理小能手')
  assert.equal(titleFor(15).from, 15)
  assert.equal(titleFor(40).name, '收纳达人')
  assert.equal(titleFor(80).name, '找物大师')
  assert.equal(titleFor(99999).next, null)
  assert.equal(newTitle(13, 16), '整理小能手')
  assert.equal(newTitle(16, 18), '')
  assert.equal(newTitle(40, 40), '')
})

test('考考朋友：链接用时校验、比快慢按显示的一位小数算', function () {
  assert.equal(rivalTime('38.24'), 38.2)
  assert.equal(rivalTime('abc'), 0)
  assert.equal(rivalTime('-1'), 0)
  assert.equal(rivalTime('99999'), 0)
  assert.deepEqual(versus(35.04, 38.2), { win: true, tie: false, diff: 3.2 })
  assert.deepEqual(versus(40, 38.2), { win: false, tie: false, diff: 1.8 })
  assert.equal(versus(38.21, 38.2).tie, true)
})

test('存档：重玩旧关只刷星不推进，朋友的远关不算进度，过里程碑给新称号', function () {
  const save = createSave(memory())
  const three = { timeLimit: 100, timeLeft: 60, mistakes: 0, foundIds: [] }
  const one = { timeLimit: 100, timeLeft: 5, mistakes: 3, foundIds: [] }
  // 朋友发来的第 8 关（自己才第 1 关）：不推进、不记星
  save.beginRound({ mode: 'checklist', clears: 7, phase: 'formal' })
  let data = save.addClear('checklist', 30, 9, three)
  assert.equal(data.clearsBy.checklist || 0, 0)
  assert.equal(data.levels.checklist, undefined)
  assert.equal(data.last.ahead, true)
  assert.equal(data.last.first, false)
  // 一关一关打：第 1–4 关一星，第 5 关三星 → 7 星；再把前 4 关都重玩成三星 → 15 星，拿到新称号
  for (let n = 0; n < 5; n++) {
    save.beginRound({ mode: 'checklist', clears: n, phase: 'formal' })
    data = save.addClear('checklist', 30, 3, n === 4 ? three : one)
  }
  assert.equal(data.clearsBy.checklist, 5)
  assert.equal(data.stars, 7)
  for (let n = 0; n < 4; n++) {
    save.beginRound({ mode: 'checklist', clears: n, phase: 'formal' })
    data = save.addClear('checklist', 20, 3, three)
    assert.equal(data.clearsBy.checklist, 5)
    assert.equal(data.last.newTitle, n === 3 ? '整理小能手' : '')
  }
  assert.equal(data.stars, 15)
  assert.equal(data.levels.checklist[0].stars, 3)
  assert.equal(data.levels.checklist[0].best, 20)
})

test('老存档：没有新字段也能读，坏字段被清掉', function () {
  const store = memory()
  store.set('zhaoyizhao-save-v3', JSON.stringify({
    clears: 3, clearsBy: { checklist: 3 }, best: { checklist: 12 }, warmupDone: true, lastMode: 'mismatch',
    levels: { checklist: { 0: { stars: 9, best: -1 }, x: { stars: 2 }, 2: { stars: 2, best: 30 } } },
    collection: ['frog', 7, 'nope'], daily: { lastDate: 'bad' },
  }))
  const save = createSave(store)
  const data = save.load()
  assert.equal(data.clearsBy.checklist, 3)
  assert.equal(data.lastMode, 'mismatch')
  assert.deepEqual(data.levels.checklist, { 0: { stars: 3 }, 2: { stars: 2, best: 30 } })
  assert.equal(data.stars, 5)
  assert.deepEqual(data.collection, ['frog'])
  assert.equal(data.daily, null)
  // 老存档有关数（或做过热身）就算做过教程，不再被拉进新手教程
  assert.equal(data.tutorialDone, true)
  // 重玩老存档里过了、却没有星的第 2 关：不写“第一次过这关”，也不跳关
  save.beginRound({ mode: 'checklist', clears: 1, phase: 'formal' })
  const again = save.addClear('checklist', 40, 3, { timeLimit: 100, timeLeft: 30, mistakes: 0, foundIds: [] })
  assert.equal(again.last.first, false)
  assert.equal(again.clearsBy.checklist, 3)
  // 新玩家 / 只有接力帮手关数的存档
  const fresh = createSave(memory())
  assert.equal(fresh.load().tutorialDone, false)
  const helper = memory()
  helper.set('zhaoyizhao-save-v3', JSON.stringify({ clears: 0, clearsBy: { relay: 1 } }))
  assert.equal(createSave(helper).load().tutorialDone, true)
  fresh.markTutorial()
  assert.equal(fresh.load().tutorialDone, true)
  save.markTutorial()
  assert.equal(save.load().tutorialDone, true)
  // 写回去的存档里不带算出来的字段
  assert.equal(JSON.parse(store.get('zhaoyizhao-save-v3')).stars, undefined)
})
