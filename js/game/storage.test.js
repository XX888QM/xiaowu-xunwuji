// 存档故障回归：node --test js/game/storage.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const { createSave } = require('./storage')

const KEY = 'zhaoyizhao-save-v3'
const OLD = JSON.stringify({ clears: 5, lastMode: 'checklist', collection: ['frog'] })

function memory(raw) {
  const store = {
    raw: raw,
    writes: 0,
    problems: [],
    get: function (key) {
      assert.equal(key, KEY)
      if (store.readError) throw new Error('read')
      return store.raw
    },
    set: function (key, value) {
      assert.equal(key, KEY)
      store.writes++
      if (store.writeError) throw new Error('write')
      if (!store.ignore) store.raw = value
    },
  }
  store.save = createSave(store, function (kind) { store.problems.push(kind) })
  return store
}

test('无存档可以建档，派生字段和结算不落盘', function () {
  const store = memory('')
  store.save.addClear('checklist', 20)
  assert.equal(createSave(store).clearsFor('checklist'), 1)
  const raw = JSON.parse(store.raw)
  assert.equal(raw.stars, undefined)
  assert.equal(raw.last, undefined)
  assert.deepEqual(store.problems, [])
})

test('首次读取失败不写回，读到真档后重新载入原进度', function () {
  const store = memory(OLD)
  store.readError = true
  store.save.setMode('relay')
  store.save.markTutorial()
  assert.equal(store.save.load().tutorialDone, true)
  assert.equal(store.writes, 0)
  assert.deepEqual(store.problems, ['read'])
  store.readError = false
  assert.equal(store.save.clearsFor('checklist'), 5)
  assert.equal(store.raw, OLD)
  store.save.setMode('relay')
  assert.equal(createSave(store).clearsFor('checklist'), 5)
})

test('损坏或无法辨认的内容保留原样，本局仍可继续', function () {
  for (const raw of ['{', 'null', '[]', '17', '{}', '{"wrong":true}', '{"levels":"bad"}']) {
    const store = memory(raw)
    store.save.setMode('relay')
    store.save.addClear('relay', 30)
    assert.equal(store.save.clearsFor('relay'), 1)
    assert.equal(store.raw, raw)
    assert.equal(store.writes, 0)
    assert.deepEqual(store.problems, ['read'])
  }
})

test('曾读到原档，读写故障时本局延续已有进度，恢复后补存一次', function () {
  for (const fault of ['readError', 'writeError', 'ignore']) {
    const store = memory(OLD)
    const save = store.save
    assert.equal(save.clearsFor('checklist'), 5)
    store[fault] = true
    save.beginRound({ mode: 'checklist', clears: 5 })
    const data = save.addClear('checklist', 20, 1, { foundIds: ['frog'] })
    assert.equal(data.clears, 6)
    assert.ok(data.stars > 0)
    save.collect(['frog'])
    assert.equal(save.load().seen.frog.n, 1)
    assert.equal(store.raw, OLD)
    assert.deepEqual(store.problems, [fault === 'readError' ? 'read' : 'write'])
    const before = store.writes
    store[fault] = false
    assert.equal(save.load().clears, 6)
    assert.equal(save.load().last.level, 5)
    assert.equal(store.writes, before + 1)
    const restored = createSave(store).load()
    assert.equal(restored.clears, 6)
    assert.equal(restored.stars, data.stars)
    assert.equal(restored.seen.frog.n, 1)
    assert.equal(restored.last, null)
  }
})

test('待补存期间原档被其他实例更新，不用旧进度覆盖', function () {
  const store = memory(OLD)
  store.writeError = true
  store.save.addClear('checklist', 20)
  store.writeError = false
  const newer = JSON.stringify({ clears: 12, lastMode: 'relay' })
  store.raw = newer
  assert.equal(store.save.clearsFor('relay'), 12)
  assert.equal(store.raw, newer)
  store.save.markTutorial()
  assert.equal(createSave(store).clearsFor('relay'), 12)
  assert.deepEqual(store.problems, ['write', 'conflict'])
})

test('从读取到写入之间原档被更新，放弃本次落盘', function () {
  const store = memory(OLD)
  const newer = JSON.stringify({ clears: 19 })
  const get = store.get
  store.get = function (key) {
    const raw = get(key)
    store.raw = newer
    store.get = get
    return raw
  }
  store.save.markTutorial()
  assert.equal(store.writes, 0)
  assert.equal(store.raw, newer)
  assert.equal(store.save.load().clears, 19)
  assert.deepEqual(store.problems, ['conflict'])
})

// 第一次成功写入后，模拟平台在回读验证时开始报错。
function failReadback(store) {
  const set = store.set
  store.set = function (key, value) {
    set(key, value)
    store.readError = true
    store.set = set
  }
}

test('写入成功但回读中断，期间新增的一关在恢复后补存，不误报冲突', function () {
  const store = memory(OLD)
  failReadback(store)
  store.save.setMode('relay')
  assert.equal(JSON.parse(store.raw).lastMode, 'relay')
  assert.equal(store.save.addClear('checklist', 20).clears, 6)
  store.readError = false
  assert.equal(store.save.load().clears, 6)
  assert.equal(createSave(store).clearsFor('checklist'), 6)
  assert.equal(store.writes, 2)
  assert.deepEqual(store.problems, ['write', 'read'])
})

test('写失败后重试落盘，只有回读那一次失败，后续进度仍能补存', function () {
  const store = memory(OLD)
  store.writeError = true
  store.save.setMode('relay')
  store.writeError = false
  failReadback(store)
  assert.equal(store.save.addClear('checklist', 20).clears, 6)
  store.readError = false
  assert.equal(store.save.load().clears, 6)
  assert.equal(createSave(store).load().lastMode, 'relay')
  assert.equal(createSave(store).clearsFor('checklist'), 6)
  assert.deepEqual(store.problems, ['write'])
})

test('回读丢失后识别已写入的同一份内容，不重复写入或提示冲突', function () {
  const store = memory(OLD)
  failReadback(store)
  store.save.setMode('relay')
  store.readError = false
  assert.equal(store.save.load().lastMode, 'relay')
  assert.equal(store.writes, 1)
  assert.deepEqual(store.problems, ['write'])
})

test('回读中断后其他实例保存了不同的进度，提示一次冲突并优先保留外部存档', function () {
  const store = memory(OLD)
  failReadback(store)
  store.save.setMode('relay')
  store.save.addClear('checklist', 20)
  const newer = JSON.stringify({ clears: 20 })
  store.raw = newer
  store.readError = false
  assert.equal(store.save.load().clears, 20)
  assert.equal(store.save.load().clears, 20)
  assert.equal(store.raw, newer)
  assert.equal(store.writes, 1)
  assert.deepEqual(store.problems, ['write', 'read', 'conflict'])
})

test('首次读取异常，恢复后确认没有存档才补存进度', function () {
  const store = memory('')
  store.readError = true
  store.save.addClear('checklist', 20)
  assert.equal(store.writes, 0)
  store.readError = false
  assert.equal(store.save.load().clears, 1)
  assert.equal(createSave(store).load().clears, 1)
  assert.equal(store.writes, 1)
})
