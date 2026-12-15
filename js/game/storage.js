const { starsFor, dayKey, nextDaily, mergeCollection, dailyDay, dailyClears, validDailyClears, newTitle, newSkin } = require('./progress')
const { skinById } = require('../skins')
const achievements = require('./achievements')
const decor = require('./decor')
const { LEVEL_COUNT } = require('./plan')
const { hasLayout } = require('./free')

// 存档键不变：新字段都能从老存档里补出来（老玩家的关数、最好成绩照旧）
const KEY = 'zhaoyizhao-save-v3'
const MODES = ['mismatch', 'checklist', 'relay', 'memory', 'rush']
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

function fresh() {
  return {
    clears: 0,
    clearsBy: {},
    best: {},
    bestFound: {},
    levels: {}, // levels[模式][第几关(从 0 数)] = { stars: 1-3, best: 最好用时 }
    stars: 0, // 总星数（由 levels 算出来，不单独存）
    collection: [], // 图鉴：找到过的物品 id
    seen: {}, // 图鉴详情：seen[id] = { at: 第一次找到那天 'YYYY-MM-DD'（老存档不知道就是 ''）, n: 找到过几局 }
    daily: null, // 每日一房 { date, best, streak, lastDate, clears, house }（老档可能缺难度和房号）
    warmupDone: false,
    tutorialDone: false,
    skin: 'candy', // 收纳盒皮肤（js/skins.js 的 id）
    lastMode: 'checklist',
    // 成就：got[id] = 解锁时间（ms；老存档补算的是 0，不知道哪天）；houses = 过过关的房子 id；
    // seen = 成就页上次打开时已经解锁了几个（多出来的就是没看过的新解锁，首页打红点）
    ach: { got: {}, houses: [], seen: 0 },
    decor: { spent: 0, own: [], on: {}, chests: [] }, // 装修小屋（js/game/decor.js）
  }
}

// 成就账本：只留认识的成就 id 和房子 id。老存档没有 ach：去过的房子按关数推（正式关按顺序轮流用房子）
function cleanAch(raw, clearsBy) {
  const got = {}
  const has = raw && typeof raw === 'object'
  const rawGot = has && raw.got && typeof raw.got === 'object' ? raw.got : {}
  achievements.LIST.forEach(function (a) {
    const t = Number(rawGot[a.id])
    if (rawGot[a.id] != null && Number.isFinite(t) && t >= 0) got[a.id] = Math.floor(t)
  })
  const houses = has && Array.isArray(raw.houses)
    ? achievements.HOUSE_IDS.filter(function (id) { return raw.houses.indexOf(id) >= 0 })
    : (has ? [] : achievements.housesFromClears(clearsBy))
  const seen = has ? Math.max(0, Math.min(1000, Number(raw.seen) | 0)) : 0
  return { got: got, houses: houses, seen: seen }
}

// 图鉴详情只留已收集的、认识的 id
function cleanSeen(raw, collection) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  collection.forEach(function (id) {
    const row = raw[id]
    if (!row || typeof row !== 'object') return
    out[id] = {
      at: DAY_RE.test(row.at) ? row.at : '',
      n: Math.max(0, Math.min(1000000, Number(row.n) | 0)),
    }
  })
  return out
}

function cleanLevels(raw) {
  const out = {}
  let total = 0
  if (!raw || typeof raw !== 'object') return { levels: out, stars: 0 }
  MODES.forEach(function (mode) {
    const rows = raw[mode]
    if (!rows || typeof rows !== 'object') return
    Object.keys(rows).forEach(function (key) {
      const n = Number(key)
      const row = rows[key]
      if (!Number.isInteger(n) || n < 0 || n > 100000 || !row || typeof row !== 'object') return
      const stars = Math.max(0, Math.min(3, Number(row.stars) | 0))
      const best = Number(row.best)
      if (!stars) return
      if (!out[mode]) out[mode] = {}
      out[mode][n] = { stars: stars }
      if (Number.isFinite(best) && best > 0 && best <= 3600) out[mode][n].best = best
      if (mode === 'checklist' && n >= LEVEL_COUNT && hasLayout(row)) {
        out[mode][n].house = row.house
        out[mode][n].seed = row.seed
      }
      total += stars
    })
  })
  return { levels: out, stars: total }
}

function cleanDaily(raw) {
  if (!raw || typeof raw !== 'object' || !DAY_RE.test(raw.lastDate)) return null
  const best = Number(raw.best)
  const daily = {
    date: DAY_RE.test(raw.date) ? raw.date : raw.lastDate,
    best: Number.isFinite(best) && best > 0 && best <= 3600 ? best : 0,
    streak: Math.max(0, Math.min(100000, Number(raw.streak) | 0)),
    lastDate: raw.lastDate,
  }
  if (validDailyClears(raw.clears)) daily.clears = raw.clears
  if (achievements.HOUSE_IDS.indexOf(raw.house) >= 0) daily.house = raw.house
  return daily
}

function sanitize(data) {
  const best = {}
  const rawBest = data && data.best && typeof data.best === 'object' ? data.best : {}
  MODES.forEach(function (mode) {
    const n = Number(rawBest[mode])
    if (Number.isFinite(n) && n > 0 && n <= 3600) best[mode] = n
  })
  const bestFound = {}
  const rawFound = data && data.bestFound && typeof data.bestFound === 'object' ? data.bestFound : {}
  const found = Number(rawFound.rush)
  if (Number.isFinite(found) && found > 0) bestFound.rush = found | 0
  const lastMode = data && MODES.indexOf(data.lastMode) >= 0 ? data.lastMode : 'checklist'
  const total = Math.max(0, (data && data.clears) | 0)
  // 每个模式各算各的关数（以前只有一个总数：老存档把总数记到上次玩的模式上）
  const clearsBy = {}
  const rawBy = data && data.clearsBy && typeof data.clearsBy === 'object' ? data.clearsBy : null
  MODES.forEach(function (mode) {
    const n = rawBy ? Number(rawBy[mode]) : (mode === lastMode ? total : 0)
    if (Number.isFinite(n) && n > 0) clearsBy[mode] = Math.min(100000, Math.floor(n))
  })
  const lv = cleanLevels(data && data.levels)
  const collection = mergeCollection(Array.isArray(data && data.collection) ? data.collection : [], []).list
  // 新版本以前的存档没有 tutorialDone：做过热身、或者任一玩法打过关，都算做过教程（别把老玩家当新手）
  const played = total > 0 || Object.keys(clearsBy).length > 0
  const skin = data && typeof data.skin === 'string' ? skinById(data.skin).id : 'candy'
  const out = {
    clears: total,
    clearsBy: clearsBy,
    best: best,
    bestFound: bestFound,
    levels: lv.levels,
    stars: lv.stars,
    collection: collection,
    seen: cleanSeen(data && data.seen, collection),
    daily: cleanDaily(data && data.daily),
    warmupDone: !!(data && data.warmupDone),
    tutorialDone: !!(data && (data.tutorialDone || data.warmupDone)) || played,
    skin: skin,
    lastMode: lastMode,
    ach: cleanAch(data && data.ach, clearsBy),
    decor: decor.clean(data && data.decor),
  }
  // 进度已经够了、账本上还没记的成就（老存档、新版本加的成就）：静默记上，不弹庆祝。
  // 过关/收图鉴这些入口都在写存档前自己判定过，所以这里补上的只会是“以前就做到了”的
  achievements.check(out, null).forEach(function (id) { out.ach.got[id] = 0 })
  return out
}

// 允许老存档缺字段，至少要有一个能识别的存档字段。坏 JSON、数组或无关对象不能当作空档写回。
function decode(raw) {
  if (raw === '') return fresh()
  const data = JSON.parse(raw)
  const fields = fresh()
  const known = data && typeof data === 'object' && !Array.isArray(data) && Object.keys(fields).some(function (key) {
    const value = data[key]
    if (key === 'stars' || value == null) return false
    if (key === 'clears') return Number.isFinite(value) || (typeof value === 'string' && /^\d+$/.test(value))
    return typeof value === typeof fields[key] && Array.isArray(value) === Array.isArray(fields[key])
  })
  if (!known) throw new Error('无法识别存档')
  return sanitize(data)
}

function createSave(storage, onProblem) {
  // 这一局的信息只放内存：main.js 开局时 beginRound({ mode, clears, phase })；
  // roundNew 收这一局新进图鉴的东西（collect 和 addClear 谁先调都行）；last 是刚过完这一关的结算数据。
  let round = null
  let roundNew = []
  let roundSeen = {} // 这一局已经给哪些东西记过“找到过 N 次”（collect 和 addClear 都会收同一批，别记两遍）
  let roundAch = [] // 这一局新解锁的成就 id（addClear/recordDaily 和 collect 都可能解锁，合在一起给结算页）
  let last = null

  // base 是最近确认的原文（null 还没读到，空串是无档）。
  // 写完回读可能失败，单留那次尝试写入的原文；本局继续时 pending 会变成更新的进度。
  let base = null
  let attempted = ''
  let pending = ''
  let problem = ''

  function report(kind) {
    if (problem === kind) return
    problem = kind
    if (onProblem) onProblem(kind)
  }

  function readRaw() {
    const raw = storage.get(KEY)
    return raw == null ? '' : raw
  }

  function accept(raw) {
    base = raw
    attempted = ''
    pending = ''
    problem = ''
  }

  function flush() {
    try {
      // 写前再比一次，避免覆盖别处刚保存的进度。写后回读，兼容未抛错却没写进去的平台。
      let current = readRaw()
      if (current === base && current !== pending) {
        attempted = pending
        storage.set(KEY, attempted)
        current = readRaw()
      }
      if (current === pending) accept(current)
      else if (current === base) report('write')
      else {
        decode(current) // 只对可读的其他存档提示冲突
        report('conflict')
      }
    } catch (err) {
      report('write')
    }
  }

  function load() {
    let data
    try {
      const current = readRaw()
      // 恢复后看到了自己上次的写入：可以在这份原文上继续补存，不能拿它冲掉最新进度。
      if (attempted && current === attempted) base = current
      if (pending && current !== pending && current === (base || '')) {
        base = current
        data = decode(pending)
        flush()
      } else {
        // 首次读失败后找到了老存档，或别处已更新进度：以实际读到的有效存档为准。
        data = decode(current)
        if (base !== null && pending && current !== pending) report('conflict')
        accept(current)
      }
    } catch (err) {
      report('read')
      data = decode(pending || base || '')
    }
    data.last = last
    return data
  }

  function write(data) {
    const copy = Object.assign({}, data)
    delete copy.last
    delete copy.stars
    pending = JSON.stringify(copy)
    if (!problem) flush()
  }

  // 把这局找到的并进图鉴，新收集的记进 roundNew；顺便记第一次找到的日期和找到过几局
  function absorb(data, ids) {
    const merged = mergeCollection(data.collection, ids)
    const today = dayKey(new Date())
    const isNew = {}
    data.collection = merged.list
    merged.added.forEach(function (id) {
      isNew[id] = true
      if (roundNew.indexOf(id) < 0) roundNew.push(id)
    })
    ;(ids || []).forEach(function (id) {
      if (roundSeen[id] || merged.list.indexOf(id) < 0) return
      roundSeen[id] = true
      const row = data.seen[id] || { at: '', n: 0 }
      data.seen[id] = { at: row.at || (isNew[id] ? today : ''), n: row.n + 1 }
    })
    return merged.added
  }

  // 判定成就：ev = { win, stats, time }（这一局过关了，time = 实际用时秒）或 null（只看存档进度）。新解锁的记上时间、收进 roundAch，返回 id 列表。
  // 要在 write 之前调：不然下次 load 会当成老进度静默补记，结算页就不弹了
  function unlock(data, ev) {
    const house = ev && ev.win && ev.stats && ev.stats.house
    if (achievements.HOUSE_IDS.indexOf(house) >= 0 && data.ach.houses.indexOf(house) < 0) data.ach.houses.push(house)
    const ids = achievements.check(data, ev)
    const now = Date.now()
    ids.forEach(function (id) {
      data.ach.got[id] = now
      if (roundAch.indexOf(id) < 0) roundAch.push(id)
    })
    return ids
  }

  // 每日一房：记到开局那天（round.day）；别的日子的房子只算练习，不动每日记录和连续天数。
  // 同一天只比较同一档难度、同一栋房子的用时。好友离线时可能玩的是回退后的第一栋。
  function recordDaily(time, stats) {
    const data = load()
    const onDay = dailyDay(round, dayKey(new Date()))
    const clears = dailyClears(data, onDay)
    const sameLevel = !round || round.clears == null || round.clears === clears
    const prev = data.daily
    const locked = prev && prev.lastDate === onDay ? prev.house : null
    const house = round && round.house
    const expected = locked || (round && round.expectedHouse)
    // 老调用没有房号，仍可正常结算，但不能清掉已经记下的房号。
    const legacy = house == null && (!round || round.expectedHouse == null)
    const sameHouse = legacy || (achievements.HOUSE_IDS.indexOf(house) >= 0 && (expected == null || house === expected))
    let why = ''
    if (!onDay) why = 'day'
    else if (!sameLevel) why = 'level'
    else if (!sameHouse) why = 'house'
    const day = why ? '' : onDay
    if (day) {
      data.daily = nextDaily(prev, time, day)
      data.daily.clears = clears
      if (house || locked) data.daily.house = house || locked
    }
    absorb(data, stats && stats.foundIds)
    unlock(data, { win: true, stats: stats, time: time })
    write(data)
    const prevBest = day && prev && prev.lastDate === day && prev.best > 0 ? prev.best : 0
    const t = Math.round(Math.max(0, Number(time) || 0) * 10) / 10
    last = {
      daily: true,
      practice: !day,
      why: why,
      day: day || (round && round.day) || onDay || '',
      stars: starsFor(stats),
      newItems: roundNew.slice(),
      time: t,
      best: day ? data.daily.best : 0,
      prevBest: prevBest,
      // 打破了今天的旧纪录才算新纪录（今天第一次完成不算）
      record: prevBest > 0 && t < prevBest,
      streak: day ? data.daily.streak : 0,
      newAchievements: roundAch.slice(),
    }
    data.last = last
    return data
  }

  return {
    load: load,
    clearsFor: function (mode) {
      return load().clearsBy[mode] || 0
    },
    setMode: function (mode) {
      const data = load()
      data.lastMode = MODES.indexOf(mode) >= 0 ? mode : 'checklist'
      write(data)
      return data
    },
    // 教程做完/跳过：连同老的“热身”一起标记（热身已经被教程取代）
    // 教程做完会解锁“推开小屋门”：教程结束没有结算页，不弹庆祝，首页成就入口打红点
    markTutorial: function () {
      const data = load()
      data.tutorialDone = true
      data.warmupDone = true
      unlock(data, null)
      write(data)
      return data
    },
    beginRound: function (info) {
      round = info || null
      roundNew = []
      roundSeen = {}
      roundAch = []
      last = null
    },
    // 打开成就页：现在解锁的都算看过了（首页红点消掉）
    seeAchievements: function () {
      const data = load()
      const n = achievements.summary(data).got
      if (data.ach.seen !== n) {
        data.ach.seen = n
        write(data)
      }
      return data
    },
    // 装修小屋：买（星星够才买得成）或换上买过的。返回 { data, result }（result 见 decor.buy）
    buyDecor: function (slotId, styleId) {
      const data = load()
      const result = decor.buy(data, slotId, styleId)
      if (result.ok) write(data)
      return { data: data, result: result }
    },
    // 装修小屋：整套换成某个风格（没买的一起买，星星不够就不买）。返回 { data, result }（result 见 decor.buySet）
    buyDecorSet: function (styleId) {
      const data = load()
      const result = decor.buySet(data, styleId)
      if (result.ok) write(data)
      return { data: data, result: result }
    },
    // 开大关的彩蛋宝箱（第 n 关，从 0 数）：第一次开多 2 颗能花的星星。返回 { data, fresh }
    openChest: function (n) {
      const data = load()
      if (n >= LEVEL_COUNT && n > (data.clearsBy.checklist || 0)) return { data: data, fresh: false }
      const fresh = decor.openChest(data, n)
      if (fresh) write(data)
      return { data: data, fresh: fresh }
    },
    // 换收纳盒皮肤：只认 js/skins.js 里有的、星数够了的
    setSkin: function (id) {
      const data = load()
      const s = skinById(id)
      if (s.id === id && (data.stars || 0) >= s.stars) {
        data.skin = id
        write(data)
      }
      return data
    },
    // 每局结束（输赢都算）把找到的东西收进图鉴；返回新收集的 id
    // 图鉴收满 25 件之类的成就也在这里判定（输了也算）。输了、接力帮朋友找的那一半没有过关结算（last 是空的），
    // 有新成就就只带一个 { newAchievements }，结算页照样庆祝
    collect: function (ids) {
      const data = load()
      const added = absorb(data, ids)
      const fresh = unlock(data, null)
      if ((ids && ids.length) || fresh.length) write(data) // 新收集的、“找到过 N 次”、新成就都要存
      if (last) last.newItems = roundNew.slice()
      else if (roundAch.length) last = {}
      if (last) last.newAchievements = roundAch.slice()
      return added
    },
    recordDaily: recordDaily,
    // 过关：打的是当前关就关数 +1；重玩已经过了的关只刷星星和最好用时；
    // 朋友链接里比自己进度还远的关（考考朋友）不算进度，也不记星。都会收图鉴。
    // 返回的 data.last = { stars, newItems, best, prevBest, record, first, ahead, newTitle, newSkin, newSkinId, level, mode, newAchievements }
    addClear: function (mode, time, found, stats) {
      // 每日一房不算关数（play.js 还没改成调 recordDaily 时也走这里）
      if (round && round.phase === 'daily') return recordDaily(time, stats)
      const data = load()
      const starsBefore = data.stars || 0
      const key = MODES.indexOf(mode) >= 0 ? mode : 'checklist'
      const frontier = data.clearsBy[key] || 0
      const played = round && round.mode === key && Number.isFinite(round.clears) ? Math.max(0, round.clears | 0) : frontier
      const ahead = played > frontier
      const free = key === 'checklist' && played >= LEVEL_COUNT
      if (played === frontier) {
        data.clears += 1
        data.clearsBy[key] = frontier + 1
      }
      data.warmupDone = true
      const rounded = Math.round(Math.max(0, Number(time) || 0) * 10) / 10
      if (key === 'rush') {
        const n = Math.max(0, found | 0)
        if (!data.bestFound.rush || n > data.bestFound.rush) data.bestFound.rush = n
      } else if (!(free && ahead) && rounded > 0 && (!data.best[key] || rounded < data.best[key])) {
        data.best[key] = rounded
      }
      const levels = data.levels[key] || {}
      const row = levels[played] || { stars: 0 }
      const had = row.stars > 0
      const prevBest = row.best || 0
      const stars = starsFor(stats)
      if (!ahead) {
        row.stars = Math.max(row.stars || 0, stars)
        if (rounded > 0 && (!row.best || rounded < row.best)) row.best = rounded
        // 首次有效完成才记录实际布局，旧档重玩补录，之后不让另一局的分享覆盖。
        if (free && !hasLayout(row) && hasLayout(round) && round.mode === key && round.clears === played) {
          row.house = round.house
          row.seed = round.seed
        }
        levels[played] = row
        data.levels[key] = levels
      }
      absorb(data, stats && stats.foundIds)
      // 星星（data.stars）这时还是旧的：先按刚改的 levels 重算一遍，星星类成就才判得准
      data.stars = cleanLevels(data.levels).stars
      // 老的“限时找得越多越好”玩法（rush）用时是固定的，不算速度
      unlock(data, { win: true, stats: stats, time: key === 'rush' ? 0 : rounded })
      write(data)
      const fixed = sanitize(data)
      const skin = newSkin(starsBefore, fixed.stars)
      last = {
        mode: key,
        level: played,
        stars: stars,
        newItems: roundNew.slice(),
        time: rounded,
        best: row.best || 0,
        prevBest: prevBest,
        // 打破这关的旧纪录才叫新纪录；第一次过关是 first
        record: prevBest > 0 && rounded > 0 && rounded < prevBest,
        // 第一次过关：打的就是当前关。重玩以前过过的关不算（老存档里过了的关没有星，也别写“第一次过这关”）
        first: played === frontier && !had,
        ahead: ahead,
        newTitle: newTitle(starsBefore, fixed.stars),
        newSkin: skin ? skin.name : '',
        newSkinId: skin ? skin.id : '',
        newAchievements: roundAch.slice(),
      }
      fixed.last = last
      return fixed
    },
  }
}

module.exports = { createSave, fresh, sanitize }
