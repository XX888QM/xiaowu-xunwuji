const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { bindRank } = require('./rank')
const { scheduledHouse } = require('./world/houses/index')
const { rankRows } = require('../open-data/rows')

const day = '2026-12-23'
function user(id, time, on = day) {
  return { openid: id, nickname: id, avatarUrl: '', KVDataList: [{ key: 'daily', value: JSON.stringify({ day: on, t: time }) }] }
}

function fakeWx(t, setting, modern = true) {
  const calls = []
  const canvas = modern ? { style: {} } : {}
  global.wx = {
    getOpenDataContext: () => ({ canvas, postMessage: data => calls.push(['post', data]) }),
    getSetting: o => o.success({ authSetting: setting }),
    authorize: o => { calls.push(['authorize', o.scope]); setting[o.scope] = !setting.refuse; setting.refuse ? o.fail() : o.success() },
    openSetting: o => { setting['scope.WxFriendInteraction'] = true; o.success({ authSetting: setting }) },
    setUserCloudStorage: o => { calls.push(['save', o.KVDataList]); o.complete() },
  }
  t.after(() => { delete global.wx })
  const state = { dpr: 2 }
  bindRank(state)
  return { rank: state.rank, calls, canvas }
}

test('好友排名只收当天的有效用时，同分并列，自己掉出榜尾也看得到', function () {
  const bad = { openid: 'bad', KVDataList: [{ key: 'daily', value: '{' }] }
  const users = [user('c', 90), user('old', 10, '2026-12-22'), user('a', 60), bad, user('zero', 0), user('b', 60), user('me', 300), { openid: 'none' }]
  assert.deepEqual(rankRows(users, day, 'me', 9).map(r => [r.name, r.place, r.me]), [['a', 1, false], ['b', 1, false], ['c', 3, false], ['me', 4, true]])
  assert.deepEqual(rankRows(users, day, 'me', 2).map(r => r.name), ['a', 'me'])
  assert.deepEqual(rankRows(null, day, '', 3), [])
})

test('没同意好友排名前不上传成绩，同意后只上传当天同一关的用时', function (t) {
  const setting = {}
  const g = fakeWx(t, setting)
  const daily = { lastDate: day, best: 88.4, house: scheduledHouse({ phase: 'daily', day }) }
  let done = 0
  g.rank.report(daily, () => { done += 1 })
  assert.deepEqual(g.calls, [])
  g.rank.join(false, ok => assert.equal(ok, true))
  const other = daily.house === 'snow' ? 'beach' : 'snow'
  for (const entry of [null, { ...daily, best: 0 }, { ...daily, house: other }]) g.rank.report(entry, () => { done += 1 })
  assert.equal(g.calls.length, 1)
  g.rank.report(daily, () => { done += 1 })
  assert.equal(done, 5)
  assert.deepEqual(g.calls[1], ['save', [{ key: 'daily', value: JSON.stringify({ day, t: 88.4 }) }]])
})

test('拒绝授权后可以从设置里打开，榜单离开页面就移出屏幕，老版本微信不调用新接口', function (t) {
  const setting = { refuse: true }
  const g = fakeWx(t, setting)
  assert.equal(g.canvas.style.left, '-10px')
  g.rank.join(false, ok => assert.equal(ok, false))
  g.rank.join(true, ok => assert.equal(ok, true))
  const box = { x: 20, y: 200, w: 300, h: 260 }
  g.rank.show(box, day)
  g.rank.show(box, day)
  assert.deepEqual(g.calls.filter(c => c[0] === 'post'), [['post', { type: 'daily', day, width: 300, height: 260, dpr: 2 }]])
  assert.equal(g.canvas.width, 600)
  assert.equal(g.canvas.style.top, '200px')
  g.rank.hide()
  assert.equal(g.canvas.style.width, '1px')
  const old = fakeWx(t, {}, false)
  assert.equal(old.rank.supported, false)
  old.rank.show(box, day)
  old.rank.hide()
  assert.deepEqual(old.calls, [])
})

test('开放数据域画出好友名次，没人上榜和读取失败都有说明', function () {
  for (const [reply, expected] of [
    [o => o.success({ data: [user('小红', 71.26), user('我', 90)] }), ['小红', '71.3 秒', '我', '90.0 秒']],
    [o => o.success({ data: [] }), ['今天还没人上榜']],
    [o => o.fail(), ['暂时读不到好友成绩']],
  ]) {
    let texts = []
    let receive
    const ctx = new Proxy({
      clearRect: () => { texts = [] }, fillText: value => texts.push(String(value)), measureText: value => ({ width: String(value).length * 10 }),
    }, { get: (o, key) => o[key] || (() => {}) })
    const dir = path.join(__dirname, '../open-data')
    vm.runInNewContext(fs.readFileSync(path.join(dir, 'index.js'), 'utf8'), {
      require: id => require(path.join(dir, id)),
      wx: {
        getSharedCanvas: () => ({ width: 600, height: 520, getContext: () => ctx }), createImage: () => ({}),
        onMessage: fn => { receive = fn }, getUserInfo: o => { o.success({ data: [{ openId: '我' }] }); o.complete() },
        getFriendCloudStorage: reply,
      },
    })
    receive({ type: 'daily', day, width: 300, height: 260, dpr: 2 })
    for (const text of expected) assert.ok(texts.includes(text), text)
  }
})
