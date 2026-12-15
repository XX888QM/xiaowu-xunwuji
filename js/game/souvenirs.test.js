// node --test js/game/souvenirs.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const { ORDER } = require('../world/houses/index')
const { buildLevel } = require('./level')
const { getTier } = require('./difficulty')
const { routeFor, createTrail, trailFor, readStampBook, loadStamps, earnStamp, settleStamp } = require('./souvenirs')

function level(...ids) {
  return { items: ids.map(id => ({ id, mine: true })) }
}

test('预览和闯关都取首次出现的前三种自有目标，种子为零时也一致', () => {
  const input = level('duck', 'duck', 'apple', 'cat', 'frog')
  input.items.unshift({ id: 'chest', bonus: true }, { id: 'frog', target: true, mine: false })
  assert.deepEqual(routeFor(input), ['duck', 'apple', 'cat'])
  const options = { mode: 'checklist', phase: 'formal', tier: getTier(200), seed: 0, house: 'forest' }
  const preview = buildLevel(options)
  const ids = routeFor(preview)
  assert.equal(ids.length, 3)
  const trail = createTrail(buildLevel(options))
  assert.deepEqual(trail.ids, ids)
  assert.equal(trail.index, 0)
  for (const id of ids) assert.equal(trail.take(id), true)
  assert.equal(trail.done, true)
  assert.equal(createTrail(preview).index, 0)
})

test('不到三种或没有可用目标时不会误报完成或错过', () => {
  for (const input of [null, {}, level(), level('apple', 'cat', 'apple'), level('cat', 'frog', '')]) {
    const trail = createTrail(input)
    assert.deepEqual(trail.ids, [])
    assert.equal(trail.take('apple'), false)
    assert.equal(trail.index, 0)
    assert.equal(trail.done, false)
    assert.equal(trail.missed, false)
  }
})

test('可以穿插其他目标，后续目标提前拿走一部分仍可用最后一件完成', () => {
  const trail = createTrail(level('a', 'a', 'b', 'c', 'b', 'c', 'd'))
  assert.equal(trail.take('c'), false)
  assert.equal(trail.take('b'), false)
  assert.equal(trail.take('a'), true)
  assert.equal(trail.take('a'), false)
  assert.equal(trail.take('d'), false)
  assert.equal(trail.index, 1)
  assert.equal(trail.take('b'), true)
  assert.equal(trail.missed, false)
  assert.equal(trail.take('c'), true)
  assert.equal(trail.index, 3)
  assert.equal(trail.done, true)
  assert.equal(trail.missed, false)
  assert.equal(trail.take('c'), false)
})

test('后续任一步提前取尽即错过，别人的同款不算剩余件数，重新开局不继承状态', () => {
  for (const id of ['b', 'c']) {
    const input = level('a', 'b', 'c', id)
    input.items.push({ id, mine: false })
    const trail = createTrail(input)
    assert.equal(trail.take(id), false)
    assert.equal(trail.missed, false)
    assert.equal(trail.take(id), false)
    assert.equal(trail.missed, true)
    assert.equal(trail.take('a'), false)
    assert.equal(trail.index, 0)
    assert.equal(trail.done, false)
    const fresh = createTrail(input)
    for (const next of ['a', 'b', 'c']) assert.equal(fresh.take(next), true)
    assert.equal(fresh.done, true)
  }
})

function memory(raw = new Map()) {
  const reads = []
  const writes = []
  const storage = {
    get(key) {
      reads.push(key)
      return raw.has(key) ? raw.get(key) : ''
    },
    set(key, value) {
      writes.push(key)
      raw.set(key, value)
    },
  }
  return { storage, raw, reads, writes }
}

const keyFor = house => 'zhaoyizhao-stamp-' + house

test('开局读取失败后恢复，或游玩中另一实例先集齐，错过顺序也不提示重玩', () => {
  for (const alreadyOwned of [true, false]) {
    const p = memory()
    const other = memory(p.raw)
    for (const house of ORDER) {
      if (alreadyOwned || house !== 'beach') assert.equal(earnStamp(other, house), 'new')
    }
    const get = p.storage.get
    let attempts = 0
    p.storage.get = key => {
      if (alreadyOwned && key === keyFor('beach') && ++attempts <= 2) throw new Error('开局暂时不可读')
      return get(key)
    }
    const payload = {
      phase: 'formal', selectedMode: 'checklist', clears: 200,
      level: { ...level('a', 'b', 'c'), mode: 'checklist', house: 'beach' },
    }
    const trail = trailFor(payload, { clearsBy: { checklist: 200 } }, p)
    assert.ok(trail)
    if (!alreadyOwned) assert.equal(earnStamp(other, 'beach'), 'new')
    trail.take('b')
    assert.equal(trail.missed, true)
    assert.equal(settleStamp(p, 'beach', trail.done), null)
    assert.deepEqual(loadStamps(p), ORDER)
    assert.deepEqual(p.writes, [])
  }
})

test('只有本房确认空白时才提示错过，其他房子未知仅隐藏总数', () => {
  const p = memory()
  p.raw.set(keyFor('snow'), 'earned-v2')
  assert.equal(settleStamp(p, 'snow', false), null)
  assert.equal(settleStamp(null, 'beach', false), null)
  assert.equal(settleStamp(p, 'unknown', false), null)
  assert.deepEqual(settleStamp(p, 'beach', false), { house: 'beach', status: 'missed', count: null })
  assert.deepEqual(p.writes, [])
})

test('旅行册分开列出持有和未确认的房子，单次读错可恢复，未知版本不当成空白', () => {
  const p = memory()
  assert.equal(earnStamp(p, 'snow'), 'new')
  assert.equal(earnStamp(p, 'beach'), 'new')
  p.raw.set(keyFor('classic'), 'earned-v2')
  const get = p.storage.get
  let snowReads = 0
  p.storage.get = key => {
    if (key === keyFor('forest')) throw new Error('持续读取失败')
    if (key === keyFor('snow') && ++snowReads === 1) throw new Error('临时读取失败')
    return get(key)
  }
  assert.deepEqual(readStampBook(p), { houses: ['beach', 'snow'], unknown: ['classic', 'forest'] })
  assert.equal(snowReads, 2)
  assert.deepEqual(loadStamps(p), ['beach', 'snow'])
  assert.deepEqual(p.writes, [keyFor('snow'), keyFor('beach')])
  assert.deepEqual(readStampBook(null), { houses: [], unknown: ORDER })
})

test('写入结果和回读矛盾时不报新章，恢复后按已有处理，不重复写', () => {
  const p = memory()
  const set = p.storage.set
  p.storage.set = (key, value) => { set(key, value); return false }
  assert.deepEqual(settleStamp(p, 'city', true), { house: 'city', status: 'error', count: null })
  assert.equal(settleStamp(p, 'city', true), null)
  assert.deepEqual(p.writes, [keyFor('city')])
})

test('六栋独立收集，反向取得、重启重读和重复领取都不影响其他存储', () => {
  const p = memory()
  assert.deepEqual(loadStamps(p), [])
  for (const house of ORDER.slice().reverse()) {
    assert.equal(earnStamp(p, house), 'new')
    assert.equal(earnStamp(memory(p.raw), house), 'owned')
  }
  assert.deepEqual(loadStamps(memory(p.raw)), ORDER)
  assert.deepEqual(p.writes.slice().reverse(), ORDER.map(keyFor))
  assert.ok(p.reads.every(key => ORDER.map(keyFor).includes(key)))
  assert.deepEqual(Array.from(p.raw.keys()).reverse(), ORDER.map(keyFor))
  for (const house of ORDER) assert.equal(earnStamp(p, house), 'owned')
  assert.equal(p.writes.length, ORDER.length)
})

test('未知房号不读写，损坏值、零值和未来版本保留原样，不妨碍其他房子的印章', () => {
  const p = memory()
  for (const house of ['unknown', '', 0, null, undefined]) assert.equal(earnStamp(p, house), 'error')
  assert.equal(p.reads.length, 0)
  assert.equal(earnStamp(p, 'snow'), 'new')
  const key = keyFor('beach')
  for (const bad of ['{', 'null', '0', 0, false, {}, 'earned-v2']) {
    p.raw.set(key, bad)
    assert.equal(earnStamp(p, 'beach'), 'error')
    assert.equal(p.raw.get(key), bad)
    assert.deepEqual(loadStamps(p), ['snow'])
  }
  assert.deepEqual(p.writes, [keyFor('snow')])
})

test('读取异常或写前出现新格式时不写回，不影响其余房子的读取', () => {
  const p = memory()
  assert.equal(earnStamp(p, 'forest'), 'new')
  const get = p.storage.get
  p.storage.get = function (key) {
    if (key === keyFor('beach')) throw new Error('读取失败')
    return get(key)
  }
  assert.equal(earnStamp(p, 'beach'), 'error')
  assert.deepEqual(loadStamps(p), ['forest'])
  p.storage.get = function (key) {
    const value = get(key)
    p.raw.set(key, 'earned-v2')
    return value
  }
  assert.equal(earnStamp(p, 'city'), 'error')
  assert.equal(p.raw.get(keyFor('city')), 'earned-v2')
  assert.deepEqual(p.writes, [keyFor('forest')])
})

test('抛错、静默未写入和回读失败均不报成功，恢复后只认实际落盘的值', () => {
  assert.deepEqual(loadStamps(null), [])
  assert.equal(earnStamp({}, 'beach'), 'error')
  for (const fault of ['throw', 'ignore', 'readback']) {
    const p = memory()
    if (fault === 'throw') p.storage.set = () => { throw new Error('写入失败') }
    if (fault === 'ignore') p.storage.set = () => {}
    if (fault === 'readback') {
      p.storage.get = key => {
        if (p.raw.has(key)) throw new Error('读回失败')
        return ''
      }
    }
    assert.equal(earnStamp(p, 'beach'), 'error')
    const recovered = memory(p.raw)
    assert.equal(earnStamp(recovered, 'beach'), fault === 'readback' ? 'owned' : 'new')
    assert.equal(earnStamp(recovered, 'beach'), 'owned')
    assert.deepEqual(loadStamps(recovered), ['beach'])
  }
})
