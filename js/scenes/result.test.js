const test = require('node:test')
const assert = require('node:assert/strict')
const { fresh } = require('../game/storage')
const { parseShare } = require('../game/round-spec')
const { createResultScene, story } = require('./result')
const { layoutResult } = require('./result/layout')
const room3d = require('../room3d')

const noop = () => {}
const replay = { phase: 'formal', selectedMode: 'checklist', seed: 0, seat: 'a', house: 'snow', variant: 3, clears: 200 }
const win = { kind: 'win', replay, elapsed: 24.64 }
const ids = ['duck', 'bear', 'cactus', 'rocket', 'crown', 'frog', 'penguin', 'cat', 'dog', 'apple']

function game(frontier, last) {
  const data = { ...fresh(), clearsBy: { checklist: frontier }, last: { time: 24.6, level: 200, best: 24.6, stars: 2, ...last } }
  const calls = {}
  return {
    calls, data,
    save: { load: () => data },
    platform: {
      width: 320, height: 568, safe: { top: 62, bottom: 20 },
      setShare: card => { calls.menu = card }, share: card => { calls.shared = card },
    },
    prepStep: noop, prepareNext: spec => { calls.warm = spec },
    openPlay: spec => { calls.play = spec }, openFree: () => { calls.free = true },
    openHome: () => { calls.home = true },
  }
}

test('今日难题结算在 iOS 显示个人记录并保留微信排行榜', () => {
  const app = game(12)
  const daily = { ...win, kind: 'daily-done', replay: { ...replay, phase: 'daily', day: '2026-06-07', clears: 2 } }
  for (const [platform, share, rank] of [['ios', '邀请朋友', '看记录'], ['wx', '发群里挑战', '看排名']]) {
    app.platform.kind = platform
    const { buttons } = story(app, daily)
    assert.equal(buttons.find(b => b.id === 'daily-share').label, share)
    assert.equal(buttons.find(b => b.id === 'rank').label, rank)
  }
})

test('主线最后一关首次通关提示开启，历史重玩不重复庆祝，最后一关前仍然接主线', () => {
  for (const first of [true, false]) {
    const app = game(first ? 200 : 216, { first, level: 199 })
    const payload = { ...win, replay: { ...replay, clears: 199 } }
    const page = story(app, payload)
    assert.equal(page.banner === '200 关全通关', first)
    assert.equal(page.lines.includes('自由寻物已开启'), first)
    assert.equal(page.buttons[0].label, '自由寻物')
    assert.doesNotMatch(JSON.stringify(page), /第\s*201\s*关/)
    const scene = createResultScene(app, payload)
    scene.key('Enter')
    assert.equal(app.calls.free, true)
    assert.match(app.calls.menu.title, /第 200 关/)
  }
  const app = game(199, { first: true, level: 198 })
  createResultScene(app, { ...win, replay: { ...replay, clears: 198 } }).key('Enter')
  assert.equal(app.calls.play.clears, 199)
})

test('自由局按实际星数和本局纪录结算，历史重玩后跟自己的进度进入下一局，预热和点击共用参数', () => {
  for (const frontier of [201, 450]) {
    const app = game(frontier, { first: frontier === 201, best: 19.4 })
    const page = story(app, win)
    assert.equal(page.banner, '自由寻物 · 第 1 局')
    assert.equal(page.stars, 2)
    assert.match(page.record, /19\.4/)
    assert.equal(page.buttons[0].label, frontier === 201 ? '下一局' : '去第 251 局')
    const scene = createResultScene(app, win)
    scene.update(2)
    assert.equal(app.calls.warm.clears, frontier)
    app.data.clearsBy.checklist++
    scene.key('Enter')
    assert.equal(app.calls.play, app.calls.warm)
    assert.equal(app.calls.play.rival, 0)
    assert.equal(app.calls.play.variant, 4)
    assert.ok(Number.isInteger(app.calls.play.seed))
  }
})

test('自由寻物分享、说明卡、挑战、重试和回敬保留房号与零种子，好友和未解锁入口不能跳关', () => {
  const app = game(201)
  createResultScene(app, win)
  assert.match(app.calls.menu.title, /自由寻物 · 第 1 局/)
  const query = Object.fromEntries(new URLSearchParams(app.calls.menu.query))
  const other = game(15, { ahead: true })
  const { result } = parseShare(query, other.data)
  const intro = story(other, result)
  assert.match(intro.lines.join(''), /自由寻物 · 第 1 局/)
  createResultScene(other, result).key('Enter')
  const play = other.calls.play
  assert.equal(play.seed, 0)
  assert.equal(play.house, 'snow')
  assert.equal(play.rival, 24.6)
  for (const [player, spec] of [[app, play], [other, play], [other, replay]]) {
    const page = story(player, { ...win, replay: spec })
    assert.deepEqual(page.buttons.map(b => b.id), ['vs', 'retry', 'home'])
    if (player === other) assert.equal(page.stars, 0)
  }
  createResultScene(other, { ...win, replay: play }).key('Enter')
  assert.equal(other.calls.shared, other.calls.menu)
  assert.equal(other.calls.shared.query, app.calls.menu.query)
})

test('同种子旧好友、接力座位不同不能串局，接力回报、每日和不速之客分享仍可还原', () => {
  const app = game(201)
  app.lastPlay = { ...replay, rival: 100, level: { house: 'snow', items: [{ target: true }] } }
  assert.equal(story(app, win).vs, null)
  assert.equal(story(app, { ...win, rival: 0, replay: { ...replay, rival: 100 } }).vs, null)
  const relay = { ...replay, selectedMode: 'relay', clears: 1 }
  app.lastPlay = { ...app.lastPlay, ...relay, seat: 'b' }
  const offer = { ...win, replay: relay, kind: 'relay-offer' }
  assert.equal(story(app, offer).shareRest, 0)
  app.lastPlay.seat = 'a'
  assert.equal(story(app, offer).shareRest, 1)
  assert.equal(story(app, { ...offer, left: 6 }).shareRest, 6)
  for (const payload of [
    offer, { ...win, kind: 'relay-done', aTime: 10, bTime: 24.64, replay: { ...relay, seat: 'b' } },
    { ...win, kind: 'daily-done', replay: { ...replay, phase: 'daily', day: '2026-06-07', clears: 2 } },
    { ...win, replay: { ...replay, selectedMode: 'mismatch', clears: 5 } },
  ]) {
    const scene = createResultScene(app, payload)
    const query = Object.fromEntries(new URLSearchParams(app.calls.menu.query))
    const { result } = parseShare(query, app.data, '2026-06-08')
    assert.equal(result.replay.house, payload.replay.house)
    assert.equal(result.replay.clears, payload.replay.clears)
    assert.equal(result.replay.selectedMode, payload.replay.selectedMode)
    assert.equal(result.kind, payload.kind === 'relay-done' ? 'relay-report' : payload === offer ? 'relay-intro' : 'vs-intro')
    if (payload.kind === 'relay-done') {
      assert.equal(result.aTime, 10)
      assert.equal(result.bTime, 24.6)
    }
    if (payload.kind === 'daily-done') assert.equal(query.daily, '2026-06-07')
    if (payload.kind === 'win') {
      scene.key('Enter')
      assert.equal(app.calls.play.selectedMode, 'mismatch')
      assert.equal(app.calls.play.clears, 0)
    }
  }
})

test('高安全区小屏到平板的长结算卡留在屏内，副按钮不重叠，热区至少 44', () => {
  const app = game(201, {
    record: true, prevBest: 3600, newTitle: '大房子管家', newSkin: '黄金', newSkinId: 'gold',
    newAchievements: ['first', 'clears10', 'clears50', 'clears100', 'clears200'], newItems: ids,
  })
  const stats = { missedIds: ids, foundIds: ids, targetCount: 28, foundCount: 14 }
  for (const kind of ['win', 'lose', 'relay-offer', 'relay-intro', 'relay-report', 'relay-done', 'daily-done', 'vs-intro', 'rush-done']) {
    const page = story(app, { ...win, kind, stats, ids, aTime: 3600, bTime: 3600 })
    for (const [w, h, top, bottom] of [[320, 568, 92, 34], [320, 568, 62, 20], [375, 667, 62, 0], [390, 844, 92, 34], [430, 932, 92, 34], [768, 1024, 60, 20]]) {
      const { card, buttons } = layoutResult(w, h, { top, bottom }, page)
      assert.ok(card.y - 28 >= top && card.y + card.h <= h - bottom, kind + ' ' + w)
      assert.equal(buttons.length, page.buttons.length)
      for (const [i, b] of buttons.entries()) {
        assert.ok(b.w >= 44 && b.h >= 44 && b.x > card.x && b.x + b.w < card.x + card.w && b.y + b.h < card.y + card.h)
        for (const other of buttons.slice(0, i)) {
          assert.ok(b.x >= other.x + other.w || b.y >= other.y + other.h)
        }
      }
    }
  }
})

function canvas(t) {
  t.mock.method(room3d, 'available', () => false)
  const labels = new Map()
  const ctx = new Proxy({
    fillText(text, x, y) {
      labels.set(text, { x, y, width: this.measureText(text).width })
    },
    measureText(text) {
      const em = Array.from(String(text)).reduce((n, c) => n + (c === ' ' ? 0.3 : /[0-9.]/.test(c) ? 0.6 : 1), 0)
      return { width: Number(this.font.split(' ')[1].slice(0, -2)) * em }
    },
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (target, key) => target[key] || noop })
  return { ctx, labels }
}

test('自由局随安全区变化重排，按画面文字点按，主副按钮各走自己的入口', t => {
  const { ctx, labels } = canvas(t)
  for (const [label, action] of [['下一局', 'play'], ['选房', 'free'], ['重玩', 'play'], ['首页', 'home'], ['考考朋友', 'shared']]) {
    const app = game(201, { record: true, prevBest: 120 })
    const scene = createResultScene(app, win)
    scene.update(5)
    scene.draw(ctx)
    app.platform.safe = { top: 92, bottom: 34 }
    labels.clear()
    scene.draw(ctx)
    const { x, y, width } = labels.get(label)
    assert.ok(x - width / 2 > 16 && x + width / 2 < 304 && y > 92 && y < 534)
    scene.pointer({ type: 'down', x, y })
    scene.pointer({ type: 'up', x, y })
    assert.ok(app.calls[action], label)
    if (label === '下一局') assert.equal(app.calls.play, app.calls.warm)
    if (label === '重玩') assert.deepEqual(app.calls.play, replay)
    if (label === '考考朋友') assert.equal(app.calls.shared, app.calls.menu)
  }
})

test('第 200 关成就退场时连点、按键、跨帧抬手不穿透，完全收起后新点按才进入自由寻物', t => {
  const { ctx, labels } = canvas(t)
  const app = game(200, { first: true, level: 199, stars: 3, newAchievements: ['clears200'] })
  app.platform.safe = { top: 92, bottom: 34 }
  const scene = createResultScene(app, { ...win, replay: { ...replay, clears: 199 } })
  const press = type => scene.pointer({ type, x: 160, y: 407 })
  scene.update(4.37)
  scene.draw(ctx)
  assert.ok(labels.has('寻物传奇'))
  for (let i = 0; i < 3; i++) {
    press('down')
    press('up')
  }
  assert.equal(app.calls.free, undefined)
  scene.key('Enter')
  scene.key('Escape')
  assert.equal(app.calls.free, undefined)
  assert.equal(app.calls.home, undefined)
  press('down')
  scene.update(0.30)
  labels.clear()
  scene.draw(ctx)
  assert.ok(!labels.has('寻物传奇'))
  press('up')
  assert.equal(app.calls.free, undefined)
  press('down')
  press('up')
  assert.equal(app.calls.free, true)
})

test('提前跳过成就可缩短停留，退场中再按键不会重置退场时间', () => {
  const app = game(200, { first: true, level: 199, stars: 3, newAchievements: ['clears200'] })
  const scene = createResultScene(app, { ...win, replay: { ...replay, clears: 199 } })
  scene.update(3.2)
  scene.key('Enter')
  scene.update(0.18)
  scene.key('Enter')
  assert.equal(app.calls.free, undefined)
  scene.update(0.18)
  scene.key('Enter')
  assert.equal(app.calls.free, true)
})

test('成就弹出前按住按钮，等弹卡消失后抬起不触发旧按压', t => {
  const { ctx } = canvas(t)
  const app = game(200, { first: true, level: 199, stars: 3, newAchievements: ['clears200'] })
  app.platform.safe = { top: 92, bottom: 34 }
  const scene = createResultScene(app, { ...win, replay: { ...replay, clears: 199 } })
  scene.update(2.5)
  scene.draw(ctx)
  scene.pointer({ type: 'down', x: 160, y: 407 })
  scene.update(2.2)
  scene.draw(ctx)
  scene.pointer({ type: 'up', x: 160, y: 407 })
  assert.equal(app.calls.free, undefined)
})

test('每日结算跨零点分享保留开局日期、房号、用时，标题不误称今天', t => {
  const day = '2026-06-07'
  t.mock.timers.enable({ apis: ['Date'], now: new Date(day + 'T23:59:59').getTime() })
  const app = game(20, { daily: true, time: 18.3 })
  const scene = createResultScene(app, { ...win, kind: 'daily-done', replay: { ...replay, phase: 'daily', day, clears: 2 } })
  const menu = app.calls.menu
  t.mock.timers.tick(2000)
  scene.key('Enter')
  for (const card of [menu, app.calls.shared]) {
    assert.doesNotMatch(card.title, /今天|今日/)
    assert.match(card.title, /6 月 7 日/)
    assert.match(card.title, /18\.3 秒/)
    assert.deepEqual(Object.fromEntries(new URLSearchParams(card.query)), { daily: day, house: 'snow', clears: '2', t: '18.3' })
  }
})

test('新旅行纪念章排在其他弹卡之前，保留首通、星数、用时和其他奖励', () => {
  const app = game(201, {
    first: true, stars: 3, newTitle: '大房子管家', newSkin: '黄金', newSkinId: 'gold',
    newAchievements: ['clears200'], newItems: ['duck'],
  })
  const souvenir = { house: 'snow', status: 'new', count: 1 }
  const page = story(app, { ...win, souvenir })
  assert.deepEqual(page.pops.map(pop => pop.kind), ['souvenir', 'title', 'skin', 'ach'])
  assert.equal(page.badges[0], '雪山小屋纪念章')
  assert.equal(page.stamp.text, '首通')
  assert.deepEqual(page.newIds, ['duck'])
  assert.equal(page.stars, 3)
  assert.equal(page.time, '用时 24.6 秒')
  for (const payload of [
    { ...win, kind: 'lose' }, { ...win, kind: 'daily-done' }, { ...win, kind: 'relay-offer' },
    { ...win, clears: 199 }, { ...win, rival: 42 }, { ...win, replay: { ...replay, fromFriend: true } },
    { ...win, selectedMode: 'mismatch' },
  ]) {
    const other = story(app, { ...payload, souvenir })
    assert.ok(other.pops.every(pop => pop.kind !== 'souvenir'))
  }
  for (const status of ['owned', 'missed', 'error']) {
    const other = story(app, { ...win, souvenir: { ...souvenir, status } })
    assert.deepEqual(other.pops.map(pop => pop.kind), ['title', 'skin', 'ach'])
  }
  assert.equal(story(game(201, { ahead: true }), { ...win, souvenir }).pops.length, 0)
  assert.equal(story(game(180), { ...win, souvenir }).pops.length, 0)
})

test('小屏和正常屏新章按比例展示，集齐时缺图回退罗盘，退场后才能进下一局', t => {
  const { ctx, labels } = canvas(t)
  const scout = { width: 240, height: 200 }
  const stamp = { width: 300, height: 200 }
  const compass = { width: 130, height: 130 }
  for (const [width, height, count] of [[320, 568, 1], [390, 844, 6]]) {
    const app = game(201, { first: true, stars: 3 })
    Object.assign(app.platform, { width, height, safe: { top: 92, bottom: 34 } })
    app.images = { 'menu-scout': scout, 'menu-compass': compass, 'menu-stamp-sweet': count === 1 ? stamp : null }
    const images = []
    ctx.drawImage = (image, x, y, w, h) => images.push({ image, x, y, w, h })
    const payload = { ...win, replay: { ...replay, house: 'sweet' }, souvenir: { house: 'sweet', status: 'new', count } }
    const page = story(app, payload)
    const { card } = layoutResult(width, height, app.platform.safe, page)
    assert.ok(card.y - 28 >= 92 && card.y + card.h <= height - 34)
    const scene = createResultScene(app, payload)
    labels.clear()
    scene.update(3.3)
    scene.draw(ctx)
    assert.ok(images.some(img => img.image === scout))
    const art = images.find(img => img.x === -img.w / 2 && img.w > 100)
    assert.equal(art.image, count === 1 ? stamp : compass)
    assert.equal(art.w / art.h, art.image.width / art.image.height)
    assert.ok(labels.has('收到旅行纪念章') && labels.has('甜品童话屋'))
    assert.ok(labels.has(count === 1 ? '已收集 1/6' : '六栋小屋都集齐啦！'))
    const tap = () => {
      const { x, y } = labels.get('下一局')
      scene.pointer({ type: 'down', x, y })
      scene.pointer({ type: 'up', x, y })
    }
    tap()
    scene.update(0.17)
    tap()
    assert.equal(app.calls.play, undefined)
    scene.update(0.20)
    labels.clear()
    scene.draw(ctx)
    assert.ok(!labels.has('收到旅行纪念章'))
    tap()
    assert.equal(app.calls.play, app.calls.warm)
    assert.equal(app.calls.play.clears, 201)
  }
})

test('成功盖章仅在数量可靠时显示进度和集齐提示', () => {
  const app = game(201)
  function subtitle(count) {
    return story(app, { ...win, souvenir: { house: 'snow', status: 'new', count } }).pops[0].sub
  }
  for (const count of [null, undefined, 0, -1, 0.5, 7, NaN, Infinity, '6', true]) {
    assert.equal(subtitle(count), '已放入旅行册')
  }
  for (let count = 1; count <= 5; count++) assert.equal(subtitle(count), '已收集 ' + count + '/6')
  assert.equal(subtitle(6), '六栋小屋都集齐啦！')
})

test('集章未达成和保存未确认只在本次结算提示，极矮屏保留纪录、玩法目标、重玩和全部操作', t => {
  const { ctx, labels } = canvas(t)
  for (const [status, hint] of [['missed', '按顺序找三样，重玩可集章'], ['error', '暂时无法确认盖章，请查看旅行册']]) {
    const app = game(201, { record: true, prevBest: 30, newItems: ids })
    app.platform.safe = { top: 92, bottom: 34 }
    const payload = { ...win, stats: { foundIds: ids }, souvenir: { house: 'snow', status, count: 0 } }
    const page = story(app, payload)
    assert.equal(page.pops.length, 0)
    assert.equal(page.stamp.text, '新纪录')
    assert.equal(page.stars, 2)
    assert.equal(page.time, '用时 24.6 秒')
    assert.deepEqual(story(app, win).lines, [])
    const { card, buttons, footer } = layoutResult(320, 568, app.platform.safe, page)
    assert.ok(card.y - 28 >= 92 && card.y + card.h <= 534)
    assert.equal(footer.join('，'), page.footer.replace('下一局 · ', ''))
    assert.equal(buttons.length, 5)
    const scene = createResultScene(app, payload)
    scene.update(5)
    labels.clear()
    scene.draw(ctx)
    assert.ok(labels.has(hint) && labels.has('新纪录'))
    assert.ok(labels.get(hint).width <= 260)
    const { x, y } = labels.get('重玩')
    scene.pointer({ type: 'down', x, y })
    scene.pointer({ type: 'up', x, y })
    assert.deepEqual(app.calls.play, replay)
  }
})
