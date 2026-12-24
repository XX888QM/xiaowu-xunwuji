// 一局从选关、预热到重玩只定一次种子。下载影响实际能进的房子，不能改变选中的局。
const { hashString } = require('./rng')
const { getTier } = require('./difficulty')
const { buildLevel, guestSeed, TUTORIAL_SEED } = require('./level')
const { dayKey, dayLabel, dailySeedFor, DAILY_CLEARS, pastDay, rivalTime } = require('./progress')
const tutorial = require('./tutorial')
const { ORDER, scheduledHouse } = require('../world/houses/index')
const { isFree } = require('./free')

function unsigned(value, limit) {
  return (typeof value === 'string' || typeof value === 'number') && /^\d+$/.test(String(value)) && Number(value) <= limit
}

function validDay(day) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && dayKey(new Date(day + 'T12:00:00')) === day
}

function clampTime(value) {
  return Math.min(3600, Math.max(0, Number(value) || 0))
}

function resolveSeed(spec, data) {
  if (spec.seed != null) return unsigned(spec.seed, 0xffffffff) ? Number(spec.seed) : null
  if (spec.phase === 'tutorial') return TUTORIAL_SEED
  if (spec.phase === 'daily') return dailySeedFor(spec.day)
  const day = new Date()
  const seed = hashString([
    day.getFullYear(), day.getMonth() + 1, day.getDate(),
    spec.selectedMode || 'checklist', spec.phase || 'formal', spec.clears || 0, spec.variant || 0,
  ].join('|'))
  // 只在自主开一局不速之客时按图鉴挑稀客。已有种子的重玩和分享不重新挑。
  return spec.selectedMode === 'mismatch' ? guestSeed(seed, getTier(spec.clears), (data && data.collection) || []) : seed
}

// 内部入口也经过同一层校验，避免非法种子被当成新局、错误房号被换成第一栋。
function roundOf(input, data) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const mode = input.selectedMode || 'checklist'
  const phase = input.phase || 'formal'
  if (['checklist', 'relay', 'mismatch', 'memory', 'rush'].indexOf(mode) < 0) return null
  if (phase !== 'formal' && phase !== 'tutorial' && phase !== 'daily') return null
  if (phase !== 'formal' && mode !== 'checklist') return null
  if (phase === 'daily' && !validDay(input.day)) return null
  if (input.house && ORDER.indexOf(input.house) < 0) return null
  if (input.clears != null && !unsigned(input.clears, 100000)) return null
  const spec = {
    phase: phase, selectedMode: mode, seat: mode === 'relay' && input.seat === 'b' ? 'b' : 'a',
    clears: Number(input.clears || 0), variant: input.variant || 0,
    house: input.house || '', strictHouse: !!(input.strictHouse || input.house),
    aTime: clampTime(input.aTime), fromFriend: !!input.fromFriend, rival: rivalTime(input.rival),
    nextMode: input.nextMode || mode, review: !!input.review,
    day: input.day || '', expectedHouse: input.expectedHouse || '',
    seed: input.seed,
  }
  spec.seed = resolveSeed(spec, data)
  return spec.seed == null ? null : spec
}

function tutorialOf(data, mode) {
  return roundOf({ phase: 'tutorial', nextMode: mode || data.lastMode, review: !tutorial.needed(data) }, data)
}

function formalOf(data, mode, variant) {
  return roundOf({ selectedMode: mode, clears: data.clearsBy[mode] || 0, variant: variant }, data)
}

// 首页、启动页的预热可以跨零点。进度或教程状态变化后，原预热局就不再适用。
function beginOf(data, mode, noTutorial, prepared) {
  mode = mode || 'checklist'
  if (!noTutorial && tutorial.needed(data)) return tutorialOf(data, mode)
  if (prepared && prepared.phase === 'formal' && prepared.selectedMode === mode &&
      prepared.clears === (data.clearsBy[mode] || 0)) return prepared
  return formalOf(data, mode, 0)
}

function nextOf(replay, data) {
  return formalOf(data, replay.selectedMode || 'checklist', (replay.variant || 0) + 1)
}

// 每日首次离线完成记实际房子。同日重玩锁定已记房号，朋友另一栋只算练习。
function dailyOf(data, day, clears, rival, house) {
  const locked = data.daily && data.daily.lastDate === day && data.daily.house
  const scheduled = scheduledHouse({ phase: 'daily', day: day })
  return roundOf({
    phase: 'daily', day: day, clears: clears == null ? DAILY_CLEARS : clears, rival: rival,
    house: house || (rival ? scheduled : locked),
    expectedHouse: locked || (rival || house ? scheduled : ''),
  }, data)
}

function buildRound(spec, data, houses) {
  const tier = getTier(spec.clears)
  const house = spec.house ? houses.houseById(spec.house).id : houses.houseFor({
    mode: spec.selectedMode, phase: spec.phase, clears: spec.clears, day: spec.day,
  })
  const ahead = isFree(spec) && spec.clears > (data.clearsBy.checklist || 0)
  const level = buildLevel({
    seed: spec.seed, mode: spec.selectedMode, tier: tier, seat: spec.seat, phase: spec.phase, house: house,
    chest: !ahead && data.decor.chests.indexOf(spec.clears) < 0,
  })
  return Object.assign({}, spec, { house: level.house, expectedHouse: spec.expectedHouse || level.house, tier: tier, level: level })
}

function replayOf(full) {
  // 重玩只传实际使用的参数，不带关卡对象或已经点过的物件。
  return roundOf(Object.assign({}, full, { house: full.level.house }))
}

// 兼容旧版结算和说明卡。这里只合并本局已有字段，不能从上一局补对手，也不能替缺种子的旧记录抽新局。
function replayForResult(payload) {
  const replay = Object.assign({}, payload.play, payload.replay)
  for (const key of ['phase', 'selectedMode', 'seat', 'seed', 'clears', 'rival', 'day', 'house']) {
    if (payload[key] != null) replay[key] = payload[key]
  }
  replay.phase = replay.phase || 'formal'
  replay.selectedMode = replay.selectedMode || 'checklist'
  return replay
}

function seconds(value) {
  return (Math.round((Number(value) || 0) * 10) / 10).toFixed(1)
}

function shareQuery(kind, replay, times) {
  const house = replay.house ? '&house=' + replay.house : ''
  const common = '&seed=' + replay.seed + '&clears=' + replay.clears
  if (kind === 'relay') return 'mode=relay&seat=b' + common + '&aTime=' + seconds(times.elapsed) + house
  if (kind === 'report') return 'mode=relay-report' + common + '&aTime=' + seconds(times.aTime) +
    '&bTime=' + seconds(times.bTime == null ? times.elapsed : times.bTime) + house
  const time = '&t=' + seconds(times.elapsed)
  if (kind === 'daily') return 'daily=' + (times.day || replay.day) + '&clears=' + (replay.clears || 0) + time + house
  if (kind === 'vs') return 'mode=' + (replay.selectedMode || 'checklist') + common + time + house
  return ''
}

function dailyCard(replay, result) {
  const day = replay.day || dayKey()
  let line = '，看谁先找齐？'
  if (result.time) line = '，我用了 ' + seconds(result.time) + ' 秒，你能比我快吗？'
  else if (result.total) line = '，我找到 ' + result.found + '/' + result.total + '，你来试试？'
  return { query: shareQuery('daily', replay, { day: day, elapsed: result.time }), title: dayLabel(day) + '的难题' + line }
}

// 解析完成才交给主循环去重和切场，坏卡片不能中断正在下载或预热的局。
function parseShare(query, data, today) {
  if (!query) return null
  const relay = query.mode === 'relay' && query.seat === 'b'
  const report = query.mode === 'relay-report'
  const vs = query.mode === 'checklist' || query.mode === 'mismatch'
  const seeded = query.seed != null && (query.mode === 'relay' || report || vs)
  if (!seeded && !query.daily) return null
  if (seeded && !unsigned(query.seed, 0xffffffff)) return null
  if (query.clears != null && !unsigned(query.clears, 100000)) return null
  if (query.house && ORDER.indexOf(query.house) < 0) return null
  const clears = Number(query.clears || 0)
  // 无房号的老分享始终按当时的六栋顺序还原，不套用现在的主线轮换。
  const house = query.house || scheduledHouse({ clears: clears })
  let play
  let key
  if (seeded && (relay || report)) {
    const aTime = clampTime(query.aTime)
    const bTime = clampTime(query.bTime)
    play = roundOf({
      selectedMode: 'relay', seat: relay ? 'b' : 'a', fromFriend: true,
      clears: clears, seed: query.seed, house: house, aTime: relay ? aTime : 0,
    }, data)
    if (report) return {
      key: ['report', play.seed, clears, aTime, bTime, house].join('|'),
      result: { kind: 'relay-report', selectedMode: 'relay', aTime: aTime, bTime: bTime, replay: play },
    }
    return {
      key: ['b', play.seed, clears, aTime, house].join('|'),
      result: { kind: 'relay-intro', selectedMode: 'relay', aTime: aTime, play: play, replay: play },
    }
  }
  if (query.daily) {
    if (!validDay(query.daily)) return null
    today = today || dayKey()
    const ok = pastDay(query.daily, today)
    // 未来日期按本地今天开一局，忽略分享人的房子、难度和用时。
    play = dailyOf(data, ok ? query.daily : today,
      ok && query.clears != null ? clears : DAILY_CLEARS,
      ok ? rivalTime(query.t) : 0, ok ? query.house : '')
    key = ['daily', query.daily, query.clears, query.t, query.house]
  } else if (seeded && vs) {
    play = roundOf({ selectedMode: query.mode, clears: clears, seed: query.seed, rival: query.t, house: house, fromFriend: true }, data)
    key = ['vs', query.mode, play.seed, clears, play.rival, house]
  } else return null
  const invite = play.phase === 'daily' && query.t != null && play.day === query.daily
  if (!play.rival && !invite) return { key: key.join('|'), play: play }
  return {
    key: key.join('|'),
    result: { kind: 'vs-intro', rival: play.rival, day: play.day, selectedMode: play.selectedMode, play: play, replay: play },
  }
}

function debugOf(query, data) {
  return roundOf({ selectedMode: query.play, seed: query.seed, clears: query.clears, house: query.house }, data)
}

module.exports = {
  resolveSeed, roundOf, tutorialOf, beginOf, nextOf, dailyOf, buildRound, replayOf, replayForResult, shareQuery, dailyCard, parseShare, debugOf,
}
