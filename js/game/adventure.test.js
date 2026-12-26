const test = require('node:test')
const assert = require('node:assert/strict')
const { createAdventure, COSTS, encodeHunt, decodeHunt } = require('./adventure')

const KEY = 'zhaoyizhao-adventure-v1'
const EMPTY = { done: [], paws: [], outfit: 0, bond: 0, display: -1 }

function memory(raw = '') {
  const store = {
    raw, writes: 0, problems: [], keys: new Set(),
    get(key) {
      this.keys.add(key)
      if (this.readError) throw new Error('read')
      return this.raw
    },
    set(key, value) {
      this.keys.add(key)
      this.writes++
      if (this.writeError) throw new Error('write')
      if (this.ignore) return false
      this.raw = value
      if (this.interrupt) this.readError = true
    },
  }
  store.save = createAdventure(store, kind => store.problems.push(kind))
  return store
}

test('奇遇只操作独立存档，首次通关展示摆件，重玩补爪印不重复计亲密度', () => {
  const store = memory()
  const save = store.save
  assert.deepEqual(save.load(), EMPTY)
  assert.deepEqual(save.complete(3), { ...EMPTY, done: [3], display: 3, bond: 1 })
  save.place(-1)
  save.complete(0, true)
  const last = save.complete(3, true)
  assert.deepEqual(last, { done: [3, 0], paws: [0, 3], display: -1, bond: 2, outfit: 0 })
  last.paws.push(9)
  last.done.length = 0
  save.complete(3, true)
  assert.equal(store.writes, 4)
  assert.deepEqual(save.place(0), { done: [3, 0], paws: [0, 3], display: 0, bond: 2, outfit: 0 })
  assert.deepEqual(createAdventure(store).load(), save.load())
  assert.deepEqual([...store.keys], [KEY])
  assert.deepEqual(store.problems, [])
})

test('爪印按关解锁六套装扮，越界参数、未获物品和非数字不写盘', () => {
  const store = memory()
  const save = store.save
  for (const n of [null, -1, 12, '0', NaN, 1.25, Infinity, true, {}]) {
    save.complete(n, true)
    save.wear(n)
    save.place(n)
  }
  save.place(0)
  save.bond('constructor')
  save.wear(1)
  assert.equal(store.writes, 0)
  assert.deepEqual(COSTS, [0, 1, 3, 6, 9, 12])
  for (let i = 0; i < 12; i++) {
    save.complete(i, true)
    for (let j = 0; j < COSTS.length; j++) {
      save.wear(0)
      assert.equal(save.wear(j).outfit, i + 1 >= COSTS[j] ? j : 0)
    }
  }
  assert.equal(createAdventure(store).load().outfit, 5)
  assert.equal(save.load().display, 0)
  assert.equal(save.load().bond, 12)
})

test('摸头、喂食和捡球每天各加一次，重启与跨午夜正确，时间倒退不重发', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 31, 23, 59, 59).getTime() })
  const store = memory()
  for (const verb of ['pet', 'eat', 'fetch']) store.save.bond(verb)
  const save = createAdventure(store)
  for (const verb of ['eat', 'fetch', 'pet']) assert.equal(save.bond(verb).bond, 3)
  assert.equal(store.writes, 3)
  t.mock.timers.tick(2000)
  assert.equal(save.bond('eat').bond, 4)
  assert.equal(save.bond('pet').bond, 5)
  assert.equal(save.complete(11).bond, 6)
  t.mock.timers.setTime(new Date(2026, 11, 31, 23, 59, 59).getTime())
  assert.equal(save.bond('eat').bond, 6)
  assert.deepEqual(store.problems, [])
})

test('无法识别或内部字段不一致的奇遇档留在原处，本局允许继续游玩', () => {
  const valid = { ...EMPTY, done: [0], bond: 1, days: ['', '', ''] }
  const bad = [
    { done: [0, 0] }, { done: [12] }, { done: ['1'] }, { paws: [1] }, { paws: [0, 0] },
    { display: 2 }, { outfit: 1 }, { outfit: -1 }, { bond: -1 }, { bond: 0.1 },
    { days: [null, '', ''] }, { days: ['2027-02-29', '', ''], bond: 2 }, { extra: true },
  ].map(patch => JSON.stringify({ ...valid, ...patch }))
  for (const raw of bad.concat(['{', 'null', '{}', '[]', '123', false, { done: [] }])) {
    const store = memory(raw)
    store.save.complete(2, true)
    store.save.wear(1)
    assert.deepEqual(store.save.flush(), { done: [2], paws: [2], display: 2, outfit: 1, bond: 1 })
    assert.equal(store.raw, raw)
    assert.equal(store.writes, 0)
    assert.deepEqual(store.problems, ['read'])
  }
})

test('首次读失败时，恢复后有既有存档就读回，无档才补存', () => {
  const prior = memory()
  const old = prior.save.complete(11)
  for (const raw of [prior.raw, '']) {
    const store = memory(raw)
    store.readError = true
    const local = store.save.complete(1)
    assert.equal(store.writes, 0)
    store.readError = false
    assert.deepEqual(store.save.flush(), raw ? old : local)
    assert.equal(store.writes, raw ? 0 : 1)
    assert.deepEqual(store.problems, ['read'])
  }
})

test('读写异常、静默丢写、写后回读中断都能续玩，恢复后只补存最新结果', () => {
  for (const fault of ['readError', 'writeError', 'ignore', 'interrupt']) {
    const store = memory()
    const save = store.save
    save.complete(0)
    store[fault] = true
    save.complete(1, true)
    save.wear(1)
    const last = save.bond('pet')
    const count = store.writes
    assert.deepEqual(last, { done: [0, 1], paws: [1], outfit: 1, display: 0, bond: 3 })
    store[fault] = store.readError = false
    assert.deepEqual(save.flush(), last)
    assert.deepEqual(createAdventure(store).load(), last)
    assert.deepEqual(save.load(), last)
    assert.equal(store.writes, count + 1)
    assert.deepEqual(store.problems, fault === 'interrupt' ? ['write', 'read'] : [fault === 'readError' ? 'read' : 'write'])
  }
})

test('待补存、写前与写后回读中发现外部更新，均保留有效外部存档', () => {
  const other = memory()
  const expected = other.save.complete(6, true)
  for (const when of ['retry', 'before', 'after']) {
    const store = memory()
    const { get, save } = store
    let reads = 0
    store.get = function (key) {
      reads++
      if ((when === 'before' && reads === 2) || (when === 'after' && reads === 3)) this.raw = other.raw
      return get.call(this, key)
    }
    store.writeError = when === 'retry'
    const first = save.complete(1)
    if (store.writeError) {
      store.writeError = false
      store.raw = other.raw
    } else assert.deepEqual(first, expected)
    assert.deepEqual(save.flush(), expected)
    assert.equal(store.writes, when === 'before' ? 0 : 1)
    assert.equal(store.raw, other.raw)
    assert.deepEqual(store.problems, when === 'retry' ? ['write', 'conflict'] : ['conflict'])
  }
})

test('自制挑战码固定七位，保留藏物顺序，六间屋与全部物件位置可往返', () => {
  assert.equal(encodeHunt({ room: 0, items: [0, 1, 2], spots: [0, 1, 2] }), '222FKS5')
  assert.deepEqual(decodeHunt('5CYN6NP'), { room: 5, items: [35, 34, 33], spots: [6, 5, 4] })
  for (let room = 0; room < 6; room++) {
    for (let n = 0; n < 36; n++) {
      const hunt = { room, items: [n, (n + 7) % 36, (n + 23) % 36], spots: [n % 7, (n + 1) % 7, (n + 5) % 7] }
      const code = encodeHunt(hunt)
      assert.match(code, /^[A-Z2-9]{7}$/)
      assert.deepEqual(decodeHunt(code), hunt)
    }
  }
})

test('重复、缺项、越界或不规范挑战拒绝；单字符误输和交换次序都能检出', () => {
  const code = '5CYN6NP'
  const valid = decodeHunt(code)
  for (const patch of [
    { room: '0' }, { room: 6 }, { room: -1 }, { room: 3.5 }, { items: null }, { items: [0, 0, 1] },
    { items: [0, 1, 36] }, { items: [0, 1, NaN] }, { items: [0, 1, '2'] }, { spots: [0, 0, 2] },
    { spots: [0, 1, 7] }, { spots: [1, 2] }, { spots: [1, 2, 3, 4] }, { spots: Array(3) },
  ]) assert.equal(encodeHunt({ ...valid, ...patch }), '')
  for (const invalid of [null, {}, [code], 123, '2222222', 'ZZZZZZZ', code.toLowerCase(), code + ' ', code.slice(1)]) {
    assert.equal(decodeHunt(invalid), null)
  }
  for (let i = 0; i < code.length; i++) {
    for (const c of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      if (code[i] !== c) assert.equal(decodeHunt(code.slice(0, i) + c + code.slice(i + 1)), null)
    }
    if (i) assert.equal(decodeHunt(code.slice(0, i - 1) + code[i] + code[i - 1] + code.slice(i + 1)), null)
  }
})
