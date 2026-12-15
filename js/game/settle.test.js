const test = require('node:test')
const assert = require('node:assert/strict')
const { createRound } = require('./round-state')
const { settleRound } = require('./settle')
const { getTier } = require('./difficulty')

function game(mode, options = {}) {
  const items = [
    { id: 'apple', uid: 'a', mine: true, target: true },
    { id: 'apple', uid: 'b', mine: true, target: true },
    { id: 'book', uid: 'c' },
  ]
  if (mode === 'relay') {
    for (let i = 0; i < 3; i++) items.push({ id: 'frog', uid: 'friend-' + i, target: true })
  }
  const payload = Object.assign({
    phase: 'formal', selectedMode: mode, seat: 'a', seed: 123, clears: 200,
    level: { house: 'forest', mode, items, maxMistakes: 1, showMistakes: true },
  }, options)
  const calls = []
  const save = {
    addClear: function (...args) {
      calls.push(['clear', ...args])
      return { clearsBy: { [mode]: 201 } }
    },
    recordDaily: function (...args) { calls.push(['daily', ...args]) },
    collect: function (ids) { calls.push(['collect', ids]) },
    markTutorial: function () { calls.push(['tutorial']) },
    clearsFor: function () { return 200 },
  }
  const round = createRound(payload)
  if (round.intro > 0) round.tick(round.intro)
  if (round.memoryLeft > 0) round.tick(round.memoryLeft)
  assert.equal(settleRound(save, payload, round), null)
  round.tick(0.05, 15.375)
  round.pick('a')
  function finish(last = 'b') {
    round.pick(last)
    const result = settleRound(save, payload, round)
    assert.equal(settleRound(save, payload, round), null)
    return result
  }
  return { finish, calls, save, round }
}

test('自由寻物用清单编号结算，重开带回实际房子与种子，结算期间重入不会重复写入', function () {
  const g = game('checklist')
  const write = g.save.addClear
  g.save.addClear = function (...args) {
    assert.equal(g.finish(), null)
    return write(...args)
  }
  const result = g.finish()
  assert.equal(result.kind, 'win')
  assert.equal(result.house, 'forest')
  assert.equal(result.replay.house, 'forest')
  assert.equal(result.replay.seed, 123)
  assert.equal(result.replay.clears, 200)
  assert.equal(result.replay.selectedMode, 'checklist')
  assert.equal(result.replay.level, undefined)
  assert.equal(result.elapsed, 15.375)
  assert.equal(result.stats.maxCombo, 2)
  assert.equal(result.stats.targetCount, 2)
  assert.deepEqual(result.stats.foundIds, ['apple'])
  assert.deepEqual(result.stats.missedIds, [])
  assert.deepEqual(result.nextTier, getTier(201))
  assert.deepEqual(g.calls, [['clear', 'checklist', 15.375, 2, result.stats]])
})

test('失败只收图鉴，同种多件可以同时出现在已找到和未找齐两栏', function () {
  const g = game('checklist')
  const result = g.finish('c')
  assert.equal(result.kind, 'lose')
  assert.equal(result.reason, 'mistake')
  assert.equal(result.stats.foundCount, 1)
  assert.equal(result.stats.mistakes, 1)
  assert.deepEqual(result.stats.foundIds, ['apple'])
  assert.deepEqual(result.stats.missedIds, ['apple'])
  assert.deepEqual(g.calls, [['collect', ['apple']]])
})

test('每日一房按开局日期和实际用时单独记录，不写主线成绩', function () {
  const g = game('checklist', { phase: 'daily', day: '2026-12-12', rival: 5 })
  const result = g.finish()
  assert.equal(result.kind, 'daily-done')
  assert.equal(result.replay.day, '2026-12-12')
  assert.equal(result.replay.rival, 5)
  assert.deepEqual(g.calls, [['daily', 15.375, result.stats]])
})

test('接力发起人只提交自己的一半并附上朋友件数，帮忙方只收图鉴', function () {
  const a = game('relay')
  const offer = a.finish()
  assert.equal(offer.kind, 'relay-offer')
  assert.equal(offer.left, 3)
  assert.equal(offer.aTime, 15.375)
  assert.equal(offer.stats.targetCount, 2)
  assert.deepEqual(a.calls, [['clear', 'relay', 15.375, 2, offer.stats]])
  const b = game('relay', { seat: 'b', aTime: 24 })
  const result = b.finish()
  assert.equal(result.kind, 'relay-done')
  assert.equal(result.aTime, 24)
  assert.equal(result.bTime, 15.375)
  assert.equal(result.replay.seat, 'b')
  assert.deepEqual(b.calls, [['collect', ['apple']]])
})

test('教程不记星，通关后引向自由寻物，重温教程回首页', function () {
  for (const review of [false, true]) {
    const g = game('checklist', { phase: 'tutorial', review, nextMode: 'checklist' })
    const result = g.finish()
    assert.equal(result.kind, 'tutorial-done')
    assert.equal(result.doneLabel, review ? '回首页' : '开始自由寻物')
    assert.equal(g.round.tutorial.step, 'done')
    assert.deepEqual(g.calls, [['collect', ['apple']], ['tutorial']])
  }
})

test('不速之客、记忆和连找使用各自进度，连找保持单独的结果类型', function () {
  for (const mode of ['mismatch', 'memory', 'rush']) {
    const g = game(mode)
    const result = g.finish()
    assert.equal(result.kind, mode === 'rush' ? 'rush-done' : 'win')
    assert.equal(result.replay.selectedMode, mode)
    assert.deepEqual(g.calls, [['clear', mode, 15.375, 2, result.stats]])
  }
})
