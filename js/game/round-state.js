const tutorial = require('./tutorial')

const COMBO_GAP = 2.2 // 两次找到间隔不超过这么久算连找
const REPEAT_GAP = 0.8 // 同一件杂物 0.8 秒内连点只扣一次
const INTRO_TIME = 2 // 开局目标大横幅
const MEMORY_LOOK = 3
// 这么久一件都没找到：挑一件还没找到的闪一闪，告诉玩家在哪儿（不扣看一眼）。前 6 关 12 秒就提醒，之后 18 秒
const IDLE_FLASH_EARLY = 12
const IDLE_FLASH = 18

// 只使用关卡数据和外部传入的时间。每局复制物品，重开时原关卡仍是未拾取的状态。
function createRound(payload, waitingForTip, trail) {
  const { level } = payload
  const items = level.items.map(function (item) { return Object.assign({}, item, { found: false }) })
  const mine = items.filter(function (item) { return item.mine })
  const byUid = Object.create(null)
  items.forEach(function (item) { byUid[item.uid] = item })
  const leftUids = mine.map(function (item) { return item.uid })
  const tut = payload.phase === 'tutorial'
    ? tutorial.createTutorial(level.tutorial || { firstUids: leftUids.slice(0, 2), lastUid: leftUids[2] })
    : null
  const hintTotal = 2 + Math.floor(mine.length / 8)
  const idleAfter = payload.phase === 'formal' && (payload.clears | 0) < 6 ? IDLE_FLASH_EARLY : IDLE_FLASH
  let lastFind = -10
  let wrongUid = ''
  let wrongAt = -9
  let flashAt = -1e9
  let resumedAt = null

  const round = {
    mode: level.mode,
    mystery: level.mode === 'mismatch',
    unknownMode: level.mode === 'mismatch' || level.mode === 'rush',
    tutorial: tut,
    trail: trail || null,
    items, mine, byUid, leftUids,
    status: 'play', reason: '', ended: false, paused: false,
    clock: 0, elapsed: 0, sinceFind: 0,
    waitingForTip: !!waitingForTip,
    intro: tut || waitingForTip ? 0 : INTRO_TIME,
    memoryLeft: level.mode === 'memory' ? MEMORY_LOOK : 0,
    found: 0, combo: 0, maxCombo: 0, mistakes: 0,
    heartCount: level.showMistakes ? Math.max(0, level.maxMistakes | 0) : 0,
    hintTotal, hints: hintTotal, hintsUsed: 0, hint: null,
    tick, pause, resume, dismissTip, shortenIntro, skipPreview,
    remaining, pick, fail, useHint, needsFlash, flash, clearOtherHint, end, comboLeft,
  }

  function playing() {
    return !round.paused && round.status === 'play' && !round.ended
  }

  // 跳过教程和装箱后的正常结算共用一次结束机会。下一局加载中仍可能收到旧场景的帧。
  function end() {
    if (round.ended) return false
    round.ended = true
    return true
  }

  function ready() {
    return playing() && !round.waitingForTip && round.intro <= 0 && round.memoryLeft <= 0
  }

  function pause() {
    if (playing()) round.paused = true
  }

  function resume(now) {
    if (!round.paused) return
    round.paused = false
    resumedAt = now
  }

  function dismissTip(now) {
    if (!playing() || !round.waitingForTip) return
    round.waitingForTip = false
    resumedAt = now
  }

  function shortenIntro(seconds) {
    if (playing()) round.intro = Math.min(round.intro, seconds)
  }

  // 网页预览的一键找齐也走实际拾取流程。
  function skipPreview() {
    if (!playing()) return
    round.intro = 0
    round.memoryLeft = 0
  }

  // clock 随动画帧走，elapsed 按前台真实用时累计。恢复的首帧可能跨过整段暂停。
  function tick(dt, activeDt, now) {
    if (round.paused) return
    round.clock += dt
    if (tut) tutorial.tick(tut, dt)
    if (!playing() || round.waitingForTip) return
    if (round.intro > 0) {
      round.intro = Math.max(0, round.intro - dt)
      return
    }
    if (round.memoryLeft > 0) {
      round.memoryLeft = Math.max(0, round.memoryLeft - dt)
      return
    }
    if (round.hint) {
      round.hint.life -= dt
      if (round.hint.life <= 0) round.hint = null
    }
    let played = activeDt == null ? dt : activeDt
    if (resumedAt != null) {
      played = Math.min(played, Math.max(0, (now - resumedAt) / 1000))
      resumedAt = null
    }
    round.elapsed += played
    round.sinceFind += played
  }

  function remaining() {
    return leftUids.map(function (uid) { return byUid[uid] })
  }

  // 连找提示和实际判定使用同一段前台时间，读线索或使用提示不会重置连找。
  function comboLeft() {
    if (round.status !== 'play' || round.combo < 2) return 0
    return Math.max(0, 1 - (round.elapsed - lastFind) / COMBO_GAP)
  }

  function fail(reason) {
    if (!playing()) return
    round.status = 'failing'
    round.reason = reason
    round.hint = null
  }

  function found(item) {
    item.found = true
    leftUids.splice(leftUids.indexOf(item.uid), 1)
    round.found += 1
    if (round.trail) round.trail.take(item.id)
    if (round.hint && round.hint.uid === item.uid) round.hint = null
    if (tut) tutorial.found(tut, item.uid, leftUids.length)
    round.combo = round.elapsed - lastFind < COMBO_GAP ? round.combo + 1 : 1
    round.maxCombo = Math.max(round.maxCombo, round.combo)
    lastFind = round.elapsed
    round.sinceFind = 0
    if (!leftUids.length) {
      round.status = 'clearing'
      round.reason = 'clear'
    }
  }

  // 远处和过小的杂物不扣心，自己的目标、朋友的目标和宝箱不受距离限制。
  function pick(uid, tooFar) {
    const item = byUid[uid]
    if (!ready() || !item || item.found) return
    if (item.bonus) {
      item.found = true
      return 'chest'
    }
    if (item.mine) {
      found(item)
      return 'found'
    }
    if (item.target) return 'friend'
    if (tooFar) return 'zoom'
    const repeat = wrongUid === uid && round.clock - wrongAt < REPEAT_GAP
    wrongUid = uid
    wrongAt = round.clock
    if (repeat) return
    if (level.showMistakes) {
      round.mistakes += 1
      if (round.mistakes >= level.maxMistakes) fail('mistake')
    }
    return 'miss'
  }

  // 线索或可见性只决定优先指向哪一件。已亮起的提示可以再次拉近，不重扣次数。
  function useHint(preferredUid) {
    if (!ready() || !leftUids.length) return
    if (tut) {
      round.hint = { uid: tutorial.target(tut, leftUids), life: 1e9 }
      tutorial.hinted(tut)
      return 'start'
    }
    if (round.hint) {
      round.hint.life = Math.max(2, round.hint.life)
      return 'repeat'
    }
    if (!round.hints) return 'spent'
    const uid = leftUids.indexOf(preferredUid) >= 0 ? preferredUid : leftUids[0]
    round.hint = { uid, life: 2 }
    round.hints -= 1
    round.hintsUsed += 1
    round.sinceFind = 0
    return 'start'
  }

  function clearOtherHint(item) {
    if (item && round.hint && item.uid !== round.hint.uid) round.hint = null
  }

  function needsFlash() {
    return ready() && !tut && payload.phase !== 'daily' && !round.hint && round.sinceFind > idleAfter && round.elapsed - flashAt > idleAfter
  }

  function flash(uid) {
    if (!needsFlash() || leftUids.indexOf(uid) < 0) return
    flashAt = round.elapsed
    round.hint = { uid, life: 3 }
  }

  return round
}

module.exports = { createRound, INTRO_TIME }
