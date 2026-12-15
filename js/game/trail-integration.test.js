// node --test js/game/trail-integration.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const houses = require('../world/houses/index')
const { createSave } = require('./storage')
const { wallet } = require('./decor')
const { roundOf, buildRound, parseShare } = require('./round-spec')
const { createRound } = require('./round-state')
const { settleRound } = require('./settle')
const { trailFor, loadStamps, earnStamp, readStampBook } = require('./souvenirs')

const KEY = 'zhaoyizhao-save-v3'
const STAMP = 'zhaoyizhao-stamp-beach'

function memory(frontier = 209) {
  const checklist = { 0: { stars: 2, best: 17 } }
  if (frontier > 200) checklist[200] = { stars: 1, best: 20, house: 'beach', seed: 0 }
  const old = {
    clears: frontier + 10, clearsBy: { checklist: frontier, mismatch: 10 },
    levels: { checklist }, best: { checklist: 17 }, decor: { chests: [189] },
    collection: ['frog'], seen: { frog: { at: '2026-09-01', n: 2 } },
  }
  const raw = new Map([[KEY, JSON.stringify(old)]])
  const writes = []
  const platform = {
    raw, writes,
    storage: {
      get(key) { return raw.get(key) || '' },
      set(key, value) {
        writes.push(key)
        if (key === STAMP && platform.fault === 'throw') throw new Error('印章写入失败')
        if (key === STAMP && platform.fault === 'ignore') return
        raw.set(key, value)
      },
    },
  }
  return platform
}

// 走真实生成、点选和结算。每次重新开局只通过同一份存档原文恢复。
function start(platform, options = {}, enableTrail = true) {
  const save = createSave(platform.storage, assert.fail)
  const data = save.load()
  const spec = roundOf({ phase: 'formal', selectedMode: 'checklist', clears: 209, house: 'beach', seed: 0, ...options }, data)
  const payload = buildRound(spec, data, houses)
  const { level, selectedMode, clears, phase, seed } = payload
  save.beginRound({ mode: selectedMode, clears, phase, house: level.house, seed })
  const trail = enableTrail ? trailFor(payload, data, platform) : null
  const round = createRound(payload, false, trail)
  round.skipPreview()
  round.tick(0.05, 31.2)
  function pick(id) {
    const item = round.remaining().find(item => item.id === id)
    assert.ok(item, id)
    assert.equal(round.pick(item.uid), 'found')
  }
  function settle() { return settleRound(save, payload, round, platform) }
  function finish() {
    for (const item of round.remaining()) assert.equal(round.pick(item.uid), 'found')
    const result = settle()
    assert.equal(settle(), null)
    return result
  }
  return { save, round, trail, pick, settle, finish }
}

test('三种目标按顺序各找一件即可，穿插别的目标不罚，整局过关后才盖章', () => {
  const p = memory()
  const game = start(p)
  const { trail, round, pick } = game
  const [a, b, c, other] = [...new Set(round.mine.map(item => item.id))]
  assert.deepEqual(trail.ids, [a, b, c])
  for (const id of [b, a, other, c, b, c]) pick(id)
  assert.equal(trail.done, true)
  assert.equal(round.mistakes, 0)
  assert.equal(round.status, 'play')
  assert.equal(game.settle(), null)
  assert.deepEqual(loadStamps(p), [])
  const result = game.finish()
  assert.equal(result.kind, 'win')
  assert.deepEqual(result.souvenir, { status: 'new', house: 'beach', count: 1 })
  assert.deepEqual(loadStamps(p), ['beach'])
  assert.deepEqual([...p.raw.keys()], [KEY, STAMP])
  const replay = start(p)
  assert.equal(replay.trail, null)
  assert.equal(replay.finish().souvenir, undefined)
  assert.equal(p.writes.filter(key => key === STAMP).length, 1)
})

test('提前找光下一样只能正常过关，重开可从头集章，旧局只补星差', () => {
  const p = memory()
  const game = start(p, { clears: 200 })
  const next = game.trail.ids[1]
  for (const item of game.round.mine.filter(item => item.id === next)) game.pick(item.id)
  assert.equal(game.trail.missed, true)
  const missed = game.finish()
  assert.equal(missed.kind, 'win')
  assert.deepEqual(missed.souvenir, { status: 'missed', house: 'beach', count: 0 })
  assert.equal(game.save.load().stars, 5)
  assert.deepEqual(loadStamps(p), [])
  const retry = start(p, { clears: 200 })
  assert.equal(retry.trail.index, 0)
  assert.equal(retry.finish().souvenir.status, 'new')
  const saved = createSave(p.storage).load()
  assert.equal(saved.stars, 5)
  assert.equal(saved.clearsBy.checklist, 209)
  assert.equal(saved.levels.checklist[200].best, 20)
})

test('刚解锁的自由第 1 局可以集章，下一局换房独立累计', () => {
  const p = memory(200)
  const first = start(p, { clears: 200 })
  assert.deepEqual(first.finish().souvenir, { status: 'new', house: 'beach', count: 1 })
  const next = start(p, { clears: 201, house: 'forest' })
  assert.deepEqual(next.finish().souvenir, { status: 'new', house: 'forest', count: 2 })
  assert.deepEqual(loadStamps(p), ['beach', 'forest'])
  assert.deepEqual([...p.raw.keys()], [KEY, STAMP, 'zhaoyizhao-stamp-forest'])
})

test('新印章回读已确认后，统计不再读本房，不会报新获得却只有零枚', () => {
  const p = memory()
  const get = p.storage.get
  let verified = 0
  p.storage.get = key => {
    if (key === STAMP && p.raw.has(key) && ++verified > 1) throw new Error('重复读取失败')
    return get(key)
  }
  assert.deepEqual(start(p).finish().souvenir, { status: 'new', house: 'beach', count: 1 })
  assert.equal(verified, 1)
})

test('其余五栋已集齐，统计时另一栋一次读错后恢复，仍确认六枚', () => {
  const p = memory()
  for (const house of houses.ORDER) {
    if (house !== 'beach') assert.equal(earnStamp(p, house), 'new')
  }
  const get = p.storage.get
  let reads = 0
  p.storage.get = key => {
    if (key === 'zhaoyizhao-stamp-forest' && ++reads === 1) throw new Error('临时读取失败')
    return get(key)
  }
  assert.deepEqual(start(p).finish().souvenir, { status: 'new', house: 'beach', count: 6 })
  assert.equal(reads, 2)
})

test('本房写后回读仅第一次抛错，复查成功即报新章，不重复写入', () => {
  const p = memory()
  const get = p.storage.get
  let reads = 0
  p.storage.get = key => {
    if (key === STAMP && p.raw.has(key) && ++reads === 1) throw new Error('回读超时')
    return get(key)
  }
  assert.deepEqual(start(p).finish().souvenir, { status: 'new', house: 'beach', count: 1 })
  assert.equal(reads, 2)
  assert.equal(p.writes.filter(key => key === STAMP).length, 1)
})

test('本房回读或其他房子持续不可读时不猜总数，已经写入的章恢复后不重复发', () => {
  for (const house of ['beach', 'city']) {
    const p = memory()
    const get = p.storage.get
    let reads = 0
    p.storage.get = key => {
      if (p.raw.has(STAMP) && key === 'zhaoyizhao-stamp-' + house) {
        reads++
        throw new Error('读取失败')
      }
      return get(key)
    }
    const result = start(p).finish()
    assert.deepEqual(result.souvenir, { status: house === 'beach' ? 'error' : 'new', house: 'beach', count: null })
    assert.equal(reads, 2)
    assert.deepEqual(readStampBook(p).unknown, [house])
    p.storage.get = get
    assert.deepEqual(readStampBook(p), { houses: ['beach'], unknown: [] })
    assert.equal(start(p).trail, null)
    assert.equal(p.writes.filter(key => key === STAMP).length, 1)
    assert.equal(createSave(p.storage).clearsFor('checklist'), 210)
  }
})

test('另一栋格式未知时，达成和错过挑战都不展示残缺的印章总数', () => {
  for (const missed of [true, false]) {
    const p = memory()
    const key = 'zhaoyizhao-stamp-snow'
    p.raw.set(key, 'earned-v2')
    const game = start(p)
    if (missed) {
      const id = game.trail.ids[1]
      for (const item of game.round.mine.filter(item => item.id === id)) game.pick(item.id)
    }
    assert.deepEqual(game.finish().souvenir, { status: missed ? 'missed' : 'new', house: 'beach', count: null })
    assert.equal(p.raw.get(key), 'earned-v2')
    assert.ok(!p.writes.includes(key))
  }
})

test('路线完成后失败或中途重开都不发章，下一局重新计数', () => {
  const p = memory()
  const first = start(p, { clears: 200 })
  first.trail.ids.forEach(first.pick)
  assert.equal(first.trail.done, true)
  const retry = start(p, { clears: 200 })
  assert.equal(retry.trail.index, 0)
  retry.trail.ids.forEach(retry.pick)
  retry.round.fail('mistake')
  const result = retry.settle()
  assert.equal(result.kind, 'lose')
  assert.equal(result.souvenir, undefined)
  assert.deepEqual(loadStamps(p), [])
  assert.equal(retry.save.load().stars, 3)
  assert.equal(retry.save.clearsFor('checklist'), 209)
})

test('主线、未解锁、好友、超前、其他玩法和每日均不发章', () => {
  for (const [frontier, options] of [
    [209, { clears: 199 }], [199, { clears: 199 }], [199, { clears: 200 }],
    [209, { fromFriend: true }], [209, { rival: 35 }], [209, { clears: 210 }],
    [209, { selectedMode: 'mismatch' }], [209, { phase: 'daily', day: '2026-10-01', clears: 4 }],
  ]) {
    const p = memory(frontier)
    const game = start(p, options)
    assert.equal(game.trail, null, JSON.stringify(options))
    assert.equal(game.finish().souvenir, undefined)
    assert.deepEqual([...p.raw.keys()], [KEY])
  }
})

test('从带用时和不带用时的好友分享进入，自己的当前局也不发章', () => {
  for (const t of [undefined, '45.6']) {
    const p = memory(200)
    const data = createSave(p.storage).load()
    const share = parseShare({ mode: 'checklist', seed: '0', clears: '200', house: 'beach', t }, data)
    const game = start(p, share.play || share.result.play)
    assert.equal(game.trail, null)
    assert.equal(game.finish().souvenir, undefined)
    assert.deepEqual(loadStamps(p), [])
  }
})

test('成功盖章、写入抛错和静默失败与不开集章的同局相比，原存档奖励和记录一致', t => {
  // 固定成就时间、收集日期，直接核对整个 v3 存档。
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-15T12:00:00').getTime() })
  let baseline
  for (const fault of ['off', 'ok', 'throw', 'ignore']) {
    const p = memory()
    p.fault = fault
    const game = start(p, {}, fault !== 'off')
    const chest = game.round.items.find(item => item.bonus)
    assert.equal(game.round.pick(chest.uid), 'chest')
    assert.equal(game.save.openChest(209).fresh, true)
    const result = game.finish()
    assert.equal(result.kind, 'win')
    if (fault === 'off') assert.equal(result.souvenir, undefined)
    else assert.deepEqual(result.souvenir, { house: 'beach', status: fault === 'ok' ? 'new' : 'error', count: fault === 'ok' ? 1 : 0 })
    assert.deepEqual(loadStamps(p), fault === 'ok' ? ['beach'] : [])
    const saved = createSave(p.storage).load()
    assert.equal(saved.stars, 6)
    assert.equal(wallet(saved), 10)
    assert.equal(saved.clears, 220)
    assert.deepEqual(saved.clearsBy, { checklist: 210, mismatch: 10 })
    assert.equal(saved.best.checklist, 17)
    assert.deepEqual(saved.levels.checklist[209], { stars: 3, best: 31.2, house: 'beach', seed: 0 })
    assert.deepEqual(saved.decor.chests, [189, 209])
    assert.deepEqual(saved.collection, [...new Set(['frog', ...result.stats.foundIds])])
    if (fault === 'off') baseline = p.raw.get(KEY)
    else assert.equal(p.raw.get(KEY), baseline, fault)
  }
})
