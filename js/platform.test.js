// 上架/平台自检：node --test js/platform.test.js
// 分享图选择和文件大小、画质/震动只读一次存储、微信分支（朋友圈分享、更新提示）、设置页和说明页在各尺寸排得下。
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createPlatform, shareImage, SHARE_IMAGES } = require('./platform')
const { bindPointer } = require('./input')
const { layoutSettings, toggles } = require('./scenes/settings')
const legal = require('./scenes/legal')

const root = path.join(__dirname, '..')

test('分享图：给了 imageUrl 用调用方的，否则按 kind / 链接选，图都在且 < 100KB', function () {
  assert.equal(shareImage({ imageUrl: 'x.png', query: 'mode=relay' }), 'x.png')
  assert.equal(shareImage({ kind: 'daily' }), SHARE_IMAGES.daily)
  assert.equal(shareImage({ query: 'mode=relay&seat=b&seed=1' }), SHARE_IMAGES.relay)
  assert.equal(shareImage({ query: 'daily=20261114' }), SHARE_IMAGES.daily)
  assert.equal(shareImage({ query: 'seed=1&remode=relayx' }), SHARE_IMAGES.default)
  assert.equal(shareImage({}), SHARE_IMAGES.default)
  Object.keys(SHARE_IMAGES).forEach(function (k) {
    const file = path.join(root, SHARE_IMAGES[k])
    assert.ok(fs.existsSync(file), file)
    assert.ok(fs.statSync(file).size < 100 * 1024, file + ' 超过 100KB')
  })
})

// 假的浏览器环境：数一数 localStorage 读了几次
function fakeWeb(search) {
  const store = new Map()
  const reads = { n: 0 }
  const canvas = {
    getContext: function () { return {} },
    parentElement: { getBoundingClientRect: function () { return { width: 390, height: 844 } } },
    parentNode: {},
  }
  global.window = { addEventListener: function () {}, innerWidth: 390, innerHeight: 844, devicePixelRatio: 2 }
  global.document = { getElementById: function () { return canvas }, addEventListener: function () {} }
  global.location = { search: search || '', origin: 'http://x', pathname: '/' }
  global.localStorage = {
    getItem: function (k) { reads.n += 1; return store.has(k) ? store.get(k) : null },
    setItem: function (k, v) { store.set(k, String(v)) },
  }
  return { store: store, reads: reads }
}

test('矮窗口的竖屏舞台保留排版宽度，触摸、鼠标和滚轮按同一比例换算', function () {
  fakeWeb('')
  const canvas = document.getElementById('game')
  const handlers = {}
  const rect = { left: 332, top: 0, width: 180, height: 390 }
  canvas.getBoundingClientRect = canvas.parentElement.getBoundingClientRect = () => rect
  window.addEventListener = canvas.addEventListener = (name, cb) => { handlers[name] = cb }
  const platform = createPlatform()
  assert.equal(platform.width, 320)
  assert.equal(canvas.width, 640)
  const taps = []
  bindPointer(platform, e => taps.push(e))
  const hit = { clientX: 377, clientY: 195, identifier: 1, preventDefault() {} }
  handlers.mousedown(hit)
  handlers.wheel({ ...hit, deltaY: 10, deltaX: 0 })
  handlers.touchstart({ preventDefault() {}, changedTouches: [hit] })
  assert.deepEqual(taps.map(e => e.type), ['down', 'wheel', 'down'])
  for (const tap of taps) {
    assert.equal(tap.x, 80)
    assert.equal(tap.y, platform.height / 2)
  }
  rect.width = 390
  rect.height = 844
  rect.left = 0
  handlers.resize()
  handlers.mouseup(hit)
  assert.deepEqual(taps.at(-1), { type: 'up', x: 377, y: 195, id: 0 })
})

test('网页分支：画质/震动启动读一次存储，之后每帧取值不再读；set 时写回', function () {
  const env = fakeWeb('')
  env.store.set('zhaoyizhao-quality2', 'low')
  const p = createPlatform()
  const before = env.reads.n
  for (let i = 0; i < 1000; i++) { p.getQuality(); p.getVibrate() }
  assert.equal(env.reads.n, before)
  assert.equal(p.getQuality(), 'low')
  p.setQuality('high')
  assert.equal(p.getQuality(), 'high')
  assert.equal(env.store.get('zhaoyizhao-quality2'), 'high')
  assert.equal(p.getVibrate(), true)
  p.setVibrate(false)
  assert.equal(p.getVibrate(), false)
  assert.equal(env.store.get('zhaoyizhao-vibrate'), 'off')
  // 没给 imageUrl 的转发自动带默认图
  p.setShare({ title: 'T', query: 'mode=relay&seat=b' })
  assert.equal(p.sharePayload.imageUrl, SHARE_IMAGES.relay)
  p.setShare({ query: '' })
  assert.equal(p.sharePayload.title, 'T')
  assert.equal(p.sharePayload.imageUrl, SHARE_IMAGES.default)
})

test('离线文件不复制本机路径，网页复制失败不报成功', async function (t) {
  fakeWeb('')
  const previous = Object.getOwnPropertyDescriptor(global, 'navigator')
  const messages = []
  const copied = []
  const show = text => messages.push(text)
  const clipboard = { writeText: async url => { copied.push(url) } }
  Object.defineProperty(global, 'navigator', { configurable: true, value: { clipboard } })
  t.after(function () {
    if (previous) Object.defineProperty(global, 'navigator', previous)
    else delete global.navigator
  })
  const p = createPlatform()
  location.protocol = 'file:'
  await p.share({ query: 'mode=relay' }, show)
  assert.match(messages.pop(), /离线试玩版/)
  assert.deepEqual(copied, [])
  location.protocol = 'http:'
  await p.share({ query: 'mode=relay' }, show)
  assert.equal(copied.pop(), 'http://x/?mode=relay')
  assert.match(messages.pop(), /已复制/)
  clipboard.writeText = async () => { throw new Error('未授权') }
  await p.share({ query: 'mode=relay' }, show)
  assert.match(messages.pop(), /没能复制/)
})

test('网页分支：?quality=low 临时覆盖，不存档', function () {
  const env = fakeWeb('?quality=low')
  const p = createPlatform()
  assert.equal(p.getQuality(), 'low')
  p.setQuality('high')
  assert.equal(p.getQuality(), 'low')
  assert.equal(env.store.get('zhaoyizhao-quality2'), 'high')
})

test('网页隐藏、恢复分别通知主循环，调试仍可单独模拟热启动', function () {
  fakeWeb('')
  const handlers = []
  global.document.addEventListener = function (name, fn) {
    if (name === 'visibilitychange') handlers.push(fn)
  }
  const p = createPlatform()
  const log = []
  p.onHide(function () { log.push('hide') })
  p.onShow(function (res) { log.push(res && res.query ? res.query.mode : 'show') })
  global.document.hidden = true
  handlers.forEach(function (fn) { fn() })
  global.document.hidden = false
  handlers.forEach(function (fn) { fn() })
  p.emitShow({ query: { mode: 'relay' } })
  assert.deepEqual(log, ['hide', 'show', 'relay'])
  delete global.document.addEventListener
  assert.doesNotThrow(function () { createPlatform() })
})

test('网页和微信的存储异常都能传给存档，普通设置仍可用', function () {
  function fail() { throw new Error('storage') }
  function check(p) {
    assert.throws(function () { p.storage.get('key') }, /storage/)
    assert.throws(function () { p.storage.set('key', 'value') }, /storage/)
    p.setQuality('low')
    p.setVibrate(false)
    p.setSfx(false)
    assert.equal(p.getQuality(), 'low')
    assert.equal(p.getVibrate(), false)
    assert.equal(p.getSettings().sfx, false)
  }
  fakeWeb('')
  global.localStorage = { getItem: fail, setItem: fail }
  check(createPlatform())
  global.wx = {
    createCanvas: function () { return { getContext: function () { return {} } } },
    getWindowInfo: function () { return { windowWidth: 390, windowHeight: 844 } },
    getStorageSync: fail,
    setStorageSync: fail,
  }
  try {
    check(createPlatform())
  } finally {
    delete global.wx
  }
})

test('微信分支：开朋友圈分享、分享带图、新版本下好后确认就重启', function () {
  const calls = { menus: null, timeline: null, appMessage: null, shared: null, applied: 0, modal: null }
  let ready = null
  global.wx = {
    createCanvas: function () { return { getContext: function () { return {} } } },
    getWindowInfo: function () { return { pixelRatio: 3, windowWidth: 390, windowHeight: 844, safeArea: { top: 47, bottom: 810 } } },
    showShareMenu: function (o) { calls.menus = o.menus },
    onShareAppMessage: function (fn) { calls.appMessage = fn },
    onShareTimeline: function (fn) { calls.timeline = fn },
    shareAppMessage: function (o) { calls.shared = o },
    getUpdateManager: function () {
      return { onUpdateReady: function (fn) { ready = fn }, applyUpdate: function () { calls.applied += 1 } }
    },
    showModal: function (o) { calls.modal = o; o.success({ confirm: true }) },
    getStorageSync: function () { return '' },
    setStorageSync: function () {},
  }
  try {
    const p = createPlatform()
    // 3 倍屏：主画布按 3 倍画（之前封顶 2 倍，整屏被放大 1.5 倍发虚）
    assert.equal(p.dpr, 3)
    assert.equal(p.canvas.width, 390 * 3)
    assert.equal(p.canvas.height, 844 * 3)
    assert.deepEqual(calls.menus, ['shareAppMessage', 'shareTimeline'])
    assert.equal(calls.appMessage().imageUrl, SHARE_IMAGES.default)
    assert.equal(calls.timeline().imageUrl, SHARE_IMAGES.timeline)
    p.share({ title: '接力', query: 'mode=relay&seat=b&seed=3' })
    assert.equal(calls.shared.imageUrl, SHARE_IMAGES.relay)
    assert.equal(calls.timeline().query, 'mode=relay&seat=b&seed=3')
    assert.equal(calls.applied, 0)
    ready()
    assert.ok(calls.modal && calls.modal.title)
    assert.equal(calls.applied, 1)
  } finally {
    delete global.wx
  }
})

test('iOS 使用安全区和本机存档，只接收应用转来的挑战，不读取网页调试参数', () => {
  const env = fakeWeb('?play=daily&scene=free')
  const calls = []
  const store = new Map()
  const safe = { top: 62, bottom: 34, left: 0, right: 0 }
  window.houseIOS = {
    safe: () => safe,
    storage: { get: key => store.get(key) || '', set: (key, v) => store.set(key, v) },
    vibrate: kind => calls.push(kind),
    share: card => calls.push(card),
    version: '1.0.0',
  }
  try {
    const p = createPlatform()
    assert.equal(p.kind, 'ios')
    assert.deepEqual(p.safe, safe)
    assert.deepEqual(p.getQuery(), {})
    assert.equal(legal.appVersion(), '1.0.0')
    p.vibrate('light')
    p.setVibrate(false)
    p.vibrate('heavy')
    assert.equal(store.get('zhaoyizhao-vibrate'), 'off')
    assert.equal(env.reads.n, 0)
    p.share({ title: '我的小屋', getImage: () => 'photo' })
    p.onShow(event => calls.push(event.query))
    const query = { mode: 'hunt', code: '225ADZV' }
    window.houseIOS.open(query)
    assert.deepEqual(calls, ['light', { title: '我的小屋', query: '', imageUrl: 'photo' }, query])
  } finally {
    delete window.houseIOS
  }
})

const VIEWPORTS = [
  [360, 640, { top: 62, bottom: 0 }],
  [360, 640, { top: 90, bottom: 20 }],
  [375, 667, { top: 62, bottom: 0 }],
  [390, 844, { top: 92, bottom: 34 }],
  [414, 896, { top: 92, bottom: 34 }],
  [430, 932, { top: 92, bottom: 34 }],
]

function overlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

test('设置页：各尺寸所有格子都在安全区里、互不重叠', function () {
  const rows = toggles({})
  VIEWPORTS.forEach(function (vp) {
    const [w, h, safe] = vp
    const box = layoutSettings(w, h, safe, rows)
    const all = [box.back].concat(box.rows, box.links, [box.button])
    all.forEach(function (b) {
      assert.ok(b.x >= 0 && b.x + b.w <= w, w + 'x' + h + ' 横向出界')
      assert.ok(b.y >= safe.top && b.y + b.h <= h - safe.bottom, w + 'x' + h + ' 纵向出界 ' + JSON.stringify(b))
    })
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) assert.ok(!overlap(all[i], all[j]), w + 'x' + h + ' 重叠 ' + i + '/' + j)
    }
  })
})

test('设置页画质：显示实际在用的那档（自动降档后是流畅）；点精致先撤掉自动降档再存', function () {
  const calls = []
  const p = {
    getQuality: function () { return 'high' },
    setQuality: function (q) { calls.push('set:' + q) },
  }
  let effective = 'low'
  const room = {
    effectiveQuality: function () { return effective },
    resetAutoQuality: function () { calls.push('reset'); effective = 'high' },
  }
  const row = toggles(p, room).filter(function (r) { return r.id === 'quality' })[0]
  assert.equal(row.on(), false) // 存档是精致，但本次已经自动降到流畅
  row.set(true)
  assert.deepEqual(calls, ['reset', 'set:high'])
  assert.equal(row.on(), true)
  row.set(false)
  assert.deepEqual(calls, ['reset', 'set:high', 'set:low'])
  // room3d 还没有这两个接口：退回存档值，照常能改
  const plain = toggles(p).filter(function (r) { return r.id === 'quality' })[0]
  assert.equal(plain.on(), true)
  plain.set(true)
  assert.equal(calls[calls.length - 1], 'set:high')
})

test('说明页：三页都有内容；健康游戏忠告四句齐全；开发者写对', function () {
  assert.deepEqual(Object.keys(legal.PAGES), ['age', 'privacy', 'about'])
  assert.equal(legal.ADVICE.join(''), '抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。')
  assert.equal(legal.DEVELOPER, '陕西云鑫实业有限公司')
  assert.match(legal.appVersion(), /^\d+\.\d+\.\d+$/)
  Object.keys(legal.PAGES).forEach(function (id) {
    assert.ok(legal.PAGES[id].blocks.length >= 3, id)
  })
})

// 微信的 require 不认“文件夹”（不会自动找 index.js），也不认没写全的路径：
// require('./houses') 在 node / 网页打包里能跑，到微信里就报 module 'js/world/houses.js' is not defined
test('微信能找到每一个 require：相对路径都指向真实存在的 .js 文件（不能指向文件夹）', function () {
  const bad = []
  const walk = function (dir) {
    fs.readdirSync(dir).forEach(function (name) {
      const full = path.join(dir, name)
      if (fs.statSync(full).isDirectory()) return walk(full)
      if (!/\.js$/.test(name) || /\.test\.js$/.test(name) || name === 'vendor-three.js' || name === 'dev.js') return
      const src = fs.readFileSync(full, 'utf8')
      const re = /require\(\s*'(\.{1,2}\/[^']+)'\s*\)/g
      let m
      while ((m = re.exec(src))) {
        const target = path.resolve(path.dirname(full), m[1])
        const file = /\.js$/.test(target) ? target : target + '.js'
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) bad.push(path.relative(root, full) + ' → ' + m[1])
      }
    })
  }
  walk(path.join(root, 'js'))
  const entry = fs.readFileSync(path.join(root, 'game.js'), 'utf8')
  ;(entry.match(/require\(\s*'(\.{1,2}\/[^']+)'\s*\)/g) || []).forEach(function (r) {
    const rel = /'([^']+)'/.exec(r)[1]
    const target = path.resolve(root, rel)
    const file = /\.js$/.test(target) ? target : target + '.js'
    if (!fs.existsSync(file)) bad.push('game.js → ' + rel)
  })
  assert.deepEqual(bad, [])
})

test('教程语音：每一句都有文件、都是教程里有的句子，单个不超过 60KB', function () {
  const fs = require('node:fs')
  const path = require('node:path')
  const { VOICE } = require('./audio')
  const { TEXT } = require('./game/tutorial')
  const keys = Object.keys(VOICE)
  assert.ok(keys.length >= 13)
  keys.forEach(function (key) {
    assert.ok(TEXT[key], '教程里没有这一句：' + key)
    const file = path.join(__dirname, '..', VOICE[key])
    assert.ok(fs.existsSync(file), '缺语音文件 ' + VOICE[key])
    assert.ok(fs.statSync(file).size < 60 * 1024, VOICE[key] + ' 太大')
  })
})

test('say：播对应的语音文件，说新的一句先停掉上一句；关了音效就不说', function () {
  const log = []
  const had = global.Audio
  global.Audio = function () {
    this.play = function () { log.push('play ' + this.src) }
    this.pause = function () { log.push('stop') }
  }
  try {
    const mem = {}
    const audio = require('./audio').createAudio('', { get: function (k) { return mem[k] || '' }, set: function (k, v) { mem[k] = v } })
    audio.say('welcome')
    assert.deepEqual(log, [], '没点过屏幕（没解锁）不出声')
    audio.unlock()
    audio.say('welcome')
    audio.say('shelf')
    audio.say('nope')
    assert.deepEqual(log, ['play audio/voice/welcome.mp3', 'stop', 'play audio/voice/shelf.mp3'])
    audio.setSfx(false)
    log.length = 0
    audio.say('point')
    assert.deepEqual(log.filter(function (l) { return l.indexOf('play') === 0 }), [])
  } finally {
    global.Audio = had
  }
})

test('拖动时自动调清晰度：慢了一档档降，快了要等一阵才升，升了又掉就多等一倍', function () {
  const room = require('./room3d')
  const dyn = room._dyn
  const mem = {}
  const platform = { storage: { get: function (k) { return mem[k] || '' }, set: function (k, v) { mem[k] = v } } }
  dyn.loaded = false
  let now = 1000
  const run = function (frames, ms) { for (let i = 0; i < frames; i++) { now += ms; room._trackSpeed(platform, now, true) } }
  run(11, 16) // 流畅：不动
  assert.equal(dyn.k, 1)
  run(10, 40) // 卡：降一档
  assert.equal(dyn.k, 0.85)
  run(10, 40)
  run(10, 40)
  run(10, 40) // 到底了
  assert.equal(dyn.k, 0.55)
  assert.equal(mem['zhaoyizhao-dynk'], '3', '档位存下来了')
  run(60, 16) // 流畅 1 秒：还没等够，不升
  assert.equal(dyn.k, 0.55)
  run(600, 16) // 又流畅了 10 秒：升一档
  assert.ok(dyn.k > 0.55)
  const waitBefore = dyn.wait
  run(10, 40) // 刚升就卡：降回去，下次多等一倍
  assert.ok(dyn.wait >= waitBefore * 2 || dyn.wait === 64000)
  // 停下来（不在动）的帧不算
  const k = dyn.k
  for (let i = 0; i < 30; i++) { now += 300; room._trackSpeed(platform, now, false) }
  assert.equal(dyn.k, k)
  // 复原，别影响别的测试
  dyn.i = 0; dyn.k = 1; dyn.wait = 8000; dyn.loaded = false; dyn.samples.length = 0
})

function memStore() {
  const mem = {}
  return { get: function (k) { return mem[k] || '' }, set: function (k, v) { mem[k] = v } }
}

test('背景音乐：每栋房子的曲子都在包里，分包 music 配好了', function () {
  const { HOUSE_BGM, FILES } = require('./audio')
  const { ORDER } = require('./world/houses/index')
  assert.deepEqual(Object.keys(HOUSE_BGM).sort(), ORDER.slice(1).sort(), '第一栋用主包的 bgm，其余每栋一首')
  const game = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'))
  const sub = game.subpackages.filter(function (s) { return s.name === 'music' })[0]
  assert.ok(sub, 'game.json 里要有分包 music')
  assert.ok(fs.existsSync(path.join(root, sub.root, 'game.js')), '分包根目录要有 game.js')
  ;[FILES.bgm].concat(Object.keys(HOUSE_BGM).map(function (id) { return HOUSE_BGM[id] })).forEach(function (rel) {
    const file = path.join(root, rel)
    assert.ok(fs.existsSync(file), '缺 ' + rel + '（请核对对应小屋的循环音乐文件）')
    assert.ok(fs.statSync(file).size < 600 * 1024, rel + ' 太大')
    if (rel !== FILES.bgm) assert.equal(rel.indexOf(sub.root), 0, rel + ' 要放在分包 music 里')
  })
})

test('setBgm：换房子换曲（旧曲淡出后停），同一栋不重头放，没有曲子的房子放第一栋的，关了音乐不响', async function () {
  const log = []
  const had = global.Audio
  global.Audio = function (src) {
    this.src = src
    this.play = function () { log.push('play ' + this.src) }
    this.pause = function () { log.push('pause ' + this.src) }
  }
  try {
    const audio = require('./audio').createAudio('', memStore())
    audio.setBgm('beach')
    assert.deepEqual(log, [], '没点过屏幕不出声，只记下该放哪首')
    audio.onGesture()
    assert.deepEqual(log, ['play audio/house/beach.mp3'])
    audio.setBgm('beach')
    assert.equal(log.length, 1, '同一首不重头放')
    audio.setBgm('classic')
    assert.equal(log[1], 'play audio/bgm.mp3')
    audio.setBgm('nowhere')
    assert.equal(log.length, 2, '不认识的房子 = 第一栋的曲子，已经在放了')
    await new Promise(function (resolve) { setTimeout(resolve, 450) })
    assert.ok(log.indexOf('pause audio/house/beach.mp3') >= 0, '旧曲淡出后要停掉')
    audio.setMusic(false)
    log.length = 0
    audio.setBgm('snow')
    assert.deepEqual(log.filter(function (l) { return l.indexOf('play') === 0 }), [], '关了音乐不响')
    audio.setMusic(true)
    assert.deepEqual(log.filter(function (l) { return l.indexOf('play') === 0 }), ['play audio/house/snow.mp3'])
  } finally {
    global.Audio = had
  }
})

test('setBgm（微信）：音乐分包没下好先放第一栋的，下好后下次换房子才用；下载失败一分钟内不重试', function () {
  const log = []
  const loads = []
  const had = global.wx
  global.wx = {
    createInnerAudioContext: function () {
      return {
        play: function () { log.push('play ' + this.src) },
        pause: function () {},
        stop: function () {},
        destroy: function () {},
      }
    },
    loadSubpackage: function (o) { loads.push(o) },
    onHide: function () {},
    onShow: function () {},
  }
  try {
    const audio = require('./audio').createAudio('', memStore())
    audio.onGesture()
    assert.deepEqual(log, ['play audio/bgm.mp3'])
    audio.setBgm('beach')
    assert.equal(loads.length, 1, '要用到分包里的曲子就去下载')
    assert.equal(loads[0].name, 'music')
    assert.equal(log.length, 1, '没下好：还是第一栋的，不重头放')
    audio.setBgm('forest')
    assert.equal(loads.length, 1, '正在下就不重复下')
    loads[0].fail({ errMsg: 'x' })
    audio.setBgm('beach')
    assert.equal(loads.length, 1, '失败后一分钟内不重试')

    const again = require('./audio').createAudio('', memStore())
    again.onGesture()
    again.loadMusic()
    loads[1].success()
    log.length = 0
    again.setBgm('city')
    assert.deepEqual(log, ['play audio/house/city.mp3'])
  } finally {
    if (had === undefined) delete global.wx
    else global.wx = had
  }
})

// ---- 双人接力入口 / 晒小屋 ----
function inside(b, w, h, safe) {
  return b.x >= 0 && b.x + b.w <= w && b.y >= safe.top && b.y + b.h <= h - safe.bottom
}

test('首页：接力与装修都在下方菜单，不挡主按钮与 3D 房子，位于安全区内', function () {
  const { layoutHome } = require('./scenes/home')
  VIEWPORTS.forEach(function (vp) {
    const [w, h, safe] = vp
    const L = layoutHome(w, h, Object.assign({ left: 0, right: 0 }, safe))
    const tag = w + 'x' + h + ' top' + safe.top
    assert.ok(inside(L.relay, w, h, safe) && inside(L.home, w, h, safe), tag + ' 出界')
    assert.ok(!overlap(L.relay, L.home), tag + ' 两个按钮重叠')
    assert.ok(L.relay.x < L.home.x, tag + ' 接力在左、小屋在右')
    ;[L.relay, L.home].forEach(function (b) {
      assert.ok(!overlap(b, L.main) && !overlap(b, L.preview), tag + ' 压住主操作或房子')
      assert.ok(b.y >= L.header.y + L.header.h - 4, tag + ' 压到标志区 ' + b.y + ' vs ' + (L.header.y + L.header.h))
      assert.ok(b.w >= 55 && b.h >= 72, tag + ' 触控区太小 ' + b.w)
    })
    assert.ok(L.home.x - L.relay.x >= 64, tag + ' 相邻图标中心距离过小')
  })
})

test('我的小屋：晒小屋按钮在 3D 窗口里、不压下面的面板，各尺寸（含 320x568 超矮屏）都点得到', function () {
  const { layoutDecor } = require('./scenes/decor')
  VIEWPORTS.concat([[320, 568, { top: 62, bottom: 20 }]]).forEach(function (vp) {
    const [w, h, safe] = vp
    const L = layoutDecor(w, h, Object.assign({ left: 0, right: 0 }, safe))
    const tag = w + 'x' + h + ' top' + safe.top
    const s = L.share
    assert.ok(s.x >= L.board.x && s.x + s.w <= L.board.x + L.board.w && s.y >= L.board.y && s.y + s.h <= L.board.y + L.board.h, tag + ' 不在 3D 窗口里')
    assert.ok(!overlap(s, L.panel), tag + ' 压到下面的面板')
    assert.ok(!overlap(s, L.back), tag + ' 压到返回键')
    assert.ok(s.h >= 34 && s.w >= 90, tag + ' 按钮太小')
  })
})

test('晒小屋标题：试摆中 / 空屋 / 布置了几样 / 满屋', function () {
  const { shareTitle } = require('./scenes/decor')
  const D = require('./game/decor')
  const empty = D.clean(null)
  assert.match(shareTitle(empty, { slot: 'wall', style: 'cozy' }), /挑小屋装修风格/)
  assert.match(shareTitle(empty, null), /毛坯小屋/)
  const some = { own: ['wall:cozy', 'floor:cozy'], on: { wall: 'cozy', floor: 'cozy' } }
  assert.match(shareTitle(some, null), /布置了 2\/8/)
  const full = { on: {} }
  D.SLOTS.forEach(function (s) { full.on[s.id] = 'cozy' })
  assert.match(shareTitle(full, null), /装修完工/)
})

test('晒小屋封面与右上角惰性转发：3D 未就绪返回空串回退默认图；就绪时微信拍成 750x600 临时图且右上角转发按需调取', function () {
  const { captureShareImage } = require('./scenes/decor')
  assert.equal(captureShareImage(null), '')
  assert.equal(captureShareImage({}), '')
  const drawn = []
  const makeCtx = function () {
    const noop = function () {}
    return {
      setTransform: noop, fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, arcTo: noop, closePath: noop, fill: noop, stroke: noop, fillText: noop,
      drawImage: function (img, x, y, w, h) { drawn.push({ w: w, h: h, x: x, y: y }) },
      measureText: function (t) { return { width: t.length * 10 } },
      createLinearGradient: function () { return { addColorStop: noop } },
    }
  }
  const fakeSnap = { width: 600, height: 600 }
  // 网页：离屏画布没有 toTempFilePathSync
  assert.equal(captureShareImage({ createCanvas: function () { return { getContext: makeCtx } } }, fakeSnap), '')
  // 微信但 3D 还没画出来（snap 为 null 或 0 尺寸）：必须返回空串回退默认图，不能导出空白背景
  const calls = []
  const wxCanvas = { getContext: makeCtx, toTempFilePathSync: function (o) { calls.push(o); return 'wxfile://tmp/room.jpg' } }
  const wxPlatform = { createCanvas: function () { return wxCanvas } }
  assert.equal(captureShareImage(wxPlatform, null), '')
  assert.equal(captureShareImage(wxPlatform, { width: 0, height: 0 }), '')
  assert.equal(calls.length, 0)
  // 微信且 3D 画面就绪：整间屋装进 750x600（5:4）并导出
  assert.equal(captureShareImage(wxPlatform, fakeSnap), 'wxfile://tmp/room.jpg')
  assert.equal(calls[0].fileType, 'jpg')
  assert.equal(calls[0].width, 750)
  assert.equal(calls[0].height, 600)
  assert.ok(drawn.length === 1 && drawn[0].w <= 750 && drawn[0].h <= 600)
  // 微信：导出时抛错 → 空串（用默认分享图），不能让点击报错
  wxCanvas.toTempFilePathSync = function () { throw new Error('boom') }
  assert.equal(captureShareImage(wxPlatform, fakeSnap), '')
  // platform.setShare 的 getImage：平时不调，真正触发转发才调一次；换页重设后清掉
  let lazyCalls = 0
  const env = fakeWeb('')
  assert.ok(env)
  const p = createPlatform()
  p.setShare({ title: '我的小屋', query: '', getImage: function () { lazyCalls++; return 'wxfile://tmp/live.jpg' } })
  assert.equal(lazyCalls, 0)
  assert.equal(p.resolveShare().imageUrl, 'wxfile://tmp/live.jpg')
  assert.equal(lazyCalls, 1)
  p.setShare({ title: '默认', query: '' })
  assert.equal(p.resolveShare().imageUrl, SHARE_IMAGES.default)
})

test('双人接力：关卡名写“双人接力”，朋友那一半写“朋友的一半”（不再退成游戏名）', function () {
  const { stageTitle } = require('./scenes/play')
  const level = { mode: 'relay' }
  assert.equal(stageTitle(level, { phase: 'formal', clears: 2, seat: 'a' }), '双人接力 · 第 3 关')
  assert.equal(stageTitle(level, { phase: 'formal', clears: 2, seat: 'b' }), '双人接力 · 朋友的一半')
  assert.equal(stageTitle({ mode: 'checklist' }, { phase: 'formal', clears: 0 }), '第 1 关')
})
