// node --test js/main.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const houses = require('./world/houses/index')
const { createResultScene, story } = require('./scenes/result')
const { createFreeScene } = require('./scenes/free')
const { createDailyScene } = require('./scenes/daily')
const { createSettingsScene } = require('./scenes/settings')
const { createSave } = require('./game/storage')
const { COLLECTABLE, collectedCount, dayKey } = require('./game/progress')
const { resolveSeed, replayOf } = require('./game/round-spec')
const { freeSpec } = require('./game/free')

// 运行真实主循环和结算页 update。模拟慢机每次只能建一步，切换房子必须从头建。
async function game(waitForExtra, initialSave = '', options = {}) {
  const g = { plays: [], rounds: [], updates: [], work: [], downloads: [], destroyed: [] }
  const noop = function () {}
  let now = 0
  let raf
  let house = 'classic'
  let left = 0
  const platform = {
    kind: options.kind || 'wx', width: 390, height: 844, dpr: 2, safe: { top: 92, bottom: 34 },
    ctx: new Proxy({
      measureText: () => ({ width: 120 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
    }, { get: (obj, key) => obj[key] || noop }),
    unlockAudio: noop,
    now: () => now, raf: fn => { raf = fn },
    onHide: fn => { g.hide = fn }, onShow: fn => { g.show = fn },
    getQuery: () => options.query || {}, setShare: card => { g.share = card }, setBgm: noop, loadMusic: noop,
    storage: {
      get: () => initialSave,
      set: function (key, raw) {
        if (g.failWrite) throw new Error('模拟写入失败')
        initialSave = raw
      },
    },
  }
  if (options.snapshots) {
    platform.canvas = { width: 780, height: 1688 }
    platform.createCanvas = (width, height) => ({ width, height, getContext: () => platform.ctx })
  }
  g.frame = function (ms, count = 1) {
    for (let i = 0; i < count; i++) {
      now += ms
      raf()
    }
  }
  const deps = {
    './platform': { createPlatform: () => platform },
    './input': { bindPointer: (_, receive) => { g.pointer = receive } },
    './game/storage': { createSave: function (store, notify) {
      const save = createSave(store, notify)
      const begin = save.beginRound
      save.beginRound = function (info) { g.rounds.push(info.clears); g.info = info; begin(info) }
      return save
    } },
    './assets': { loadImages: (p, manifest) => { g.manifest = manifest; return Promise.resolve({}) } },
    './world/houses/index': Object.assign({}, houses, {
      isLoaded: id => id === 'classic' || !waitForExtra,
      houseById: id => houses.houseById(waitForExtra ? 'classic' : id),
      houseFor: spec => waitForExtra ? 'classic' : houses.houseFor(spec),
      loadExtra: fn => {
        if (!waitForExtra) return fn(true)
        g.downloads.push(ok => { waitForExtra = !ok; fn(ok) })
      },
    }),
    './room3d': {
      available: () => true, refresh: noop, warmItems: noop,
      prepWork: function (p, id, budget) {
        g.work.push([id, budget])
        if (id && id !== house) { house = id; left = 5 }
        return Math.max(0, --left)
      },
    },
    './adventure/game': {
      createAdventureScene: (app, page, param) => {
        g.scene = page
        g.hunt = param
        g.entries = (g.entries || 0) + 1
        return { draw() { house = 'custom'; g.customDraws = (g.customDraws || 0) + 1 } }
      },
    },
    './scenes/boot': { createBootScene: app => { g.app = app; g.scene = 'boot'; return {} } },
    './scenes/home': { createHomeScene: () => { g.scene = 'home'; return {} } },
    './scenes/settings': { createSettingsScene: (app, origin) => {
      const settings = createSettingsScene(app, origin)
      return { key: settings.key, update: settings.update, destroy: settings.destroy }
    } },
    './scenes/free': { createFreeScene: app => {
      g.scene = 'free'
      g.freeScene = createFreeScene(app)
      return { update: g.freeScene.update, destroy: g.freeScene.destroy }
    } },
    './scenes/daily': { createDailyScene: app => {
      g.scene = 'daily'
      g.daily = createDailyScene(app)
      return { update: g.daily.update, destroy: g.daily.destroy }
    } },
    './scenes/result': { createResultScene: (app, data) => {
      g.result = data
      return { update: createResultScene(app, data).update }
    } },
    './scenes/play': { createPlayScene: (app, data) => {
      g.scene = 'play'
      g.plays.push(data.seed)
      if (options.playScene) return options.playScene(app, data)
      return {
        update: (dt, activeDt) => { g.lastUpdate = data.seed; g.updates.push([dt, activeDt]) },
        destroy: () => g.destroyed.push(data.seed),
      }
    } },
  }
  vm.runInNewContext(fs.readFileSync(require.resolve('./main'), 'utf8'), {
    require: id => deps[id] || require(id),
    window: { addEventListener: (name, fn) => { if (name === 'keydown') g.key = key => fn({ key }) } },
    wx: options.wx,
    setTimeout: (fn, delay) => delay === 15000 ? (g.timeout = fn) : fn(), // 模拟启动时等分包超时
    console: { error: err => { throw err } },
  })
  await new Promise(resolve => setImmediate(resolve))
  g.frame(5100)
  return g
}

const challenge = { mode: 'checklist', seed: '42', clears: '1', t: '12' }
const invite = { mode: 'hunt', code: '222FKS5' }

test('从奇遇切换到别栋房子的好友挑战，旧舞台不再拆掉分步构建的房子', async () => {
  for (const snapshots of [false, true]) {
    const g = await game(false, '', { snapshots })
    g.app.openAdventure('story', 0)
    g.frame(50, 12)
    assert.equal(g.scene, 'story')
    const count = g.customDraws
    g.hide()
    g.show({ scene: 1007, query: { mode: 'checklist', seed: '712', clears: '1', house: 'forest' } })
    g.frame(50, 16)
    assert.equal(g.customDraws, count)
    assert.deepEqual(g.plays, [712])
    assert.equal(g.app.lastPlay.level.house, 'forest')
  }
})

test('藏物卡去重，坏卡、下载失败和迟到的回调不覆盖其他关，失败可重进', async () => {
  const jobs = []
  const wx = { loadSubpackage: o => jobs.push(o) }
  const g = await game(false, '', { query: invite, wx })
  assert.equal(jobs[0].name, 'adventure')
  jobs[0].fail()
  g.frame(50, 3)
  assert.equal(g.scene, 'home')
  g.show({ scene: 1007, query: invite })
  assert.equal(jobs.length, 2)
  g.hide()
  jobs[1].success()
  g.frame(100, 6)
  assert.equal(g.scene, 'home')
  g.show({ query: invite })
  g.frame(50, 3)
  assert.deepEqual(g.hunt, { room: 0, items: [0, 1, 2], spots: [0, 1, 2] })
  g.show({ query: { mode: 'hunt', code: '222FKSS' } })
  g.show({ query: invite })
  assert.equal(g.entries, 1)
  assert.deepEqual(g.rounds, [])
  const next = await game(false, '', { query: invite, wx })
  next.show({ query: { mode: 'checklist', seed: '99', clears: '1' } })
  jobs[2].success()
  next.timeout()
  next.frame(50, 20)
  assert.deepEqual(next.plays, [99])
  assert.equal(next.entries, undefined)
})

test('奇遇分包超时停在原页，后续点开重试只响应新任务', async () => {
  const jobs = []
  const g = await game(false, '', { wx: { loadSubpackage: o => jobs.push(o) } })
  g.app.openAdventure('book')
  g.timeout()
  g.frame(20, 3)
  assert.equal(g.scene, 'home')
  g.app.openAdventure('book')
  jobs[0].success()
  g.frame(20, 3)
  assert.equal(g.scene, 'home')
  jobs[1].success()
  g.frame(20, 3)
  assert.equal(g.scene, 'book')
  assert.equal(g.entries, 1)
})

test('镜框过渡期间点击原设置位置不会跳过教程，旧按压即使在过渡后松手也无效', async t => {
  t.mock.method(require('./room3d'), 'paint', () => {})
  const g = await game(false, '', { snapshots: true, playScene: require('./scenes/play').createPlayScene })
  g.app.openTutorial()
  const touch = (type, id) => g.pointer({ type, id, x: 341, y: 123 })
  g.frame(115)
  touch('down', 7)
  g.frame(35)
  touch('up', 7)
  assert.equal(g.app.save.load().tutorialDone, false)
  touch('down', 8)
  g.frame(200)
  touch('up', 8)
  assert.equal(g.app.save.load().tutorialDone, false)
  assert.equal(g.rounds.length, 1)
  touch('down', 8)
  touch('up', 8)
  assert.equal(g.app.save.load().tutorialDone, true)
  assert.equal(g.rounds.length, 2)
})

test('镜框展开时快捷键、滚轮和跨场景触摸不会穿透，结束后立即响应', async () => {
  const received = []
  const g = await game(false, '', { snapshots: true, playScene: () => ({
    key: key => received.push(key), pointer: e => received.push(e.type), wheel: () => received.push('wheel'),
  }) })
  g.app.openPlay({ seed: 7, clears: 0 })
  g.frame(339)
  g.key('Escape')
  g.pointer({ type: 'wheel' })
  g.pointer({ type: 'down', id: 0 })
  g.frame(2)
  g.pointer({ type: 'move', id: 0 })
  g.pointer({ type: 'up', id: 0 })
  assert.deepEqual(received, [])
  g.key('Escape')
  g.pointer({ type: 'wheel' })
  g.pointer({ type: 'down', id: 0 })
  g.pointer({ type: 'up', id: 0 })
  assert.deepEqual(received, ['Escape', 'wheel', 'down', 'up'])
})

test('首页预热跨零点沿用同一局，回首页后新开才按今天取种子', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-15T23:59:59').getTime() })
  const g = await game(false, JSON.stringify({ tutorialDone: true }))
  assert.ok(g.manifest.some(item => item.id === 'menu-scout' && item.src === 'images/menu/scout.png'))
  assert.equal(new Set(g.manifest.map(item => item.id)).size, g.manifest.length)
  const before = g.app.prepareNext()
  t.mock.timers.tick(2000)
  assert.notEqual(resolveSeed({ clears: 0 }), before.seed)
  g.app.begin('checklist')
  assert.equal(g.info.seed, before.seed)
  assert.equal(g.info.startDay, '2026-12-16')
  g.app.openHome()
  g.app.begin('checklist')
  assert.equal(g.info.seed, resolveSeed({ clears: 0 }))
})

test('每日跨零点完成计入开局日，同局重试保留原布局但不改今天纪录', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-15T23:59:59').getTime() })
  const g = await game(false, JSON.stringify({ tutorialDone: true }))
  g.app.openDaily()
  g.frame(50, 20)
  g.daily.key('Enter')
  g.frame(50, 20)
  const first = g.app.lastPlay
  assert.equal(first.day, '2026-12-15')
  t.mock.timers.tick(2000)
  const win = g.app.save.recordDaily(42, {})
  assert.equal(win.last.practice, false)
  assert.equal(win.daily.lastDate, first.day)
  g.app.openPlay(replayOf(first))
  g.frame(50, 20)
  assert.deepEqual(g.app.lastPlay.level, first.level)
  assert.equal(g.info.startDay, '2026-12-16')
  const retry = g.app.save.recordDaily(19, {})
  assert.equal(retry.last.why, 'day')
  assert.deepEqual(retry.daily, win.daily)
  g.app.openDaily()
  g.frame(50, 20)
  g.daily.key('Enter')
  g.frame(50, 20)
  assert.equal(g.app.lastPlay.day, '2026-12-16')
  assert.notEqual(g.app.lastPlay.seed, first.seed)
})

test('预览和实际选房同局，跨零点不重抽，预览物件不带入正式局', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-15T23:59:59').getTime() })
  const g = await game(false, JSON.stringify({ clears: 200 }))
  g.frame(50, 10)
  g.app.openFree()
  assert.equal(g.scene, 'free')
  const spec = freeSpec(g.app.save.load(), { house: 'beach', variant: 2 })
  let preview
  const prepared = g.app.prepareNext(spec, full => { preview = full })
  assert.equal(preview.level.house, 'beach')
  assert.deepEqual(g.rounds, [])
  preview.level.items[0].found = true
  t.mock.timers.tick(2000)
  assert.notEqual(resolveSeed(spec), prepared.seed)
  g.app.openPlay(spec)
  g.frame(50, 20)
  const actual = g.app.lastPlay
  assert.equal(g.info.seed, prepared.seed)
  assert.equal(g.info.house, 'beach')
  assert.equal(actual.level.items[0].found, undefined)
  assert.deepEqual(actual.level.items.map(item => item.uid), preview.level.items.map(item => item.uid))
  const replay = replayOf(actual)
  assert.equal(replay.strictHouse, true)
  g.app.openPlay(replay)
  g.frame(50, 20)
  assert.deepEqual(g.app.lastPlay.level, actual.level)
  const result = g.app.save.addClear('checklist', 24, 10, { mistakes: 0, hintsUsed: 0 })
  assert.equal(result.clearsBy.checklist, 201)
  assert.equal(result.levels.checklist[200].seed, prepared.seed)
  assert.equal(result.levels.checklist[200].house, 'beach')
})

test('显式选房失败留在选择页，可立刻重试，未下载成功不提供错屋预览', async () => {
  const g = await game(true, JSON.stringify({ clears: 200 }))
  g.downloads.shift()(false)
  g.app.openFree()
  const spec = freeSpec(g.app.save.load(), { house: 'forest', seed: 0 })
  g.app.prepareNext(spec, () => assert.fail('房子未加载'))
  g.app.openPlay(spec)
  g.downloads.shift()(false)
  assert.equal(g.scene, 'free')
  assert.deepEqual(g.rounds, [])
  assert.match(g.app.toast.text, /联网后再试/)
  g.app.openPlay(spec)
  g.downloads.shift()(true)
  g.frame(50, 20)
  assert.deepEqual(g.plays, [0])
  assert.equal(g.info.house, 'forest')
  assert.equal(g.info.seed, 0)
})

test('无用时分享冷启动失败可回首页，重开原卡成功后只登记一次', async () => {
  const query = { mode: 'checklist', seed: '0', clears: '12', house: 'forest' }
  const g = await game(true, '', { query })
  g.downloads.forEach(done => done(false))
  assert.equal(g.scene, 'home')
  assert.deepEqual(g.rounds, [])
  g.frame(3100)
  g.show({ scene: 1007, query })
  g.downloads.at(-1)(true)
  g.frame(50, 20)
  assert.deepEqual(g.plays, [0])
  assert.equal(g.info.house, 'forest')
})

test('普通关离线回第一栋，重玩沿用开局房子，后续新开按主线轮换', async () => {
  const g = await game(true, JSON.stringify({ clears: 1 }))
  g.downloads.shift()(false)
  g.app.begin('checklist')
  const offline = g.app.lastPlay
  assert.equal(offline.level.house, 'classic')
  g.frame(61000)
  g.app.openPlay(replayOf(offline))
  assert.deepEqual(g.app.lastPlay.level, offline.level)
  g.app.begin('checklist')
  g.downloads.shift()(true)
  g.frame(50, 20)
  assert.equal(g.info.house, 'beach')
})

test('网页仅已解锁可进入自由选房，越级分享与调试练习不摆宝箱、不推进本地关数', async () => {
  for (const n of [199, 200]) {
    const g = await game(false, JSON.stringify({ clears: n }), { kind: 'web', query: { scene: 'free' } })
    g.frame(50, 10)
    assert.equal(g.scene, n === 199 ? 'home' : 'free')
    assert.equal(g.app.save.clearsFor('checklist'), n)
    assert.deepEqual(g.rounds, [])
    if (n === 200) {
      g.freeScene.key('Enter')
      g.frame(50, 20)
      assert.deepEqual(g.rounds, [200])
      assert.equal(g.info.house, houses.scheduledHouse({ mode: 'checklist', clears: n }))
    }
  }
  for (const query of [{ play: 'checklist' }, { mode: 'checklist' }]) {
    const g = await game(false, JSON.stringify({ clears: 199 }), { kind: 'web' })
    g.frame(50, 10)
    g.show({ query: { ...query, house: 'classic', seed: '0', clears: '209' } })
    g.frame(50, 20)
    assert.equal(g.info.clears, 209)
    assert.equal(g.app.lastPlay.level.items.some(item => item.bonus), false)
    assert.equal(g.app.save.openChest(209).fresh, false)
    const result = g.app.save.addClear('checklist', 20, 3, {})
    assert.equal(result.last.ahead, true)
    assert.equal(result.clearsBy.checklist, 199)
    assert.equal(result.stars, 0)
    assert.deepEqual(result.decor.chests, [])
    g.app.openPlay({ seed: 0, house: 'classic', clears: 199 })
    assert.equal(g.app.lastPlay.level.items.some(item => item.bonus), true)
  }
})

test('从首页的稀客挑战补齐图鉴，成就解锁且主线不跳关，重玩不受新图鉴影响', async () => {
  const ordinary = COLLECTABLE.filter(item => item.role === 'normal').map(item => item.id)
  const g = await game(false, JSON.stringify({ tutorialDone: true, clearsBy: { checklist: 7 }, collection: ordinary }))
  g.frame(50, 10) // 第 8 关的海边小屋尚需分帧预热
  let completed = 0
  for (let i = 0; i < 20; i++) {
    g.app.openMismatch()
    g.frame(50, 20)
    const p = g.app.lastPlay
    assert.equal(p.selectedMode, 'mismatch')
    assert.equal(p.clears, i)
    const foundIds = p.level.items.filter(v => v.mine).map(v => v.id)
    const result = g.app.save.addClear(p.selectedMode, 40, foundIds.length, { foundIds, house: p.level.house })
    assert.equal(result.clearsBy.checklist, 7)
    assert.equal(result.clearsBy.mismatch, i + 1)
    if (result.last.newAchievements.includes('albumAll')) completed++
    g.app.openPlay({ selectedMode: p.selectedMode, seed: p.seed, clears: i, house: p.level.house })
    g.frame(50, 20)
    assert.deepEqual(g.app.lastPlay.level, p.level)
    if (completed) break
  }
  const data = g.app.save.load()
  assert.equal(collectedCount(data.collection), 98)
  assert.equal(completed, 1)
  assert.ok(data.ach.got.albumAll)
  assert.equal(data.lastMode, 'checklist')
})

test('宝箱奖励不盖住同一帧的写入警告，存储恢复后不会重复奖励', async () => {
  const g = await game()
  g.failWrite = true
  const save = g.app.save
  assert.equal(save.openChest(9).fresh, true)
  g.app.toastMessage('发现彩蛋宝箱！')
  assert.match(g.app.toast.text, /暂未保存/)
  save.addClear('checklist', 13, 3, { foundIds: ['apple'] })
  g.failWrite = false
  g.frame(50, 90)
  assert.deepEqual(save.load().decor.chests, [9])
  assert.equal(save.openChest(9).fresh, false)
  assert.equal(save.clearsFor('checklist'), 1)
  g.app.toastMessage('正常提示')
  assert.equal(g.app.toast.text, '正常提示')
})

test('自主开局不带上次好友的用时，新分享按同一栋房还原，旧分享按原顺序', async () => {
  const g = await game()
  const old = { ...challenge, clears: '12' }
  g.show({ query: old })
  g.app.openPlay(g.result.play)
  g.frame(50, 20)
  assert.equal(g.app.lastPlay.rival, 12)
  assert.equal(g.app.lastPlay.level.house, 'classic')
  g.app.openPlay({ selectedMode: 'checklist', seed: 42, clears: 12 })
  g.frame(50, 20)
  const full = g.app.lastPlay
  assert.equal(full.rival, 0)
  assert.equal(full.level.house, 'beach')
  const replay = { ...old, phase: 'formal', selectedMode: 'checklist', house: full.level.house }
  g.app.openResult({ kind: 'win', selectedMode: 'checklist', elapsed: 12, replay })
  const card = Object.fromEntries(new URLSearchParams(g.share.query))
  assert.equal(card.house, 'beach')
  g.show({ query: card })
  g.app.openPlay(g.result.play)
  g.frame(50, 20)
  assert.deepEqual(g.app.lastPlay.level, full.level)
})

test('结算页已在预热主线，选择好友另一栋房子时只建目标房子，分帧后开局一次', async () => {
  const g = await game()
  g.show({ query: challenge })
  g.frame(50, 40)
  assert.deepEqual(g.work.at(-1), ['classic', 4])
  g.work.length = 0
  g.app.openPlay(g.result.play)
  g.frame(50, 6)
  assert.deepEqual(g.plays, [])
  g.frame(50, 144)
  assert.deepEqual(g.plays, [42])
  assert.deepEqual(g.rounds, [1])
  assert.deepEqual(g.work[0], ['beach', 24])
  assert.ok(g.work.slice(1).every(([id, budget]) => id === 'beach' && budget === 12))
})

test('过场切后台后打开挑战卡，旧关不覆盖说明卡、不登记开局', async () => {
  const g = await game()
  g.app.openPlay({ seed: 7, clears: 2 })
  g.frame(50, 2)
  g.hide()
  g.show({ scene: 1007, query: challenge })
  g.frame(50, 20)
  assert.equal(g.result.kind, 'vs-intro')
  assert.deepEqual(g.plays, [])
  assert.deepEqual(g.rounds, [])
  assert.equal(g.app.lastPlay, undefined)
})

test('暂停设置页接到直达分享，下载失败后仍可按返回键回到原局', async () => {
  for (const inBackground of [false, true]) {
    const g = await game(true)
    g.downloads.shift()(false)
    g.app.openPlay({ seed: 7, clears: 0 })
    g.app.openSettings('pause')
    g.hide()
    g.show({ scene: 1007, query: { mode: 'checklist', seed: '0', clears: '1', house: 'beach' } })
    g.frame(50)
    if (inBackground) g.hide()
    g.downloads.shift()(false)
    if (inBackground) g.show({ query: {} })
    g.frame(50, 2)
    assert.match(g.app.toast.text, /联网后再试/)
    assert.equal(g.lastUpdate, undefined)
    g.key('Escape')
    g.frame(50)
    assert.equal(g.lastUpdate, 7)
    assert.deepEqual(g.destroyed, [])
    assert.deepEqual(g.rounds, [0])
  }
})

test('分享进入新房子或说明卡时才销毁设置页背后的旧局，之后返回不会串局', async () => {
  for (const intro of [false, true]) {
    const g = await game(true)
    g.downloads.shift()(false)
    g.app.openPlay({ seed: 7, clears: 0 })
    g.app.openSettings('pause')
    g.hide()
    g.show({ scene: 1007, query: { mode: 'checklist', seed: '0', clears: '1', house: 'beach' } })
    g.frame(50)
    g.hide()
    g.downloads.shift()(true)
    assert.deepEqual(g.destroyed, [])
    g.show({ scene: 1007, query: intro ? challenge : {} })
    if (intro) {
      assert.equal(g.result.kind, 'vs-intro')
      assert.deepEqual(g.destroyed, [7])
      g.app.openPlay(g.result.play)
    } else {
      g.frame(50, 2)
      assert.deepEqual(g.destroyed, [])
    }
    g.frame(50, 20)
    assert.deepEqual(g.destroyed, [7])
    assert.deepEqual(g.plays, [7, intro ? 42 : 0])
    g.app.openSettings('pause')
    g.lastUpdate = null
    g.key('Escape')
    g.frame(50)
    assert.equal(g.lastUpdate, intro ? 42 : 0)
  }
})

test('后台完成分包下载时不抢先开局，普通返回继续原关，打开新卡片则取消原关', async () => {
  for (const query of [{}, challenge]) {
    const g = await game(true)
    g.app.openPlay({ seed: 7, clears: 0 })
    g.frame(50)
    g.hide()
    g.downloads.forEach(done => done(true))
    g.frame(100, 10)
    assert.deepEqual(g.rounds, [])
    g.show({ query })
    g.frame(50, 10)
    assert.deepEqual(g.plays, query.seed ? [] : [7])
    if (query.seed) assert.equal(g.result.kind, 'vs-intro')
  }
})

test('无效和重复的热启动参数不取消当前过场', async () => {
  const g = await game()
  g.show({ query: challenge })
  g.app.openPlay(g.result.play)
  g.frame(50)
  g.hide()
  g.show({ query: { unrelated: '1' } })
  for (const query of [
    { ...challenge, seed: 'x' }, { ...challenge, seed: '-2' }, { ...challenge, seed: '4294967296' },
    { ...challenge, house: 'unavailable' }, { ...challenge, clears: 'oops' },
    { mode: 'relay', seat: 'b', seed: 'NaN' }, { mode: 'relay-report', seed: '3.5' },
    { daily: '2026-02-30' }, { daily: 'bad' },
  ]) g.show({ scene: 1007, query })
  g.show({ scene: 1008, query: challenge })
  g.frame(50, 20)
  assert.deepEqual(g.plays, [42])
})

test('好友挑战保留合法零种子，下载未完成或失败不进错屋，重试成功才开局', async () => {
  for (const query of [
    { ...challenge, house: 'beach', seed: '0' },
    { mode: 'relay', seat: 'b', seed: '0', clears: '1' },
    { mode: 'relay-report', seed: '0', clears: '1', aTime: '0' },
    { mode: 'relay-report', seed: '0', clears: '1', aTime: '0', house: 'beach' },
    { daily: '2025-12-02', clears: '1', house: 'beach', t: '40' },
  ]) {
    const g = await game(true)
    g.downloads.shift()(false)
    g.show({ scene: 1007, query })
    const intro = g.result
    const attempt = intro.play || intro.replay
    assert.equal(attempt.house, 'beach')
    g.app.openPlay(attempt)
    g.downloads.shift()(false)
    g.frame(50, 20)
    assert.equal(g.result, intro)
    assert.deepEqual(g.rounds, [])
    assert.match(g.app.toast.text, /联网后再试/)
    g.app.openPlay(attempt)
    g.downloads.shift()(true)
    g.frame(50, 20)
    assert.deepEqual(g.rounds, [1])
    assert.equal(g.app.lastPlay.level.house, 'beach')
    if (query.seed) assert.equal(g.app.lastPlay.seed, 0)
  }
})

test('同日同档的另一栋房子只比好友，不覆盖本地纪录，重进仍用当天原房', async () => {
  const today = dayKey()
  const g = await game(false, JSON.stringify({ tutorialDone: true,
    daily: { lastDate: today, streak: 3, best: 51, clears: 72, house: 'snow' } }))
  g.frame(50, 10)
  g.show({ query: { daily: today, clears: '72', house: 'classic', t: '40' } })
  assert.match(story(g.app, g.result).lines.join(''), /房子不同/)
  g.app.openPlay(g.result.play)
  g.frame(50, 20)
  assert.equal(g.app.lastPlay.rival, 40)
  const outcome = g.app.save.recordDaily(20, { foundIds: ['fork'] })
  assert.equal(outcome.last.why, 'house')
  assert.equal(outcome.daily.best, 51)
  assert.equal(outcome.daily.streak, 3)
  g.app.openDaily()
  g.frame(50, 20)
  g.daily.key('Enter')
  g.frame(50, 20)
  assert.equal(g.app.lastPlay.level.house, 'snow')
  assert.equal(g.app.lastPlay.rival, 0)
})

test('等分包时收到直达新关的卡片，旧回调不能取消新加载', async () => {
  const g = await game(true)
  g.app.openPlay({ seed: 7, clears: 2 })
  g.hide()
  g.show({ scene: 1007, query: { mode: 'checklist', seed: '8', clears: '1' } })
  assert.deepEqual(g.rounds, [])
  g.downloads.forEach(done => done(true))
  g.frame(50, 20)
  assert.deepEqual(g.plays, [8])
  assert.deepEqual(g.rounds, [1])
})

test('等分包时收到接力说明卡，迟到的下载失败不能重开原关', async () => {
  const g = await game(true)
  g.app.openPlay({ seed: 7, clears: 2 })
  g.hide()
  g.show({ scene: 1007, query: { mode: 'relay', seat: 'b', seed: '8', clears: '1' } })
  g.downloads.forEach(done => done(false))
  g.frame(50, 20)
  assert.equal(g.result.kind, 'relay-intro')
  assert.deepEqual(g.plays, [])
  assert.deepEqual(g.rounds, [])
})

test('10 帧每秒时传入真实活动秒数，动画仍限幅，切场、加载、后台和恢复首帧不计时', async () => {
  const g = await game()
  g.app.openPlay({ seed: 1, clears: 0 })
  g.frame(3000)
  assert.equal(g.updates[0][1], 0)
  g.frame(100, 100)
  assert.equal(g.updates.length, 101)
  assert.ok(g.updates.slice(1).every(([dt, activeDt]) => dt === 0.05 && activeDt === 0.1))
  g.hide()
  g.frame(8000)
  assert.deepEqual(g.updates.at(-1), [0, 0])
  g.show({})
  g.frame(3000)
  assert.equal(g.updates.at(-1)[1], 0)
  g.frame(100)
  assert.equal(g.updates.at(-1)[1], 0.1)
  g.app.openPlay({ seed: 2, clears: 1 })
  g.frame(100, 5)
  assert.deepEqual(g.plays, [1, 2])
  assert.ok(g.updates.slice(-5).every(([, activeDt]) => activeDt === 0))
})
