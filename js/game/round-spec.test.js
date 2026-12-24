// node --test js/game/round-spec.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const houses = require('../world/houses/index')
const { getTier } = require('./difficulty')
const { guestSeed, TUTORIAL_SEED } = require('./level')
const { byRole } = require('./items')
const { hashString } = require('./rng')
const { dailySeedFor, DAILY_CLEARS } = require('./progress')
const { fresh } = require('./storage')
const { resolveSeed, roundOf, tutorialOf, beginOf, nextOf, dailyOf, buildRound, replayOf, replayForResult, shareQuery, dailyCard, parseShare, debugOf } = require('./round-spec')

const today = '2026-12-15'
function parse(text, data = fresh()) {
  return parseShare(Object.fromEntries(new URLSearchParams(text)), data, today)
}

test('首页起步与教程复习共用教程种子，跳过后只开指定模式自己的进度', function () {
  const data = fresh()
  const tutorial = beginOf(data, 'relay')
  assert.equal(tutorial.phase, 'tutorial')
  assert.equal(tutorial.seed, TUTORIAL_SEED)
  assert.equal(tutorial.selectedMode, 'checklist')
  assert.equal(tutorial.nextMode, 'relay')
  assert.equal(tutorial.review, false)
  data.clearsBy = { checklist: 9, relay: 2 }
  const relay = beginOf(data, 'relay', true, tutorial)
  assert.equal(relay.phase, 'formal')
  assert.equal(relay.clears, 2)
  data.tutorialDone = true
  assert.equal(tutorialOf(data).review, true)
  assert.equal(beginOf(data, 'checklist', false, relay).clears, 9)
})

test('下一局锁住日期和变体，按各自进度开局，不沿用重玩房子、对手或接力后半程', function (t) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(today + 'T23:59:59').getTime() })
  const data = fresh()
  data.clearsBy = { checklist: 202, relay: 3, mismatch: 9 }
  data.collection = byRole('foreign').slice(0, 8).map(item => item.id)
  for (const mode of ['checklist', 'relay', 'mismatch']) {
    const next = nextOf({ selectedMode: mode, clears: 200, seed: 0, seat: 'b', variant: 5,
      house: 'beach', aTime: 22, fromFriend: true, rival: 44, strictHouse: true }, data)
    const n = data.clearsBy[mode]
    const seed = hashString(['2026', '12', '15', mode, 'formal', n, '6'].join('|'))
    assert.equal(next.clears, n)
    assert.equal(next.variant, 6)
    assert.equal(next.seed, mode === 'mismatch' ? guestSeed(seed, getTier(n), data.collection) : seed)
    assert.equal(next.house, '')
    assert.equal(next.seat, 'a')
    assert.equal(next.aTime, 0)
    assert.equal(next.rival, 0)
    assert.equal(next.fromFriend, false)
    assert.equal(next.strictHouse, false)
  }
  const pinned = nextOf({ selectedMode: 'mismatch', variant: 5 }, data)
  data.collection = []
  t.mock.timers.tick(2000)
  assert.notEqual(resolveSeed({ selectedMode: 'mismatch', clears: 9, variant: 6 }, data), pinned.seed)
  assert.deepEqual(roundOf(pinned, data), pinned)
})

test('种子上下界及旧六栋顺序保持兼容，指定房号和用时经转发再还原', function () {
  for (const mode of ['checklist', 'mismatch']) {
    const old = parse('mode=' + mode + '&seed=0&clears=12').play
    assert.equal(old.house, 'classic')
    assert.equal(old.seed, 0)
    assert.equal(old.strictHouse, true)
    assert.equal(old.fromFriend, true)
    const text = shareQuery('vs', { ...old, seed: 0xffffffff, house: 'snow' }, { elapsed: 12.36 })
    assert.equal(text, 'mode=' + mode + '&seed=4294967295&clears=12&t=12.4&house=snow')
    const result = parse(text).result
    assert.equal(result.kind, 'vs-intro')
    assert.equal(result.play.rival, 12.4)
    assert.equal(result.play.seed, 0xffffffff)
    assert.equal(result.play.house, 'snow')
    const full = buildRound(result.play, fresh(), houses)
    const replay = replayOf(full)
    assert.equal(replay.level, undefined)
    assert.equal(replay.house, 'snow')
    assert.equal(replay.rival, 12.4)
    assert.equal(replay.fromFriend, true)
    assert.deepEqual(buildRound(replay, fresh(), houses).level, full.level)
  }
})

test('旧结算字段按本局、重玩、说明卡的顺序取值，不覆盖零值、不伪造缺失的种子', () => {
  const play = { house: 'beach', seed: 2, rival: 30, clears: 12 }
  const replay = { house: 'city', seed: 3, rival: 10 }
  assert.deepEqual(replayForResult({ play, replay, seed: 0, rival: 0 }), {
    phase: 'formal', selectedMode: 'checklist', house: 'city', clears: 12, seed: 0, rival: 0,
  })
  assert.equal(replayForResult({}).seed, undefined)
  assert.equal(play.house, 'beach')
  assert.equal(replay.seed, 3)
})

test('接力邀请到回报使用同一栋和同一种子，座位对换、双方用时分别保留', function () {
  const text = shareQuery('relay', { seed: 0, clears: 8, house: 'sweet' }, { elapsed: 28.76 })
  assert.equal(text, 'mode=relay&seat=b&seed=0&clears=8&aTime=28.8&house=sweet')
  const intro = parse(text).result
  assert.equal(intro.kind, 'relay-intro')
  assert.equal(intro.play.seat, 'b')
  assert.equal(intro.play.aTime, 28.8)
  const b = buildRound(intro.play, fresh(), houses)
  const report = shareQuery('report', replayOf(b), { aTime: b.aTime, bTime: 21 })
  assert.equal(report, 'mode=relay-report&seed=0&clears=8&aTime=28.8&bTime=21.0&house=sweet')
  const result = parse(report).result
  assert.equal(result.kind, 'relay-report')
  assert.equal(result.aTime, 28.8)
  assert.equal(result.bTime, 21)
  assert.equal(result.replay.seat, 'a')
  const a = buildRound(result.replay, fresh(), houses)
  assert.equal(a.level.house, b.level.house)
  assert.equal(a.seed, b.seed)
  assert.deepEqual(a.level.items.map(item => item.uid), b.level.items.map(item => item.uid))
  assert.ok(a.level.items.every((item, i) => !item.target || item.mine !== b.level.items[i].mine))
  assert.equal(parse('mode=relay&seat=b&seed=0&aTime=-2').result.aTime, 0)
  assert.equal(parse('mode=relay-report&seed=0&bTime=3601').result.bTime, 3600)
})

test('每日锁定已完成房子和难度，异屋只比较，未来分享用本地今天的局', function () {
  const data = fresh()
  data.daily = { lastDate: today, house: 'city', clears: DAILY_CLEARS }
  const own = dailyOf(data, today)
  assert.equal(own.seed, dailySeedFor(today))
  assert.equal(own.house, 'city')
  assert.equal(own.clears, DAILY_CLEARS)
  assert.equal(dailyOf(fresh(), today).clears, DAILY_CLEARS)
  const query = shareQuery('daily', { ...own, house: 'beach' }, { elapsed: 15.34 })
  assert.equal(query, 'daily=2026-12-15&clears=72&t=15.3&house=beach')
  const another = parse(query, data).result.play
  assert.equal(another.expectedHouse, 'city')
  assert.equal(another.house, 'beach')
  assert.equal(another.rival, 15.3)
  assert.deepEqual(replayOf(buildRound(another, data, houses)), another)
  assert.deepEqual(parse('daily=2026-12-16&clears=4&t=16&house=beach', data).play, own)
  assert.equal(parse('daily=2026-12-14&clears=2&house=snow', data).play.house, 'snow')
  const invite = dailyCard(own, { found: 5, total: 12 })
  assert.equal(invite.title, '12 月 15 日的难题，我找到 5/12，你来试试？')
  assert.equal(dailyCard(own, {}).title, '12 月 15 日的难题，看谁先找齐？')
  const opened = parse(invite.query).result
  assert.equal(opened.kind, 'vs-intro')
  assert.equal(opened.rival, 0)
  assert.equal(opened.play.house, 'city')
})

test('非法种子、模式、房号和关数不可生成可玩局，旧调试模式合法参数仍可用', function () {
  const data = fresh()
  for (const extra of [
    { seed: '' }, { seed: -1 }, { seed: 0x100000000 }, { seed: '2e2' }, { seed: [7] },
    { seed: Infinity }, { seed: '3.5' }, { clears: -1 }, { clears: 100001 }, { house: 'fake' },
  ]) {
    const fields = { seed: '7', ...extra }
    assert.equal(parseShare({ mode: 'checklist', ...fields }, data, today), null)
    assert.equal(debugOf({ play: 'checklist', ...fields }, data), null)
    assert.equal(roundOf(fields, data), null)
  }
  assert.equal(parse('mode=relay&seat=b&clears=1'), null)
  assert.equal(parse('daily=2026-02-29'), null)
  assert.equal(debugOf({ play: 'bad' }, data), null)
  assert.equal(debugOf({ play: 'rush', seed: '0' }, data).seed, 0)
  assert.equal(debugOf({ play: 'memory', clears: '100000' }, data).clears, 100000)
})
