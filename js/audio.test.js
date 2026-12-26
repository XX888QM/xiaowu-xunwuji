// node --test js/audio.test.js js/platform.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const { createAudio, FILES, HOUSE_BGM } = require('./audio')

function simulate(t, options = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const clips = []
  const events = {}
  const pending = []
  const settings = new Map()
  function Clip(src) {
    clips.push(this)
    this.src = src
    this.starts = 0
    this.active = false
    this.play = function () {
      this.starts++
      this.active = true
      if (options.defer) return new Promise((resolve, reject) => pending.push({ resolve, reject }))
    }
    this.pause = function () { this.active = false }
    if (options.wx) {
      this.stop = this.pause
      this.destroy = function () { this.dropped = true }
      this.onEnded = fn => { this.onended = fn }
      this.onError = fn => { this.onerror = fn }
    }
  }
  const globals = options.wx ? {
    wx: {
      createInnerAudioContext: () => new Clip(),
      onHide: fn => { events.hide = fn },
      onShow: fn => { events.show = fn },
    },
  } : {
    Audio: Clip,
    document: { addEventListener: (name, fn) => {
      if (name !== 'visibilitychange') return
      events.hide = () => { document.hidden = true; fn() }
      events.show = () => { document.hidden = false; fn() }
    } },
  }
  for (const [key, value] of Object.entries(globals)) {
    const old = global[key]
    global[key] = value
    t.after(() => {
      if (old === undefined) delete global[key]
      else global[key] = old
    })
  }
  const audio = createAudio('', { get: key => settings.get(key), set: (key, value) => settings.set(key, value) })
  return {
    audio, clips, events, pending, settings,
    audible: () => clips.filter(c => c.active && c.volume > 0 && c.loop).map(c => c.src),
    step: () => t.mock.timers.tick(80),
  }
}

test('讲解期间多次点按不抬高音量，开关音乐或换房也保持压低，讲完恢复', t => {
  const { audio, clips } = simulate(t)
  audio.onGesture()
  const bgm = clips[0]
  assert.equal(bgm.volume, 0.22)
  audio.say('welcome')
  const voice = clips[1]
  assert.equal(bgm.volume, 0.07)
  audio.onGesture()
  assert.equal(bgm.starts, 1)
  assert.equal(bgm.volume, 0.07)
  audio.setMusic(false)
  audio.setMusic(true)
  assert.equal(bgm.volume, 0.07)
  audio.setBgm('beach')
  assert.ok(bgm.volume <= 0.07)
  assert.equal(clips[2].volume, 0.07)
  voice.onended()
  assert.equal(clips[2].volume, 0.22)
})

test('连续换屋最多保留一首淡出曲，关闭后全部立即停止，不会被旧定时器重启', t => {
  const { audio, clips, audible, step, settings } = simulate(t, { wx: true })
  audio.onGesture()
  audio.setBgm('forest')
  step()
  assert.deepEqual(audible(), [FILES.bgm, HOUSE_BGM.forest])
  audio.setBgm('sweet')
  assert.deepEqual(audible(), [HOUSE_BGM.forest, HOUSE_BGM.sweet])
  assert.equal(clips[0].dropped, true)
  audio.setMusic(false)
  assert.deepEqual(audible(), [])
  assert.equal(clips[1].dropped, true)
  assert.equal(settings.get('zhaoyizhao-music'), '0')
  audio.onGesture()
  audio.setBgm('snow')
  for (let i = 0; i < 6; i++) step()
  assert.deepEqual(audible(), [])
  audio.setMusic(true)
  assert.deepEqual(audible(), [HOUSE_BGM.snow])
})

test('微信切后台会同时停掉讲解、当前和淡出曲，回前台只播当前屋', t => {
  const { audio, clips, events, audible, step } = simulate(t, { wx: true })
  audio.onGesture()
  audio.setBgm('city')
  audio.say('point')
  events.hide()
  assert.deepEqual(audible(), [])
  assert.equal(clips[2].active, false)
  audio.onGesture()
  step()
  events.show()
  assert.deepEqual(audible(), [HOUSE_BGM.city])
  assert.equal(clips.find(c => c.loop && c.active).volume, 0.22)
})

test('微信前一句的结束和错误事件迟到时，不干扰下一句，讲解完成或出错释放播放器', t => {
  const { audio, clips } = simulate(t, { wx: true })
  audio.onGesture()
  audio.say('welcome')
  const first = clips[1]
  const ended = first.onended
  const failed = first.onerror
  audio.say('shelf')
  ended()
  assert.equal(clips[0].volume, 0.07)
  failed()
  assert.equal(clips[0].volume, 0.07)
  assert.equal(first.dropped, true)
  const second = clips[2]
  assert.equal(second.active, true)
  assert.equal(second.volume, 0.58)
  second.onended()
  assert.equal(second.dropped, true)
  assert.equal(clips[0].volume, 0.22)
  audio.say('point')
  second.onerror()
  assert.equal(clips[0].volume, 0.07)
  clips[3].onerror()
  assert.equal(clips[3].dropped, true)
  assert.equal(clips[0].volume, 0.22)
})

test('微信背景音乐异步失败只等下一次手势重试，迟到的错误不打断新曲', t => {
  const { audio, clips, audible, step } = simulate(t, { wx: true })
  audio.onGesture()
  const first = clips[0]
  first.active = false
  if (first.onerror) first.onerror()
  for (let i = 0; i < 10; i++) step()
  assert.equal(clips.length, 1)
  audio.onGesture()
  assert.deepEqual(audible(), [FILES.bgm])
  assert.equal(first.dropped, true)
  first.onerror()
  audio.onGesture()
  assert.equal(clips.length, 2)
  assert.equal(clips[1].starts, 1)
  audio.setBgm('beach')
  clips[1].onerror()
  audio.onGesture()
  assert.equal(clips[2].starts, 1)
  assert.equal(clips.length, 3)
  audio.setMusic(false)
  clips[2].onerror()
  audio.onGesture()
  assert.deepEqual(audible(), [])
})

test('微信切后台再恢复，上一轮音乐错误不能打断同曲的新播放', t => {
  const { audio, events, clips, audible } = simulate(t, { wx: true })
  audio.onGesture()
  const delayedError = clips[0].onerror
  events.hide()
  events.show()
  const current = clips.at(-1)
  const before = current.starts
  delayedError()
  audio.onGesture()
  assert.equal(current.active, true)
  assert.equal(current.starts, before)
  assert.deepEqual(audible(), [FILES.bgm])
})

test('微信换讲解、关音效和重新开启都不影响找对音效的三个轮换播放器', t => {
  const { audio, clips } = simulate(t, { wx: true })
  audio.unlock()
  audio.play('ok')
  audio.say('welcome')
  audio.play('ok')
  audio.say('shelf')
  audio.setSfx(false)
  audio.play('ok')
  audio.setSfx(true)
  audio.play('ok')
  audio.play('ok')
  const pool = clips.filter(clip => clip.src === FILES.ok)
  assert.deepEqual(pool.map(c => c.starts), [2, 1, 1])
  assert.ok(pool.every(c => !c.dropped && c.volume === 0.46))
})

test('淡出过程中开始讲解时旧曲也压低，讲解结束不使旧曲反弹', t => {
  const { audio, clips, step, audible } = simulate(t)
  audio.onGesture()
  audio.setBgm('forest')
  audio.say('welcome')
  assert.ok(clips[0].volume <= 0.07)
  const quiet = clips[0].volume
  audio.hush()
  step()
  assert.ok(clips[0].volume <= quiet)
  assert.equal(clips[1].volume, 0.22)
  for (let i = 0; i < 4; i++) step()
  assert.deepEqual(audible(), [HOUSE_BGM.forest])
})

test('换屋淡出遇到回调延迟，旧曲仍在第 400 毫秒释放', t => {
  const { audio, clips, audible } = simulate(t, { wx: true })
  audio.onGesture()
  audio.setBgm('forest')
  t.mock.timers.tick(240)
  assert.deepEqual(audible(), [FILES.bgm, HOUSE_BGM.forest])
  assert.equal(clips[0].volume, 0.22 * (1 - 4 / 6))
  t.mock.timers.tick(160)
  assert.deepEqual(audible(), [HOUSE_BGM.forest])
  assert.equal(clips[0].dropped, true)
  assert.equal(clips[1].volume, 0.22)
  audio.setBgm('city')
  t.mock.timers.tick(399)
  assert.deepEqual(audible(), [HOUSE_BGM.forest, HOUSE_BGM.city])
  t.mock.timers.tick(1)
  assert.deepEqual(audible(), [HOUSE_BGM.city])
})

test('前一句的延迟拒绝不能解除新讲解的压低，当前句失败后才恢复', async t => {
  const { audio, clips, pending } = simulate(t, { defer: true })
  audio.onGesture()
  audio.say('welcome')
  audio.say('shelf')
  pending[1].reject(new Error('前一句已取消'))
  await Promise.resolve()
  assert.equal(clips[0].volume, 0.07)
  pending[2].reject(new Error('当前句失败'))
  await Promise.resolve()
  assert.equal(clips[0].volume, 0.22)
})

test('讲解连续换句时不短暂抬高音乐音量，关闭音效后才恢复', t => {
  const { audio, clips } = simulate(t, { wx: true })
  audio.onGesture()
  audio.say('welcome')
  const levels = []
  Object.defineProperty(clips[0], 'volume', { set: value => levels.push(value) })
  audio.say('shelf')
  assert.ok(levels.every(volume => volume <= 0.07))
  audio.setSfx(false)
  assert.equal(levels.at(-1), 0.22)
  assert.equal(clips[1].active, false)
})

test('换屋时旧曲尚未开始播放，不让迟到的启动请求与新曲叠响', async t => {
  const { audio, pending, audible, clips } = simulate(t, { defer: true })
  audio.onGesture()
  audio.setBgm('forest')
  pending[1].resolve()
  pending[0].resolve()
  await Promise.resolve()
  audio.onGesture()
  assert.deepEqual(audible(), [HOUSE_BGM.forest])
  assert.equal(clips[1].starts, 1)
})

test('网页切回后同一个播放器的新播放不被旧回调停止，当前拒绝后仍可点按重试', async t => {
  const { audio, clips, pending, events, audible } = simulate(t, { defer: true })
  audio.onGesture()
  events.hide()
  events.show()
  pending[0].resolve()
  await Promise.resolve()
  assert.deepEqual(audible(), [FILES.bgm])
  audio.onGesture()
  assert.equal(clips[0].starts, 2)
  pending[1].reject(new Error('播放失败'))
  await new Promise(resolve => setImmediate(resolve))
  audio.onGesture()
  assert.equal(clips[0].starts, 3)
  audio.setMusic(false)
  audio.setMusic(true)
  pending[2].reject(new Error('上次播放已取消'))
  await new Promise(resolve => setImmediate(resolve))
  audio.onGesture()
  assert.equal(clips[0].starts, 4)
})
