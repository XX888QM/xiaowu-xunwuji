const test = require('node:test')
const assert = require('node:assert/strict')
const { createClues, RIDDLES } = require('./clues')
const { ITEMS } = require('./items')
const { getTier } = require('./difficulty')
const { planFor, LEVEL_COUNT } = require('./plan')
const { houseById, houseFor, ORDER } = require('../world/houses/index')

const rooms = houseById('classic').rooms

test('每位稀客和错位物都有不同的谜面，谜面不直接说出物品名', function () {
  const pool = ITEMS.filter(item => item.role === 'foreign' || (item.wrongRooms && !item.odd && !item.prop))
  assert.equal(pool.length, 30)
  const lines = new Set()
  for (const item of pool) {
    const text = RIDDLES[item.id]
    assert.ok(text && !text.includes(item.name), item.name)
    lines.add(text)
    const astray = !!item.wrongRooms
    const room = astray ? item.wrongRooms[0] : 'kitchen'
    const clues = createClues([{ ...item, astray, room }], true, rooms)
    assert.equal(clues.message(0), (astray ? rooms[room].name + '里，' : '') + text)
  }
  assert.equal(lines.size, pool.length)
})

test('收纳盒只轮换尚未找到的同类物品，房间齐了才记完成', function () {
  const mine = [
    { id: 'apple', name: '苹果', room: 'kitchen' },
    { id: 'apple', name: '苹果', room: 'hall' },
    { id: 'fork', name: '叉子', room: 'kitchen' },
  ]
  const clues = createClues(mine, false, rooms)
  assert.equal(clues.current(), null)
  clues.select('apple', 1)
  assert.equal(clues.message(1), '去厨房找找苹果')
  clues.select('apple', 2)
  assert.equal(clues.current(), mine[1])
  mine[0].found = true
  clues.found(mine[0], 3)
  assert.equal(clues.cleared('kitchen'), false)
  mine[2].found = true
  clues.found(mine[2], 4)
  assert.equal(clues.cleared('kitchen'), true)
  assert.equal(clues.progress(), '1/2 间')
  assert.equal(clues.message(4), '厨房找齐啦！')
  clues.select('apple', 5)
  assert.equal(clues.current(), mine[1])
  assert.equal(clues.message(5), '去大厅找找苹果')
  clues.select('fork', 6)
  assert.match(clues.message(6), /叉子已经找齐/)
  assert.equal(clues.current(), mine[1])
})

test('200 关里每栋房子都有三种普通清单和大关、轻松关，原接力和稀客顺序不变', function () {
  const flavors = new Map(ORDER.map(id => [id, new Set()]))
  let last = ''
  for (let n = 0; n < LEVEL_COUNT; n++) {
    const id = houseFor({ mode: 'checklist', clears: n })
    assert.notEqual(id, last)
    if (n < 12) assert.equal(id, ORDER[n % ORDER.length])
    for (const mode of ['relay', 'mismatch']) assert.equal(houseFor({ mode, clears: n }), ORDER[n % ORDER.length])
    if (n >= 7) flavors.get(id).add(planFor(getTier(n)).flavor)
    last = id
  }
  for (const [id, set] of flavors) assert.deepEqual([...set].sort(), ['boss', 'deep', 'rest', 'standard', 'wide'], id)
})
