const { createAudio } = require('./audio')
const { bindRank } = require('./rank')

function bindAudio(state) {
  const audio = createAudio('', state.storage)
  state.unlockAudio = function () {
    audio.unlock()
    audio.onGesture()
  }
  state.play = function (kind) { audio.play(kind) }
  state.say = function (key) { audio.say(key) }
  state.hush = function () { audio.hush() }
  state.getSettings = function () { return audio.getSettings() }
  state.setMusic = function (on) { audio.setMusic(on) }
  // 背景音乐跟着房子走：setBgm(房子 id)；loadMusic() 后台下载另外几栋的曲子
  state.setBgm = function (id) { audio.setBgm(id) }
  state.loadMusic = function () { audio.loadMusic() }
  state.setSfx = function (on) { audio.setSfx(on) }
}

// 画质：'high'（精致，有阴影、高分辨率）/ 'low'（流畅）。存在本地，设置页可改。
// 画质、震动开关启动时读一次存储放内存，改的时候一起写回，别每帧读存储。
// 画质存档键带 2：旧版自动降档门槛太低（34ms），把锁 30 帧的好手机也存成了流畅；换键让大家回到默认精致，真卡的会再自动降
const QUALITY_KEY = 'zhaoyizhao-quality2'
const VIBRATE_KEY = 'zhaoyizhao-vibrate'
function readKey(state, key) {
  try { return state.storage.get(key) } catch (err) { return '' }
}

// 震动：kind = light | medium | heavy | success | error。设置里关掉震动就不震（'off' 为关）。
function bindVibrate(state) {
  let on = readKey(state, VIBRATE_KEY) !== 'off'
  state.getVibrate = function () { return on }
  state.setVibrate = function (v) {
    on = !!v
    try { state.storage.set(VIBRATE_KEY, on ? 'on' : 'off') } catch (err) {}
  }
  state.vibrate = function (kind) {
    if (!on) return
    try {
      if (state.mobile) {
        state.mobile.vibrate(kind)
      } else if (typeof wx !== 'undefined' && wx.vibrateShort) {
        if (kind === 'success' || kind === 'error') wx.vibrateShort({ type: 'heavy' })
        else wx.vibrateShort({ type: kind === 'heavy' || kind === 'medium' ? kind : 'light' })
      } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(kind === 'error' ? [30, 40, 30] : kind === 'heavy' || kind === 'success' ? 35 : 12)
      }
    } catch (err) {}
  }
}

// forced：网页预览 ?quality=low/high 临时指定（不存档）
function bindQuality(state, forced) {
  let quality = readKey(state, QUALITY_KEY) === 'low' ? 'low' : 'high'
  state.getQuality = function () { return forced || quality }
  state.setQuality = function (v) {
    quality = v === 'low' ? 'low' : 'high'
    try { state.storage.set(QUALITY_KEY, quality) } catch (err) {}
  }
  state.qualityNotice = false
}

// 分享图（tools/make_share.py 生成）。调用方没给 imageUrl 时：按 kind 选；没给 kind 就看链接（接力 / 每日）。
const SHARE_TITLE = '房子有点乱，来找一找'
const SHARE_IMAGES = {
  default: 'images/share/default.jpg',
  relay: 'images/share/relay.jpg',
  daily: 'images/share/daily.jpg',
  report: 'images/share/report.jpg',
  timeline: 'images/share/timeline.jpg',
}
function shareImage(opts) {
  if (opts.imageUrl) return opts.imageUrl
  if (SHARE_IMAGES[opts.kind]) return SHARE_IMAGES[opts.kind]
  const query = String(opts.query || '')
  if (/(^|&)mode=relay(&|$)/.test(query)) return SHARE_IMAGES.relay
  if (/(^|&)(mode=)?daily/.test(query)) return SHARE_IMAGES.daily
  return SHARE_IMAGES.default
}
// setShare({ title, query, imageUrl?, kind?, getImage? })：设置右上角转发 / 朋友圈的内容；title 不给就沿用上一次的；
// getImage 是按需生成封面的函数（比如“我的小屋”只在真点转发那一刻才现拍 3D 客厅，平时换风格不卡）
function bindShare(state) {
  let makeImg = null
  state.sharePayload = { title: SHARE_TITLE, query: '', imageUrl: SHARE_IMAGES.default }
  state.setShare = function (opts) {
    const o = opts || {}
    makeImg = typeof o.getImage === 'function' ? o.getImage : null
    state.sharePayload = {
      title: o.title || state.sharePayload.title,
      query: o.query || '',
      imageUrl: shareImage(o),
    }
  }
  state.resolveShare = function () {
    if (makeImg) {
      try {
        const url = makeImg()
        if (url) return { title: state.sharePayload.title, query: state.sharePayload.query, imageUrl: url }
      } catch (err) {}
    }
    return state.sharePayload
  }
}

// 微信后台下好新版本后，提示玩家重启用新版
function watchUpdate() {
  if (!wx.getUpdateManager) return
  try {
    const manager = wx.getUpdateManager()
    manager.onUpdateReady(function () {
      wx.showModal({
        title: '有新版本',
        content: '新版本已经准备好，重启一下就能用。现在重启吗？',
        confirmText: '重启',
        cancelText: '等会儿',
        success: function (res) { if (res.confirm) manager.applyUpdate() },
      })
    })
  } catch (err) {}
}

function readWindow() {
  if (typeof wx === 'undefined') return null
  if (wx.getWindowInfo) return wx.getWindowInfo()
  return wx.getSystemInfoSync()
}

function createWxPlatform() {
  const canvas = wx.createCanvas()
  const ctx = canvas.getContext('2d')
  const state = {
    kind: 'wx',
    canvas: canvas,
    ctx: ctx,
    width: 375,
    height: 667,
    dpr: 2,
    safe: { top: 48, bottom: 20, left: 0, right: 0 },
    assetBase: '',
  }
  const resizeListeners = []

  function measure() {
    const info = readWindow()
    // 按屏幕真实清晰度画（3 倍屏就是 3 倍）；封顶 2 倍时整屏被系统放大 1.5 倍，字和边缘发虚
    const dpr = Math.min(info.pixelRatio || 2, 3)
    state.dpr = dpr
    state.width = info.windowWidth
    state.height = info.windowHeight
    canvas.width = Math.round(state.width * dpr)
    canvas.height = Math.round(state.height * dpr)
    let top = info.safeArea ? info.safeArea.top : (info.statusBarHeight || 24)
    let bottom = 0
    if (info.safeArea) bottom = Math.max(0, info.windowHeight - info.safeArea.bottom)
    try {
      const menu = wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect()
      if (menu && menu.bottom) top = Math.max(top, menu.bottom + 6)
    } catch (err) {}
    state.safe = { top: top, bottom: bottom, left: 0, right: 0 }
    resizeListeners.forEach(function (fn) { fn() })
  }

  measure()
  if (wx.onWindowResize) wx.onWindowResize(measure)
  bindShare(state)
  if (wx.showShareMenu) wx.showShareMenu({ menus: ['shareAppMessage', 'shareTimeline'] })
  if (wx.onShareAppMessage) {
    wx.onShareAppMessage(function () { return state.resolveShare() })
  }
  // 朋友圈卡片按正方形显示，用单独的方图
  if (wx.onShareTimeline) {
    wx.onShareTimeline(function () {
      return { title: state.sharePayload.title, query: state.sharePayload.query, imageUrl: SHARE_IMAGES.timeline }
    })
  }
  watchUpdate()

  state.createImage = function () { return wx.createImage() }
  // 第二次起的 wx.createCanvas() 是离屏画布（第一次是屏幕那张，上面已经用了）
  state.createCanvas = function (w, h) {
    const c = wx.createCanvas()
    c.width = w
    c.height = h
    return c
  }
  state.now = function () { return Date.now() }
  state.raf = function (fn) {
    if (canvas.requestAnimationFrame) return canvas.requestAnimationFrame(fn)
    if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(fn)
    return setTimeout(function () { fn(Date.now()) }, 16)
  }
  state.onResize = function (fn) { resizeListeners.push(fn) }
  state.getQuery = function () {
    try {
      const enter = wx.getEnterOptionsSync ? wx.getEnterOptionsSync() : wx.getLaunchOptionsSync()
      return (enter && enter.query) || {}
    } catch (err) {
      return {}
    }
  }
  state.storage = {
    get: function (key) {
      // 由调用方决定如何兜底：设置可以用默认值，存档不能把读失败当成新玩家。
      const value = wx.getStorageSync(key)
      if (value == null || value === '') return ''
      return typeof value === 'string' ? value : JSON.stringify(value)
    },
    set: function (key, value) {
      return wx.setStorageSync(key, value)
    },
  }
  bindAudio(state)
  bindQuality(state, '')
  bindVibrate(state)
  bindRank(state)
  state.share = function (opts) {
    state.setShare(opts)
    wx.shareAppMessage(state.resolveShare())
  }
  state.onHide = function (fn) { if (wx.onHide) wx.onHide(fn) }
  state.onShow = function (fn) { if (wx.onShow) wx.onShow(fn) }
  return state
}

function createWebPlatform() {
  const mobile = window.houseIOS
  const canvas = document.getElementById('game') || document.createElement('canvas')
  if (!canvas.parentNode) document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const state = {
    kind: mobile ? 'ios' : 'web',
    mobile,
    canvas: canvas,
    ctx: ctx,
    width: 390,
    height: 780,
    dpr: 2,
    safe: { top: 20, bottom: 18, left: 0, right: 0 },
    assetBase: '',
  }

  function measure() {
    const parent = canvas.parentElement || document.body
    const rect = parent.getBoundingClientRect()
    // 桌面矮窗口和手机横放时，保留竖屏所需的排版宽高，再等比缩放到网页上的实际尺寸。
    const width = Math.max(1, rect.width || window.innerWidth)
    const height = Math.max(1, rect.height || window.innerHeight)
    const scale = Math.max(1, 320 / width, 530 / height)
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    state.width = width * scale
    state.height = height * scale
    if (mobile) state.safe = mobile.safe(parent, scale)
    state.dpr = dpr
    canvas.width = Math.round(state.width * dpr)
    canvas.height = Math.round(state.height * dpr)
  }

  measure()
  window.addEventListener('resize', measure)
  state.createImage = function () { return new Image() }
  state.createCanvas = function (w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }
  state.now = function () { return Date.now() }
  state.raf = function (fn) { return requestAnimationFrame(fn) }
  state.onResize = function () {}
  state.getQuery = function () {
    if (mobile) return {}
    const out = {}
    const params = new URLSearchParams(location.search)
    params.forEach(function (value, key) { out[key] = value })
    return out
  }
  state.storage = mobile ? mobile.storage : {
    get: function (key) {
      return localStorage.getItem(key) || ''
    },
    set: function (key, value) {
      return localStorage.setItem(key, value)
    },
  }
  bindAudio(state)
  // 网页预览可以用 ?quality=low / high 临时指定（不存档），方便对比
  const forced = new URLSearchParams(location.search).get('quality')
  bindQuality(state, forced === 'low' || forced === 'high' ? forced : '')
  bindVibrate(state)
  bindShare(state)
  state.share = function (opts, notify) {
    state.setShare(opts)
    const message = notify || function () {}
    if (mobile) return mobile.share(state.resolveShare(), message)
    if (location.protocol === 'file:') return message('离线试玩版不支持分享，请在微信里邀请朋友')
    const url = location.origin + location.pathname + '?' + (opts.query || '')
    const failed = function () { message('没能复制链接，请检查浏览器权限') }
    if (!navigator.clipboard || !navigator.clipboard.writeText) return failed()
    try {
      return navigator.clipboard.writeText(url).then(function () { message('链接已复制，发给朋友就行') }, failed)
    } catch (err) { failed() }
  }
  const hides = []
  const shows = []
  state.onHide = function (fn) { hides.push(fn) }
  state.onShow = function (fn) { shows.push(fn) }
  // emitShow(res) 也供调试时模拟带分享参数的微信热启动。
  state.emitShow = function (res) { shows.forEach(function (fn) { fn(res) }) }
  if (mobile) mobile.open = query => state.emitShow({ query, scene: 1007 })
  if (document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) hides.forEach(function (fn) { fn() })
      else state.emitShow()
    })
  }
  return state
}

function createPlatform() {
  if (typeof wx !== 'undefined' && wx.createCanvas) return createWxPlatform()
  return createWebPlatform()
}

module.exports = { createPlatform, shareImage, SHARE_IMAGES }
