const FILES = {
  bgm: 'audio/bgm.mp3',
  tap: 'audio/tap.mp3',
  ok: 'audio/ok.mp3',
  bad: 'audio/bad.mp3',
  bonus: 'audio/bonus.mp3',
  win: 'audio/win.mp3',
  open: 'audio/open.mp3', // 收纳盒开盖
  close: 'audio/close.mp3', // 收纳盒合盖“咔哒”
  combo2: 'audio/combo2.mp3', // 连找 ×2…×5，一级比一级高
  combo3: 'audio/combo3.mp3',
  combo4: 'audio/combo4.mp3',
  combo5: 'audio/combo5.mp3',
  tick: 'audio/tick.mp3', // 最后 10 秒每秒滴答
  fail: 'audio/fail.mp3', // 没过关
  star: 'audio/star.mp3', // 星星“叮”（一样收满、结果页亮星）
}

// 每栋房子有自己的背景音乐。第一栋（classic）用主包里的 FILES.bgm。
// 其余几栋的在微信分包“music”（audio/house/，入口 game.js）里，启动后在后台下载（loadMusic）。还没下好的房子先放第一栋的。
const HOUSE_BGM = {}
;['beach', 'forest', 'city', 'snow', 'sweet'].forEach(function (id) {
  HOUSE_BGM[id] = 'audio/house/' + id + '.mp3'
})
const BGM_VOLUME = 0.22
const BGM_DUCKED = 0.07 // 语音讲解时压低到这么多
// 入箱、连找音效可能与讲解同时开始，给混合后的人声和瞬间峰值留出余量。
const VOICE_VOLUME = 0.58
const SFX_VOLUME = 0.46

// 新手教程的语音文件与 js/game/tutorial.js 中的 TEXT 使用相同的键
const VOICE = {}
;['welcome', 'shelf', 'point', 'pointMiss', 'praise1', 'praise2', 'again', 'last', 'lastNear', 'zoom', 'lens', 'lensUsed', 'done'].forEach(function (key) {
  VOICE[key] = 'audio/voice/' + key + '.mp3'
})

// 同时可能叠着响的多备几个，其余一个就够（微信里 InnerAudioContext 别建太多）
const POOL = { ok: 3, tap: 2, close: 2, star: 2 }

const MUSIC_KEY = 'zhaoyizhao-music'
const SFX_KEY = 'zhaoyizhao-sfx'

// 没存过（新玩家）就用默认值：音乐音效默认开；玩家关过就记住
function readOn(storage, key, fallback) {
  const def = fallback == null ? true : !!fallback
  if (!storage || typeof storage.get !== 'function') return def
  let raw = ''
  try {
    raw = storage.get(key)
  } catch (err) {
    return def
  }
  if (raw == null || raw === '') return def
  raw = String(raw)
  return raw === '1' || raw === 'true'
}

function writeOn(storage, key, on) {
  if (!storage || typeof storage.set !== 'function') return
  try {
    storage.set(key, on ? '1' : '0')
  } catch (err) {}
}

function createAudio(assetBase, storage) {
  const base = assetBase || ''
  let unlocked = false
  let music = readOn(storage, MUSIC_KEY)
  let sfxOn = readOn(storage, SFX_KEY)
  let bgm = null
  let track = FILES.bgm // 现在该放哪首
  let playing = false
  let starting = null // 网页 play() 仍在等播放器开始出声
  let bgmVolume = BGM_VOLUME
  let fading = null
  // 分包里的曲子能用了没有（网页预览里没有分包，文件直接取得到）
  let extraReady = typeof wx === 'undefined' || !wx.loadSubpackage
  let extraBusy = false
  let extraFailAt = -1e9
  let foreground = true
  const pools = {}

  function makeClip(src, loop) {
    if (typeof wx !== 'undefined' && wx.createInnerAudioContext) {
      const clip = wx.createInnerAudioContext()
      clip.src = base + src
      clip.loop = !!loop
      clip.volume = loop ? bgmVolume : SFX_VOLUME
      if ('obeyMuteSwitch' in clip) clip.obeyMuteSwitch = false
      return clip
    }
    const clip = new Audio(base + src)
    clip.loop = !!loop
    clip.preload = 'auto'
    clip.volume = loop ? bgmVolume : SFX_VOLUME
    return clip
  }

  function poolFor(kind) {
    if (!pools[kind]) {
      const size = POOL[kind] || 1
      const list = []
      for (let i = 0; i < size; i++) list.push(makeClip(FILES[kind], false))
      pools[kind] = { list: list, cursor: 0 }
    }
    return pools[kind]
  }

  function releaseBgm(clip) {
    if (!clip || clip !== bgm) return
    bgm = null
    playing = false
    starting = null
    drop(clip)
  }

  function pauseBgm() {
    finishFade()
    // 微信的错误事件没有播放序号。停播时释放旧实例，避免旧错误打断恢复后的播放。
    if (bgm && typeof bgm.onError === 'function') return releaseBgm(bgm)
    playing = false
    starting = null
    if (!bgm) return
    try { bgm.volume = 0 } catch (err) {}
    try {
      if (typeof bgm.pause === 'function') bgm.pause()
    } catch (err) {}
    try {
      if (typeof bgm.stop === 'function') bgm.stop()
    } catch (err) {}
  }

  function startBgm() {
    if (!music || !unlocked || !foreground || playing || starting) return
    try {
      if (!bgm) {
        const created = makeClip(track, true)
        bgm = created
        // 微信 play 没有返回值，失败只清理当前实例，等下一次点击或回前台再试。
        if (typeof created.onError === 'function') created.onError(function () { releaseBgm(created) })
      }
      const clip = bgm
      clip.loop = true
      clip.volume = bgmVolume
      const pending = clip.play()
      if (clip !== bgm) return
      if (pending && pending.then) {
        starting = pending
        // 回到前台可能已用同一播放器重新播放。旧回调不能暂停新播放或重置它的状态。
        pending.then(function () {
          if (clip === bgm && (!music || !foreground)) pauseBgm()
          if (starting !== pending) return
          starting = null
          playing = true
        }).catch(function () {
          if (starting === pending) starting = null
        })
      } else playing = true
    } catch (err) {
      releaseBgm(bgm)
    }
  }

  function drop(clip) {
    try { clip.volume = 0 } catch (err) {}
    try {
      if (typeof clip.stop === 'function') clip.stop()
      else clip.pause()
    } catch (err) {}
    try {
      if (typeof clip.destroy === 'function') clip.destroy()
    } catch (err) {}
  }

  function finishFade() {
    if (!fading) return
    const old = fading
    fading = null
    clearTimeout(old.timer)
    drop(old.clip)
  }

  function fadeVolume() {
    // 淡出中遇到讲解也要压低，讲解结束后旧曲不能突然变响。
    fading.volume = Math.min(fading.volume, bgmVolume)
    try { fading.clip.volume = fading.volume * (1 - fading.step / 6) } catch (err) {}
  }

  // 只留上一首淡出，0.4 秒后释放。关音乐、切后台或再次换屋时提前结束。
  function fadeOut(clip) {
    const start = Date.now()
    const fade = { clip, step: 0, volume: bgmVolume, timer: null }
    fading = fade
    const tick = function () {
      if (fading !== fade) return
      const elapsed = Date.now() - start
      fade.step = Math.max(fade.step + 1, 1 + Math.floor(elapsed / 80))
      if (fade.step >= 6) return finishFade()
      fade.timer = setTimeout(tick, Math.min(80, fade.step * 80 - elapsed))
      fadeVolume()
    }
    tick()
  }

  // 后台下载另外几栋房子的曲子（微信分包 music）。下载失败一分钟内不再试
  function loadMusic() {
    if (extraReady || extraBusy || Date.now() - extraFailAt < 60000) return
    extraBusy = true
    const failed = function (err) {
      extraBusy = false
      extraFailAt = Date.now()
      console.error('music subpackage', err)
    }
    try {
      wx.loadSubpackage({
        name: 'music',
        success: function () {
          extraBusy = false
          extraReady = true
        },
        fail: failed,
      })
    } catch (err) {
      failed(err)
    }
  }

  // 换背景音乐：id = 房子 id。没有这栋的曲子、或者分包还没下好 → 第一栋的。还是同一首就不动（不会从头放）。
  // 分包中途下好不会当场换曲，下次换房子时才用上。
  function setBgm(id) {
    const own = HOUSE_BGM[id]
    if (own && !extraReady) loadMusic()
    const src = own && extraReady ? own : FILES.bgm
    if (src === track) return
    finishFade()
    track = src
    if (!bgm) return
    const old = bgm
    const wasPlaying = playing
    bgm = null
    playing = false
    starting = null
    if (wasPlaying) fadeOut(old)
    else drop(old)
    startBgm()
  }

  function hide() {
    foreground = false
    pauseBgm()
    hush()
  }

  function show() {
    foreground = true
    if (music && unlocked) startBgm()
  }

  function replay(clip) {
    try {
      // 微信 InnerAudioContext 用 seek（currentTime 在那边是只读的）；浏览器 Audio 没有 seek
      if (typeof clip.seek === 'function') clip.seek(0)
      else clip.currentTime = 0
      const pending = clip.play()
      if (pending && pending.catch) pending.catch(function () {})
    } catch (err) {}
  }

  // 每次只保留当前一句的播放器，上一句即使迟到通知结束，也不能解除这一句的压低。
  let voice = null
  function duck(on) {
    bgmVolume = on ? BGM_DUCKED : BGM_VOLUME
    if (fading) fadeVolume()
    if (!bgm || (!playing && !starting)) return
    try { bgm.volume = bgmVolume } catch (err) {}
  }
  function stopVoice() {
    if (!voice) return
    const old = voice
    voice = null
    drop(old)
  }
  function hush() {
    stopVoice()
    duck(false)
  }
  function say(key) {
    if (!sfxOn || !unlocked || !foreground || !VOICE[key]) return
    stopVoice() // 连续讲解换句时保持原有的低音量
    try {
      const isWx = typeof wx !== 'undefined' && wx.createInnerAudioContext
      const clip = isWx ? wx.createInnerAudioContext() : new Audio()
      voice = clip
      if ('obeyMuteSwitch' in clip) clip.obeyMuteSwitch = false
      const done = function () { if (voice === clip) hush() }
      if (isWx) {
        clip.onEnded(done)
        clip.onError(done)
      } else {
        clip.onended = done
        clip.onerror = done
      }
      clip.src = base + VOICE[key]
      if (voice !== clip) return
      clip.volume = VOICE_VOLUME
      duck(true)
      const pending = clip.play()
      if (pending && pending.catch) pending.catch(done)
    } catch (err) {
      hush()
    }
  }

  if (typeof wx !== 'undefined' && wx.onHide) {
    wx.onHide(hide)
    if (wx.onShow) wx.onShow(show)
  } else if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) hide()
      else show()
    })
  }

  return {
    unlock: function () {
      unlocked = true
    },
    onGesture: function () {
      unlocked = true
      if (music) startBgm()
    },
    getSettings: function () {
      return { music: music, sfx: sfxOn }
    },
    setMusic: function (on) {
      music = !!on
      writeOn(storage, MUSIC_KEY, music)
      if (music) {
        unlocked = true
        startBgm()
      } else {
        pauseBgm()
      }
    },
    setSfx: function (on) {
      sfxOn = !!on
      writeOn(storage, SFX_KEY, sfxOn)
      if (!sfxOn) hush()
    },
    setBgm: setBgm,
    loadMusic: loadMusic,
    // 语音讲解（跟着“音效”开关）：say(key) 说一句，hush() 停掉
    say: say,
    hush: hush,
    play: function (kind) {
      if (!sfxOn || !unlocked) return
      const file = FILES[kind] ? kind : 'tap'
      const pool = poolFor(file)
      const clip = pool.list[pool.cursor % pool.list.length]
      pool.cursor += 1
      replay(clip)
    },
  }
}

module.exports = { createAudio, FILES, VOICE, HOUSE_BGM }
