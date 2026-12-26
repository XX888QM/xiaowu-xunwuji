const { createPlatform } = require('./platform')
const { createMotion } = require('./motion')
const { createSave } = require('./game/storage')
const { createAdventure, decodeHunt } = require('./game/adventure')
const { bindPointer } = require('./input')
const { loadImages } = require('./assets')
const { ITEMS } = require('./game/items')
const { dayKey, doneToday } = require('./game/progress')
const { roundOf, tutorialOf, beginOf, dailyOf, buildRound, parseShare, debugOf } = require('./game/round-spec')
const { unlocked } = require('./game/free')
const menuArt = require('./menu-art')
const tutorial = require('./game/tutorial')
const theme = require('./theme')
const { roundRect: drawRound, card } = require('./draw')
const { menuArt: drawMenuArt } = require('./ui-meta')
const { revealRoom } = require('./scenes/reveal')
const room3d = require('./room3d')
const houses = require('./world/houses/index')
const { houseById, loadExtra, isLoaded, ORDER } = houses
const { createBootScene } = require('./scenes/boot')
const { createHomeScene } = require('./scenes/home')
const { createFreeScene } = require('./scenes/free')
const { createDailyScene } = require('./scenes/daily')
const { createPlayScene } = require('./scenes/play')
const { createResultScene } = require('./scenes/result')
const { createSettingsScene } = require('./scenes/settings')
const { createCollectionScene } = require('./scenes/collection')
const { createLevelsScene } = require('./scenes/levels')
const { createAchievementsScene } = require('./scenes/achievements')
const { createDecorScene } = require('./scenes/decor')

const DEFAULT_SHARE = '房子有点乱，来找一找'

function start() {
  const platform = createPlatform()
  const motion = createMotion()
  const save = createSave(platform.storage, function (problem) {
    const messages = {
      read: '暂时读不到存档，已保留原档',
      write: '进度暂未保存，稍后会自动重试',
      conflict: '存档已在别处更新，将使用最新存档',
    }
    app.toastMessage(messages[problem], true)
  })
  const app = {
    platform: platform,
    motion: motion,
    save: save,
    theme: theme,
    images: {},
    toast: { text: '', life: 0 },
    paused: false,
  }
  app.adventure = createAdventure(platform.storage, function (kind) {
    const notice = { read: '奇遇存档暂时读不到，已保留原档', write: '奇遇进度暂未保存，稍后会重试', conflict: '奇遇进度有更新，已保留最新记录' }
    app.toastMessage(notice[kind], true)
  })
  let current = null
  let suspended = null
  let activeScene = null
  let last = platform.now()
  // 进屋从圆形镜框展开，其余页面交叉淡化。按真实时间推进，拷不到上一帧就用奶油色淡出。
  const veil = { v: 0, shot: null, at: 0, dur: 280, lens: false }
  // 换房子的过场：先画一帧“正在走进 XX”的卡片，下一帧再重建 3D（手机上要几百毫秒）、开关卡。期间不收触摸
  let loading = null
  let homeRound = null
  let prepared = null
  let bootJob = null // 加载画面后面的准备工作（见启动流程）
  let seen = false
  let shotCanvas = null
  const touches = new Set()

  function snapshotScreen() {
    try {
      const src = platform.canvas
      if (!src || !src.width || !platform.createCanvas) return null
      if (!shotCanvas || shotCanvas.width !== src.width || shotCanvas.height !== src.height) {
        shotCanvas = platform.createCanvas(src.width, src.height)
      }
      const sx = shotCanvas.getContext('2d')
      sx.setTransform(1, 0, 0, 1, 0, 0)
      sx.globalAlpha = 1
      sx.clearRect(0, 0, shotCanvas.width, shotCanvas.height)
      sx.drawImage(src, 0, 0)
      return shotCanvas
    } catch (err) {
      return null
    }
  }

  function setScene(factory, lens) {
    touches.clear()
    // 只有启动页的主线预热要交给首页。选房和结算预热只在当前页面有效。
    if (!current || !current.isBoot) homeRound = null
    prepared = null
    // 换场景就把右上角转发恢复成默认（接力链接只在接力关/接力结算页里设置）
    platform.setShare({ title: DEFAULT_SHARE, query: '' })
    motion.clear()
    veil.shot = seen ? snapshotScreen() : null
    if (current && current.destroy) current.destroy()
    current = factory()
    // 设置页可能盖着一局暂停中的游戏。新场景接管后再释放它，下载失败仍能返回原局。
    if (suspended) {
      const previous = suspended
      suspended = null
      if (previous.destroy) previous.destroy()
    }
    if (!seen) {
      seen = true
      veil.v = 0
      return
    }
    veil.v = 1
    veil.at = platform.now()
    veil.lens = !!(lens && veil.shot)
    veil.dur = veil.lens ? 340 : veil.shot ? 280 : 220
  }

  // 设备/微信版本不支持 WebGL2：别让玩家进一个点不动的关卡
  function showUnsupported() {
    const text = '这台手机或微信版本暂时显示不了 3D 房子。请把微信升级到最新版后再试。'
    if (platform.kind === 'wx' && typeof wx !== 'undefined' && wx.showModal) {
      wx.showModal({ title: '暂时玩不了', content: text, showCancel: false })
    } else {
      app.toastMessage('这台设备显示不了 3D 房子（需要 WebGL2）')
    }
    if (!current || current.isBoot) openHome()
  }

  // 普通关允许没网时进第一栋，自动下载失败后等一分钟再试。
  // 选定的房子、重玩和好友分享要进同一栋，点重试仍应立即下载。
  let extraFailAt = -1e9
  function needExtra() {
    return !isLoaded(ORDER[ORDER.length - 1]) && platform.now() - extraFailAt > 60000
  }

  function selectedRound(input, data) {
    return prepared && input === prepared.input ? prepared.spec : roundOf(input, data)
  }

  function openPlay(input) {
    if (!room3d.available(platform)) {
      showUnsupported()
      return
    }
    if (loading) return
    // 锁定点击时的种子，下载完成或从后台恢复时继续同一局。
    const spec = selectedRound(input, save.load())
    if (!spec) {
      app.toastMessage('这局的参数无效，请重新选择')
      return
    }
    enterPlay(spec, false)
  }

  function needsHouse(spec) {
    return spec.strictHouse && spec.house && !isLoaded(spec.house)
  }

  function enterPlay(spec, triedDownload) {
    if (!triedDownload && (needsHouse(spec) || (!spec.house && needExtra()))) {
      const job = { name: '', title: '正在准备房子', shown: false, run: null }
      loading = job
      loadExtra(function (ok) {
        if (loading !== job) return
        if (!ok) extraFailAt = platform.now()
        // 后台下载完成，等回到前台处理完分享卡路由再开局。
        if (app.paused) {
          job.run = function () { enterPlay(spec, true) }
          return
        }
        loading = null
        enterPlay(spec, true)
      })
      return
    }
    if (needsHouse(spec)) {
      // 留在选择页或说明卡。无用时的老卡片会直接开局，冷启动失败不能卡在启动页。
      if (!current || current.isBoot) openHome()
      app.toastMessage('这栋房子没加载好，请联网后再试')
      return
    }
    const full = buildRound(spec, save.load(), houses)
    const go = function () {
      // 预热可能被新卡片打断，真正进入关卡才更新上一局和存档的局内信息。
      app.lastPlay = full
      // startDay = 开局那天，每日一房跨零点也记到这天
      if (save.beginRound) save.beginRound({
        mode: full.selectedMode, clears: full.clears, phase: full.phase,
        day: full.day, startDay: dayKey(),
        house: full.level.house, expectedHouse: full.expectedHouse, seed: full.seed,
      })
      platform.setBgm(full.level.house) // 背景音乐跟着房子走
      setScene(function () { return createPlayScene(app, full) }, true)
    }
    warmLevel(full.level)
    // 这关的房子、物品模型一般已经在首页 / 结算页后面备好了。没备完（点得快、或者从关卡页挑了别的关）：
    // 先干 24 毫秒，够了就直接进；不够就盖一张会动的加载卡片，一帧干一点（一口气干完手机上要卡好一会儿），都好了再开关卡
    const house = full.level.house
    const left = room3d.prepWork(platform, house, 24)
    if (left > 0) {
      loading = {
        name: houseById(house).name,
        still: snapshotScreen(),
        house,
        shown: false,
        total: left,
        left: left,
        step: function () {
          this.left = room3d.prepWork(platform, house, 12)
          this.total = Math.max(this.total, this.left)
          return this.left > 0
        },
        run: go,
      }
      return
    }
    go()
  }

  // ---- 提前准备下一关（不卡，亮出来又是完整的）：下一关的房子、物品模型，在加载画面 / 首页 / 结算页后面一帧做一点 ----
  function warmLevel(level) {
    const ids = []
    level.items.forEach(function (item) { if (ids.indexOf(item.id) < 0) ids.push(item.id) })
    room3d.warmItems(ids)
  }
  let prepHouse = ''
  // 启动页和首页共享一次主线预热；选房页也能直接复用返回的参数。
  app.prepareNext = function (next, onPrepared) {
    if (loading) return
    const data = save.load()
    if (!next) homeRound = beginOf(data, 'checklist', false, homeRound)
    const spec = next ? selectedRound(next, data) : homeRound
    prepared = next && spec ? { input: next, spec: spec } : null
    prepHouse = ''
    if (!spec || needsHouse(spec)) return spec
    let full
    try {
      full = buildRound(spec, data, houses)
      prepHouse = full.level.house
      warmLevel(full.level)
    } catch (err) {
      prepHouse = ''
      return spec
    }
    // 预览只读这一份关卡。正式开局重新摆放，不复用会被点击修改的物件。
    if (onPrepared) onPrepared(full)
    return spec
  }
  // 一帧做一点。withHouse：先把下一关的房子建好（加载画面、结算页后面用；首页自己的背景就是那栋，不用）。返回 true = 还有活
  app.prepStep = function (withHouse) {
    // 房子共用一个 3D 视图，过场下的旧页面不能抢着换回主线房子。
    if (loading || !room3d.available(platform)) return false
    return room3d.prepWork(platform, withHouse ? prepHouse : '', 4) > 0
  }

  function openHome() {
    setScene(function () { return createHomeScene(app) })
  }

  function openResult(payload) {
    setScene(function () { return createResultScene(app, payload) })
  }

  app.begin = function (selectedMode, noTutorial) {
    save.setMode(selectedMode)
    openPlay(beginOf(save.load(), selectedMode, noTutorial, homeRound))
  }
  app.openDaily = function () {
    const data = save.load()
    if (tutorial.needed(data) && !doneToday(data.daily, dayKey())) return app.openTutorial('checklist')
    setScene(function () { return createDailyScene(app) })
  }
  // 支线独立记关数，不改首页主线。新玩家先做清单教程。
  function openSide(mode) {
    const data = save.load()
    if (tutorial.needed(data)) return app.openTutorial('checklist')
    openPlay(beginOf(data, mode))
  }
  app.openRelay = function () { openSide('relay') }
  app.openMismatch = function () { openSide('mismatch') }
  app.openTutorial = function (mode) {
    openPlay(tutorialOf(save.load(), mode))
  }
  app.openFree = function () {
    if (!unlocked(save.load())) return openHome()
    setScene(function () { return createFreeScene(app) })
  }
  app.openCollection = function () {
    setScene(function () { return createCollectionScene(app) })
  }
  app.openAchievements = function () {
    setScene(function () { return createAchievementsScene(app) })
  }
  let adventureKit
  function withAdventure(enter, fallback) {
    if (loading) return
    if (adventureKit) return enter(adventureKit)
    const job = loading = { title: '正在打开奇遇手册', shown: false }
    const readyKit = function (loaded) {
      if (loading !== job || job.run) return
      if (loaded) {
        try { adventureKit = require('./adventure/game') } catch (err) {}
      }
      job.run = function () {
        if (adventureKit) return enter(adventureKit)
        if (lastRoute.key.startsWith('hunt|')) lastRoute.key = ''
        if (fallback) fallback()
        else if (current.isBoot) openHome()
        app.toastMessage('奇遇没加载好，请联网后再试')
      }
    }
    if (typeof wx === 'undefined' || !wx.loadSubpackage) return readyKit(true)
    try {
      wx.loadSubpackage({ name: 'adventure', success: () => readyKit(true), fail: () => readyKit(false) })
    } catch (err) { readyKit(false) }
    setTimeout(() => readyKit(false), 15000)
  }

  app.openAdventure = function (page, param) {
    if (!room3d.available(platform)) return showUnsupported()
    withAdventure(function (bundle) {
      setScene(function () { return bundle.createAdventureScene(app, page, param) }, page === 'story' || page === 'hunt' || page === 'remix' || page === 'season')
    })
  }

  // 我的小屋（装修）
  app.openDecor = function () {
    const index = app.adventure.load().display
    const enter = function (bundle) {
      setScene(function () { return createDecorScene(app, bundle && bundle.keepsake(index)) })
    }
    if (index < 0) enter()
    else withAdventure(enter, enter)
  }
  // 关卡页：某个玩法第 1 关到当前关的星星，点已过的关重玩
  app.openLevels = function (mode) {
    setScene(function () { return createLevelsScene(app, mode || save.load().lastMode) })
  }
  app.openPlay = openPlay
  app.openHome = openHome
  app.openResult = openResult
  app.openSettings = function (origin) {
    if (origin === 'pause') {
      if (suspended) return
      suspended = current
      current = createSettingsScene(app, 'pause')
      return
    }
    setScene(function () { return createSettingsScene(app, 'home') })
  }
  app.closeSettings = function () {
    if (suspended) {
      const back = suspended
      suspended = null
      if (current && current.destroy) current.destroy()
      current = back
      return
    }
    openHome()
  }
  app.toastMessage = function (text, important) {
    // 存档异常要让玩家看见，不能被同一帧的宝箱等奖励消息盖掉。
    if (app.toast.important && app.toast.life > 0 && !important) return
    app.toast.text = text
    app.toast.important = !!important
    app.toast.life = important ? 4 : 1.8
  }

  function inputBlocked() {
    return app.paused || loading || (veil.lens && veil.v > 0)
  }

  bindPointer(platform, function (e) {
    if (inputBlocked()) return
    if (e.type === 'wheel') {
      if (current && current.wheel) current.wheel(e)
      return
    }
    // 只接收在当前场景内有效按下的手势。镜框还挡住的按钮不能在过渡后补收到抬手。
    if (e.type === 'down') touches.add(e.id)
    else if (!touches.has(e.id)) return
    if (e.type === 'up' || e.type === 'cancel') touches.delete(e.id)
    // 别的场景不认识“取消”：当成在屏幕外抬起，按下的按钮弹回来但不触发
    if (e.type === 'cancel' && !(current && current.handlesCancel)) e = { type: 'up', x: -9999, y: -9999, id: e.id, cancelled: true }
    if (e.type === 'down') platform.unlockAudio()
    if (current && current.pointer) current.pointer(e)
  })

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', function (e) {
      if (!inputBlocked() && current && current.key) current.key(e.key)
    })
  }

  platform.onHide(function () {
    app.paused = true
    touches.clear()
    if (current && current.blur) current.blur()
    app.adventure.flush()
  })
  // 启动参数：冷启动读一次；微信热启动（游戏还在后台时点了分享卡片）走 onShow(res.query, res.scene)
  let ready = false
  let pendingShow = null
  let lastRoute = { key: '', at: -1e9 }
  // 从聊天里点分享卡片进来的场景值（单聊 / 群聊 / 带 shareTicket 的群聊）
  const CARD_SCENES = { 1007: true, 1008: true, 1044: true }
  function routeQuery(query, scene) {
    if (!query) return false
    const hunt = query.mode === 'hunt' && decodeHunt(query.code)
    if (query.mode === 'hunt' && !hunt) {
      app.toastMessage('藏物码有误，请朋友重新发一张')
      return false
    }
    const route = hunt ? { key: 'hunt|' + query.code } : parseShare(query, save.load(), dayKey())
    if (route) {
      // 拦住冷启动后重复的 onShow。玩家过一会儿从聊天里再点同一张卡片，照常进。
      const now = platform.now()
      const retap = !!CARD_SCENES[Number(scene)] && now - lastRoute.at > 3000
      if (route.key === lastRoute.key && !retap) return false
      lastRoute = { key: route.key, at: now }
      loading = null
      if (hunt) app.openAdventure('hunt', hunt)
      else if (route.play) openPlay(route.play)
      else {
        const result = route.result
        if (result.kind === 'relay-intro') {
          // 说明卡只取剩余目标，真正进局时再检查分包是否就绪。
          const level = buildRound(result.play, save.load(), houses).level
          const mine = level.items.filter(function (item) { return item.target && item.mine })
          result.left = mine.length
          result.ids = mine.map(function (item) { return item.id }).filter(function (id, i, all) { return all.indexOf(id) === i })
        }
        openResult(result)
      }
      return true
    }
    if (platform.kind !== 'web') return false
    // 仅网页预览支持指定场景和直接开局，解锁和奖励仍走正式流程。
    if (query.scene === 'adventure') {
      app.openAdventure('book')
      return true
    }
    if (query.scene === 'free') {
      app.openFree()
      return true
    }
    if (query.scene === 'collection') {
      app.openCollection()
      return true
    }
    if (query.scene === 'achievements') {
      app.openAchievements()
      return true
    }
    if (query.scene === 'decor') {
      app.openDecor()
      return true
    }
    if (query.scene === 'levels') {
      app.openLevels(query.mode)
      return true
    }
    if (query.play === 'tutorial') {
      app.openTutorial()
      return true
    }
    if (query.scene === 'daily') {
      app.openDaily()
      return true
    }
    if (query.play === 'daily') {
      openPlay(dailyOf(save.load(), dayKey()))
      return true
    }
    if (query.play) {
      const spec = debugOf(query, save.load())
      if (!spec) return false
      openPlay(spec)
      return true
    }
    return false
  }

  platform.onShow(function (res) {
    app.paused = false
    activeScene = null
    last = platform.now()
    room3d.refresh()
    if (!res || !res.query) return
    // 启动页还没走完就切回来的：先记着，加载完优先用它（这时 getEnterOptionsSync 可能已经拿不到了）
    if (!ready) pendingShow = res
    else routeQuery(res.query, res.scene)
  })

  // 启动页上有健康游戏忠告，至少停留 2 秒再进首页
  const bootAt = platform.now()
  setScene(function () {
    const boot = createBootScene(app)
    boot.isBoot = true
    return boot
  })

  const manifest = ITEMS.map(function (item) {
    return { id: item.id, src: item.src }
  }).concat(menuArt.manifest())

  // 分包里的几栋房子：启动就开始下载，启动页最多为它多等到 5 秒（没下完也先进，开关卡前会再等）
  const housesReady = new Promise(function (resolve) {
    loadExtra(function (ok) {
      if (!ok) extraFailAt = platform.now()
      else platform.loadMusic() // 房子下好了再下它们的背景音乐（另一个分包），不跟房子抢网速
      resolve(ok)
    })
    setTimeout(function () { resolve(false) }, 5000)
  })

  loadImages(platform, manifest, function (progress) {
    if (current && current.setProgress) current.setProgress(progress)
  }).then(function (images) {
    app.images = images
    return housesReady
  }).then(function () {
    // 加载画面还盖着：把首页要用的房子、下一关的物品模型一帧做一点准备好（step() 里的 bootJob），
    // 进首页时房子是完整的，点“开始”也不用再等。最多为它多等 6 秒
    app.prepareNext()
    bootJob = {
      until: bootAt + 2000,
      deadline: platform.now() + 6000,
      enter: function () {
        ready = true
        const early = pendingShow && Object.keys(pendingShow.query).length ? pendingShow : null
        if (routeQuery(early ? early.query : platform.getQuery(), early ? early.scene : 0)) return
        openHome()
      },
    }
  }).catch(function (err) {
    console.error(err)
    openHome()
  })

  function frame() {
    // 先排好下一帧：这一帧里哪里抛错，循环也不会停（画面不会冻住）
    platform.raf(frame)
    try {
      step()
    } catch (err) {
      console.error(err)
    }
  }

  function step() {
    if (bootJob && !app.paused) {
      let more = false
      try { more = app.prepStep(true) } catch (err) { console.error(err) }
      const now = platform.now()
      if ((!more && now >= bootJob.until) || now > bootJob.deadline) {
        const job = bootJob
        bootJob = null
        job.enter()
        last = platform.now()
      }
    }
    // 上一帧已经把过场卡片画出来了：这一帧建房子、开关卡（这一下会慢，画面停在卡片上）
    if (!app.paused && loading && loading.shown && loading.run) {
      const job = loading
      let more = false
      // 有分步的活（建房子、搭物品模型）：一帧做一点，做完才往下走
      if (job.step) {
        try { more = job.step() } catch (err) { console.error(err) }
      }
      // 卡片至少亮 0.35 秒（一闪而过更难受）
      if (!more && job.step && platform.now() - job.shownAt < 350) more = true
      if (!more) {
        loading = null
        try { job.run() } catch (err) { console.error(err) }
      }
      last = platform.now()
    }
    const now = platform.now()
    const elapsed = app.paused ? 0 : Math.max(0, (now - last) / 1000)
    last = now
    const dt = Math.min(0.05, elapsed)
    if (app.toast.life > 0) app.toast.life -= dt
    if (platform.qualityNotice) {
      platform.qualityNotice = false
      app.toastMessage('有点卡，先用流畅画质（设置里可改回）')
    }
    if (veil.v > 0) {
      const remaining = Math.max(0, Math.min(1, 1 - (now - veil.at) / veil.dur))
      veil.v = veil.lens ? remaining : remaining ** 3
    }
    motion.tick(dt)
    // 动画限步长。只有连续两帧在前台同一场景、没有加载卡片，才累计真实用时。
    const active = app.paused || loading ? null : current
    const activeDt = active && active === activeScene ? elapsed : 0
    activeScene = active
    if (current && current.update) current.update(loading ? 0 : dt, activeDt)

    const ctx = platform.ctx
    ctx.setTransform(platform.dpr, 0, 0, platform.dpr, 0, 0)
    ctx.clearRect(0, 0, platform.width, platform.height)
    ctx.fillStyle = theme.ink
    ctx.fillRect(0, 0, platform.width, platform.height)
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    try {
      if (loading && loading.step) {
        if (loading.still) ctx.drawImage(loading.still, 0, 0, platform.width, platform.height)
        else {
          ctx.fillStyle = theme.paper
          ctx.fillRect(0, 0, platform.width, platform.height)
        }
      } else if (current && current.draw) current.draw(ctx)
    } catch (err) {
      console.error(err)
      ctx.globalAlpha = 1
      ctx.fillStyle = theme.paper
      ctx.font = theme.sans(14, 500)
      ctx.textAlign = 'left'
      ctx.fillText(String(err && err.message ? err.message : err), 20, 64)
    }
    if (veil.v > 0.01) {
      ctx.save()
      ctx.globalAlpha = veil.v
      if (veil.shot && platform.canvas && veil.shot.width === platform.canvas.width && veil.shot.height === platform.canvas.height) {
        if (veil.lens) {
          ctx.globalAlpha = 1
          revealRoom(ctx, veil.shot, platform.width, platform.height, 1 - veil.v)
        } else {
          ctx.setTransform(1, 0, 0, 1, 0, 0)
          ctx.drawImage(veil.shot, 0, 0)
        }
      } else {
        ctx.fillStyle = theme.paper
        ctx.fillRect(0, 0, platform.width, platform.height)
      }
      ctx.restore()
    }
    if (loading) {
      if (!loading.shown) loading.shownAt = platform.now()
      drawLoading(ctx, loading, platform.width, platform.height, platform.now(), app.images)
      loading.shown = true
    }
    if (app.toast.life > 0) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, app.toast.life)
      const maxTw = Math.max(120, platform.width - 28)
      let fs = 13
      ctx.font = theme.sans(fs, 700)
      while (fs > 11 && ctx.measureText(app.toast.text).width + 32 > maxTw) {
        fs -= 1
        ctx.font = theme.sans(fs, 700)
      }
      const tw = Math.min(maxTw, ctx.measureText(app.toast.text).width + 32)
      const tx = (platform.width - tw) / 2
      // 提示放在底角操作区上方，长文案也不会压住“全屋”和“看一眼”。
      const ty = platform.height - platform.safe.bottom - 118
      drawRound(ctx, tx + 1, ty + 3, tw, 36, 18)
      ctx.fillStyle = 'rgba(40, 26, 18, 0.24)'
      ctx.fill()
      drawRound(ctx, tx, ty, tw, 36, 18)
      ctx.fillStyle = theme.paper
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = theme.ink
      ctx.stroke()
      ctx.fillStyle = theme.ink
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(app.toast.text, platform.width / 2, ty + 18, tw - 24)
      ctx.restore()
    }
  }

  platform.raf(frame)
}

// 换房子过场卡片：压暗一层，中间一张纸卡“正在走进 / 海边小屋”
// 加载卡片（会动，别让人以为卡死了）：标题 + 三颗轮流跳的小圆点；有进度的（job.total）下面再一条进度条。
// 动画按时间走（now 毫秒），就算这几帧慢也看得出在动
function drawLoading(ctx, job, w, h, now, images) {
  const t = (now - (job.shownAt || now)) / 1000
  const bar = job.total > 0
  ctx.save()
  ctx.globalAlpha = Math.min(1, 0.4 + t * 6)
  ctx.fillStyle = 'rgba(40, 26, 18, 0.38)'
  ctx.fillRect(0, 0, w, h)
  const cw = 248
  const ch = bar ? 138 : 112
  const x = (w - cw) / 2
  const y = (h - ch) / 2
  card(ctx, x, y, cw, ch, 24, theme.paper)
  const art = job.house ? 'stamp-' + job.house : 'cottage'
  drawMenuArt(ctx, images, art, x + 29, y + 4, 58)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (job.title) {
    ctx.fillStyle = theme.ink
    ctx.font = theme.sans(20, 800)
    ctx.fillText(job.title, w / 2, y + 38)
  } else {
    ctx.fillStyle = theme.inkSoft
    ctx.font = theme.sans(13, 700)
    ctx.fillText('正在走进', w / 2, y + 26)
    ctx.fillStyle = theme.ink
    ctx.font = theme.sans(24, 800)
    ctx.fillStyle = theme.teal
    ctx.fillText(job.name || '小屋', w / 2, y + 54)
  }
  // 三颗小圆点轮流跳
  const dy = y + (job.title ? 74 : 86)
  const colors = [theme.coral, theme.butter, theme.sky]
  for (let i = 0; i < 3; i++) {
    const k = Math.max(0, Math.sin((t * 1.6 - i * 0.16) * Math.PI * 2))
    ctx.beginPath()
    ctx.arc(w / 2 + (i - 1) * 24, dy - k * 9, 6, 0, Math.PI * 2)
    ctx.fillStyle = colors[i]
    ctx.fill()
    ctx.lineWidth = 2.4
    ctx.strokeStyle = theme.ink
    ctx.stroke()
  }
  if (bar) {
    // 进度条：慢慢追上真实进度（不往回退），看着顺
    const real = 1 - Math.max(0, Math.min(1, job.left / job.total))
    job.seen = Math.max(job.seen || 0, Math.min(real, (job.seen || 0) + 0.06))
    const bx = x + 28
    const bw = cw - 56
    const by = y + ch - 30
    drawRound(ctx, bx, by, bw, 12, 6)
    ctx.fillStyle = '#EADCC6'
    ctx.fill()
    if (job.seen > 0.01) {
      drawRound(ctx, bx, by, Math.max(12, bw * job.seen), 12, 6)
      ctx.fillStyle = theme.moss
      ctx.fill()
    }
    drawRound(ctx, bx, by, bw, 12, 6)
    ctx.lineWidth = 2.4
    ctx.strokeStyle = theme.ink
    ctx.stroke()
  }
  ctx.restore()
}

start()
