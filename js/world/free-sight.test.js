const test = require('node:test')
const assert = require('node:assert/strict')
const { fresh } = require('../game/storage')
const { freeSpec } = require('../game/free')
const { roundOf, buildRound } = require('../game/round-spec')
const houses = require('./houses/index')

test('自由寻物重玩原位置，厨房底架和童房地板的目标不被立柱或邻屋摆件挡住', async () => {
  const { measureLevel, PASS } = await import('../../tools/item-visibility.mjs')
  for (const [house, clears, seed, uid, spot] of [
    ['city', 207, 3833165129, 'speaker-12', [-7.76, 0.11, -3.03]],
    ['sweet', 208, 4053408567, 'newspaper-18', [-5.1, 0.02, 5.15]],
  ]) {
    const data = fresh()
    data.clearsBy.checklist = clears + 1
    data.levels.checklist = { [clears]: { house, seed, stars: 3, best: 53 } }
    const round = roundOf(freeSpec(data, { clears }), data)
    const { level } = buildRound(round, data, houses)
    const item = level.items.find(i => i.uid === uid && i.target)
    assert.ok(item, uid)
    assert.deepEqual([item.ax, item.ay, item.az], spot)
    const hidden = measureLevel(level).filter(i => i.v < PASS)
    assert.deepEqual(hidden, [], uid)
  }
})
