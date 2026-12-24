const { getTier } = require('./difficulty')
const { replayOf } = require('./round-spec')
const { isFree, roundName } = require('./free')
const { settleStamp } = require('./souvenirs')
const tutorial = require('./tutorial')

function uniqIds(list) {
  const out = []
  list.forEach(function (item) { if (out.indexOf(item.id) < 0) out.push(item.id) })
  return out
}

// 结果数据（给结果页/星星/图鉴）：同一种找到过就进 foundIds，还有没找到的就进 missedIds（可能两边都有）
function buildStats(level, round) {
  const { mine } = round
  return {
    // 不限时：没有时间上限 / 剩余时间（星星按点错和提示算，见 progress.starsFor）
    timeLimit: 0,
    timeLeft: 0,
    mistakes: round.mistakes,
    mistakesAllowed: level.maxMistakes,
    hintsUsed: round.hintsUsed,
    targetIds: uniqIds(mine),
    foundIds: uniqIds(mine.filter(function (item) { return item.found })),
    missedIds: uniqIds(round.remaining()),
    // 按件数（清单每样有好几个）：结果页“找到 x/y 件”用这两个，别拿上面去重后的种类数
    targetCount: mine.length,
    foundCount: round.found,
    // 成就用：这局最长连找几件、在哪栋房子
    maxCombo: round.maxCombo,
    house: level.house,
  }
}

function doneLabel(save, payload) {
  if (payload.review) return tutorial.TEXT.home
  const selectedMode = payload.nextMode || 'checklist'
  const next = { phase: 'formal', selectedMode, clears: save.clearsFor(selectedMode) }
  return isFree(next) ? '开始自由寻物' : '开始' + roundName(next)
}

function collect(save, ids) {
  try {
    if (save.collect) save.collect(ids)
  } catch (err) {
    console.error(err)
  }
}

// 只在收纳和庆祝结束或失败巡视结束时结算。先锁定本局，跳过巡视和以后帧不会重复写入。
function settleRound(save, payload, round, platform) {
  if (round.status === 'play' || !round.end()) return null
  const { level, selectedMode, phase } = payload
  const { elapsed, found } = round
  const stats = buildStats(level, round)
  if (round.tutorial) {
    tutorial.settle(save, stats.foundIds)
    tutorial.finish(round.tutorial)
    return { kind: 'tutorial-done', doneLabel: doneLabel(save, payload) }
  }
  const result = {
    reason: round.reason, elapsed, found, stats, phase, selectedMode,
    tier: payload.tier,
    replay: replayOf(payload),
    house: level.house,
    day: payload.day,
    rival: payload.rival,
    seed: payload.seed,
    clears: payload.clears,
  }
  // 正常过关和每日结算已经包含图鉴。失败和帮朋友接力时只收图鉴。
  if (round.status === 'failing') {
    collect(save, stats.foundIds)
    result.kind = 'lose'
  } else if (phase === 'daily') {
    try {
      const data = save.recordDaily && save.recordDaily(elapsed, stats)
      if (data && !data.last.practice && platform && platform.rank) platform.rank.report(data.daily)
    } catch (err) {
      console.error(err)
    }
    result.kind = 'daily-done'
  } else if (selectedMode === 'relay' && payload.seat === 'b') {
    collect(save, stats.foundIds)
    result.kind = 'relay-done'
    result.aTime = payload.aTime || 0
    result.bTime = elapsed
    result.nextTier = getTier(save.clearsFor('relay'))
  } else {
    const data = save.addClear(selectedMode, elapsed, found, stats)
    // 星星、用时和进度先按原规则结算。纪念章有自己的存储，失败不能影响本局。
    if (round.trail && isFree(payload) && !payload.fromFriend && !payload.rival &&
        data && data.last && !data.last.ahead && data.last.level === payload.clears) {
      const souvenir = settleStamp(platform, level.house, round.trail.done)
      if (souvenir) result.souvenir = souvenir
    }
    result.nextTier = getTier((data && data.clearsBy && data.clearsBy[selectedMode]) || 0)
    if (level.mode === 'rush') result.kind = 'rush-done'
    else {
      result.kind = selectedMode === 'relay' ? 'relay-offer' : 'win'
      if (selectedMode === 'relay') result.left = round.items.filter(function (item) { return item.target && !item.mine }).length
      result.aTime = elapsed
      result.bTime = 0
    }
  }
  return result
}

module.exports = { buildStats, settleRound }
