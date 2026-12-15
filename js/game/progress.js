// 进度小工具（纯函数，不碰存储）：星星、称号、每日一房的日期/种子/难度/连续天数、考考朋友的比快慢、图鉴合并。
const { hashString } = require('./rng')
const { ITEMS } = require('./items')
const { SKINS } = require('../skins')

const ITEM_IDS = {}
ITEMS.forEach(function (item) { ITEM_IDS[item.id] = true })
// 图鉴只算能收集到的：prop（房子里有同款 3D 摆件）永远不会当目标，不进格子、不计数。
// 老存档里已经收到的 prop 照样留在 collection 里，只是不显示也不计数。
const COLLECTABLE = ITEMS.filter(function (item) { return !item.prop })
const COLLECTABLE_IDS = {}
COLLECTABLE.forEach(function (item) { COLLECTABLE_IDS[item.id] = true })
const ITEM_TOTAL = COLLECTABLE.length

// 图鉴里收了几件（只数能收集到的）
function collectedCount(list) {
  return (list || []).filter(function (id) { return COLLECTABLE_IDS[id] }).length
}

// 一关给几颗星（不限时了，只看点错和提示）：没点错、没用“看一眼”三星；点错 ≤2 次两星；其余一星。
// stats 缺了（老版本 play.js 没传）就按过关给一星。
function starsFor(stats) {
  if (!stats) return 1
  const mistakes = Math.max(0, Number(stats.mistakes) || 0)
  const hints = Math.max(0, Number(stats.hintsUsed) || 0)
  if (mistakes === 0 && hints === 0) return 3
  if (mistakes <= 2) return 2
  return 1
}

function pad2(n) {
  return (n < 10 ? '0' : '') + n
}

// 本地日期 'YYYY-MM-DD'（每日一房按手机上的日子算）
function dayKey(date) {
  const d = date || new Date()
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate())
}

// 两个日期键差几天（b - a）；格式不对返回 NaN
function dayDiff(a, b) {
  function parse(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''))
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN
  }
  return Math.round((parse(b) - parse(a)) / 86400000)
}

// 同一天所有人同一个种子（同一栋房子、同样摆法）。dailySeedFor 直接吃 'YYYY-MM-DD'（分享链接里带的日期）
function dailySeedFor(key) {
  return hashString('daily|' + key) >>> 0
}
function dailySeed(date) {
  return dailySeedFor(dayKey(date))
}

// 链接里的日期能不能用：格式对、不在今天之后（以前任何一天的房子都能重建出来）
function pastDay(key, today) {
  const gap = dayDiff(key, today)
  return Number.isFinite(gap) && gap >= 0
}

// 每日一房只用第 2 到第 5 关的难度（clears 从 0 数）。
function validDailyClears(n) {
  return Number.isInteger(n) && n >= 1 && n <= 4
}

// 首次完成后锁定当天难度，避免主线推进后拿不同数量的目标比快慢。新一天或旧档按各玩法的最远进度算。
function dailyClears(data, day) {
  const daily = data && data.daily
  if (daily && daily.lastDate === (day || dayKey()) && validDailyClears(daily.clears)) return daily.clears
  const by = (data && data.clearsBy) || {}
  let n = 0
  Object.keys(by).forEach(function (k) { n = Math.max(n, Number(by[k]) || 0) })
  return Math.max(1, Math.min(4, Math.floor(n)))
}

// 这一局每日一房记到哪天：玩的就是开局那天的房子才算数（23:59 开局、00:01 过关也记到开局那天）；
// 朋友链接里别的日子的房子、跨零点后“再来一次”的旧房子只算练习，返回 ''。round 没带日期（老调用）就算今天。
function dailyDay(round, today) {
  if (!round || !round.day) return today
  return round.day === (round.startDay || today) ? round.day : ''
}

// 完成今天的每日一房后，记录变成什么样：同一天只更新最好用时；昨天完成过就连续 +1，否则从 1 重新数。
function nextDaily(daily, time, today) {
  const old = daily || {}
  const t = Math.round(Math.max(0, Number(time) || 0) * 10) / 10
  if (old.lastDate === today) {
    const best = old.best > 0 ? Math.min(old.best, t) : t
    return { date: today, best: best, streak: Math.max(1, old.streak | 0), lastDate: today }
  }
  const streak = dayDiff(old.lastDate, today) === 1 ? Math.max(0, old.streak | 0) + 1 : 1
  return { date: today, best: t, streak: streak, lastDate: today }
}

// 首页显示的“连续天数”：今天或昨天完成过才算连着，断了就是 0
function streakNow(daily, today) {
  if (!daily || !daily.lastDate) return 0
  const gap = dayDiff(daily.lastDate, today)
  return gap === 0 || gap === 1 ? Math.max(0, daily.streak | 0) : 0
}

function doneToday(daily, today) {
  return !!(daily && daily.lastDate === today)
}

// 星星里程碑称号：总星数到了就换（首页显示当前称号，结算页弹“获得新称号”）
const TITLES = [
  { stars: 0, name: '找物新手' },
  { stars: 15, name: '整理小能手' },
  { stars: 40, name: '收纳达人' },
  { stars: 80, name: '找物大师' },
  { stars: 150, name: '火眼金睛' },
  { stars: 250, name: '大房子管家' },
]

// 当前称号和下一个：{ name, from: 这个称号从几颗星起, next: { stars, name } | null, need: 还差几颗星 }
function titleFor(stars) {
  const n = Math.max(0, Number(stars) || 0)
  let i = 0
  while (i + 1 < TITLES.length && n >= TITLES[i + 1].stars) i++
  const next = TITLES[i + 1] || null
  return { name: TITLES[i].name, from: TITLES[i].stars, next: next, need: next ? next.stars - n : 0 }
}

// 星数从 before 涨到 after，跨过了哪个称号（没跨过返回 ''）
function newTitle(before, after) {
  const a = titleFor(before).name
  const b = titleFor(after).name
  return a !== b && after > before ? b : ''
}

// 星数从 before 涨到 after，刚好跨过了哪个收纳盒皮肤的门槛（跨过几个取最高的那个；没有返回 null）
function newSkin(before, after) {
  let hit = null
  SKINS.forEach(function (s) {
    if (s.stars > 0 && before < s.stars && after >= s.stars) hit = s
  })
  return hit
}

// 考考朋友：链接里对方的用时（秒），不合法返回 0
function rivalTime(value) {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 && n <= 3600 ? Math.round(n * 10) / 10 : 0
}

// 我和对方比：{ win, tie, diff }，diff 是差几秒（一位小数，按显示出来的用时比，免得“快 0.0 秒”）
function versus(mine, theirs) {
  const a = Math.round((Number(mine) || 0) * 10)
  const b = Math.round((Number(theirs) || 0) * 10)
  return { win: a < b, tie: a === b, diff: Math.abs(a - b) / 10 }
}

// 图鉴：把 ids 并进已收集的列表，返回 { list, added }（只收认识的物品，去重）
function mergeCollection(list, ids) {
  const have = {}
  const out = []
  ;(list || []).forEach(function (id) {
    if (ITEM_IDS[id] && !have[id]) {
      have[id] = true
      out.push(id)
    }
  })
  const added = []
  ;(ids || []).forEach(function (id) {
    if (ITEM_IDS[id] && !have[id]) {
      have[id] = true
      out.push(id)
      added.push(id)
    }
  })
  return { list: out, added: added }
}

module.exports = {
  ITEM_TOTAL,
  COLLECTABLE,
  collectedCount,
  newSkin,
  starsFor,
  dayKey,
  dayDiff,
  dailySeed,
  dailySeedFor,
  pastDay,
  validDailyClears,
  dailyClears,
  dailyDay,
  nextDaily,
  streakNow,
  doneToday,
  mergeCollection,
  TITLES,
  titleFor,
  newTitle,
  rivalTime,
  versus,
}
