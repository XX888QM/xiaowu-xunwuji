// 成就（纯函数，不碰存储、不画图）：定义 + 判定。只给徽章和庆祝，不给道具；也不做和分享挂钩的（微信规范不许诱导分享）。
// 判定看三样：存档里现成的进度（关数、星星、图鉴、每日一房、教程……老存档也能直接补算）、
// 成就自己的小账本 data.ach（过过关的房子，老存档推不全），和刚过的这一局（技巧类：不点错、没用看一眼、连找、用时）。
// 速度类只看这局实际用时（秒），不看时间上限（游戏要改成不限时、正计时）。
// 存储格式、什么时候判定、补算老存档见 storage.js。
const { collectedCount, ITEM_TOTAL, TITLES } = require('./progress')
const { SKINS } = require('../skins')

// 分组：徽章每组一种颜色和形状（成就页画，见 scenes/achievements.js）
const GROUPS = [
  { id: 'start', name: '新手', color: '#FF9FB2', shape: 'circle' },
  { id: 'clears', name: '关数', color: '#7EC8FF', shape: 'shield' },
  { id: 'stars', name: '星星', color: '#FFD84A', shape: 'star' },
  { id: 'skill', name: '技巧', color: '#6BD79E', shape: 'hexagon' },
  { id: 'daily', name: '今日难题', color: '#FFA45C', shape: 'flower' },
  { id: 'album', name: '图鉴', color: '#5ED3D0', shape: 'diamond' },
  { id: 'houses', name: '房子', color: '#E8A774', shape: 'house' },
  { id: 'collect', name: '收集', color: '#FF7A7A', shape: 'octagon' },
]

// 房子：id 顺序和 world/houses/index.js 的 ORDER 一样（测试里对过）。名字抄在这里：别的几栋在微信分包里，没下载完也得能显示
const HOUSES = [
  { id: 'classic', name: '温馨小屋' },
  { id: 'beach', name: '海边小屋' },
  { id: 'forest', name: '森林木屋' },
  { id: 'city', name: '城市公寓' },
  { id: 'snow', name: '雪山小屋' },
  { id: 'sweet', name: '甜品童话屋' },
]
const HOUSE_IDS = HOUSES.map(function (h) { return h.id })

const SKIN_TOP = SKINS.reduce(function (n, s) { return Math.max(n, s.stars) }, 0)
const TITLE_TOP = TITLES[TITLES.length - 1]

// 每个成就：goal 是目标数，of(f) 从 facts 里取当前进度，够了就解锁。
// mark 是徽章中间的字；'@' 开头是画的小图（@star @check @lens @heart @clock @checklist @relay）
const LIST = [
  { id: 'tutorial', group: 'start', name: '推开小屋门', desc: '完成新手教程', mark: '@lens', goal: 1, of: function (f) { return f.tutorial } },
  { id: 'first', group: 'start', name: '第一关拿下', desc: '第一次过关', mark: '1', goal: 1, of: function (f) { return f.clears > 0 || f.win ? 1 : 0 } },

  { id: 'clears10', group: 'clears', name: '小试身手', desc: '累计过 10 关', mark: '10', goal: 10, of: function (f) { return f.clears } },
  { id: 'clears50', group: 'clears', name: '越找越顺', desc: '累计过 50 关', mark: '50', goal: 50, of: function (f) { return f.clears } },
  { id: 'clears100', group: 'clears', name: '百屋游历', desc: '累计过 100 关', mark: '100', goal: 100, of: function (f) { return f.clears } },
  { id: 'clears200', group: 'clears', name: '寻物传奇', desc: '累计过 200 关', mark: '200', goal: 200, of: function (f) { return f.clears } },

  { id: 'three1', group: 'stars', name: '三星闪闪', desc: '第一次拿到三星', mark: '@star', goal: 1, of: function (f) { return f.three } },
  { id: 'three10', group: 'stars', name: '三星常客', desc: '10 关拿到三星', mark: '×10', goal: 10, of: function (f) { return f.three } },
  { id: 'three50', group: 'stars', name: '完美主义', desc: '50 关拿到三星', mark: '×50', goal: 50, of: function (f) { return f.three } },
  { id: 'stars50', group: 'stars', name: '一兜星星', desc: '累计拿到 50 颗星', mark: '50', goal: 50, of: function (f) { return f.stars } },
  { id: 'stars150', group: 'stars', name: '一罐星星', desc: '累计拿到 150 颗星', mark: '150', goal: 150, of: function (f) { return f.stars } },
  { id: 'stars300', group: 'stars', name: '星星满屋', desc: '累计拿到 300 颗星', mark: '300', goal: 300, of: function (f) { return f.stars } },
  { id: 'stars600', group: 'stars', name: '摘星达人', desc: '累计拿到 600 颗星', mark: '600', goal: 600, of: function (f) { return f.stars } },

  // 技巧：只看这一局（三星本来就要求一次不错，老存档有三星关就算做到过“稳稳当当”）
  { id: 'nomiss', group: 'skill', name: '稳稳当当', desc: '一次不点错过关', mark: '@heart', goal: 1, of: function (f) { return f.noMiss || f.three > 0 ? 1 : 0 } },
  { id: 'fast120', group: 'skill', name: '手脚麻利', desc: '2 分钟内找齐一关', mark: '@clock', goal: 1, of: function (f) { return f.secs > 0 && f.secs <= 120 ? 1 : 0 } },
  { id: 'fast60', group: 'skill', name: '眼疾手快', desc: '1 分钟内找齐一关', mark: '1分', goal: 1, of: function (f) { return f.secs > 0 && f.secs <= 60 ? 1 : 0 } },
  { id: 'nohint', group: 'skill', name: '全靠自己', desc: '不用“看一眼”过关', mark: '@check', goal: 1, of: function (f) { return f.noHint } },
  { id: 'combo5', group: 'skill', name: '手气正旺', desc: '一局里连找 5 件', mark: '×5', goal: 1, of: function (f) { return f.combo >= 5 ? 1 : 0 } },
  { id: 'combo10', group: 'skill', name: '停不下来', desc: '一局里连找 10 件', mark: '×10', goal: 1, of: function (f) { return f.combo >= 10 ? 1 : 0 } },

  { id: 'daily1', group: 'daily', name: '今日打卡', desc: '完成一次今日难题', mark: '1', goal: 1, of: function (f) { return f.daily } },
  { id: 'streak3', group: 'daily', name: '三天不断', desc: '今日难题连续 3 天', mark: '3', goal: 3, of: function (f) { return f.streak } },
  { id: 'streak7', group: 'daily', name: '一周全勤', desc: '今日难题连续 7 天', mark: '7', goal: 7, of: function (f) { return f.streak } },
  { id: 'streak30', group: 'daily', name: '月度常客', desc: '今日难题连续 30 天', mark: '30', goal: 30, of: function (f) { return f.streak } },

  { id: 'album25', group: 'album', name: '小小收藏家', desc: '图鉴收集 25 件', mark: '25', goal: 25, of: function (f) { return f.items } },
  { id: 'album50', group: 'album', name: '收藏半屋', desc: '图鉴收集 50 件', mark: '50', goal: 50, of: function (f) { return f.items } },
  { id: 'album75', group: 'album', name: '百宝箱', desc: '图鉴收集 75 件', mark: '75', goal: 75, of: function (f) { return f.items } },
  { id: 'albumAll', group: 'album', name: '图鉴全满', desc: '图鉴收集全部 ' + ITEM_TOTAL + ' 件', mark: '全', goal: ITEM_TOTAL, of: function (f) { return f.items } },
]

// 房子：每栋过关一次（徽章上写房子名的第一个字）
const HOUSE_NAMES = { classic: '温馨做客', beach: '海边度假', forest: '森林探险', city: '城市漫游', snow: '雪山来客', sweet: '甜品派对' }
HOUSES.forEach(function (h) {
  LIST.push({
    id: 'house-' + h.id, group: 'houses', name: HOUSE_NAMES[h.id], desc: '在「' + h.name + '」过一次关', mark: h.name.charAt(0), goal: 1,
    of: function (f) { return f.houses[h.id] ? 1 : 0 },
  })
})

LIST.push(
  { id: 'skins', group: 'collect', name: '盒子收藏家', desc: '解锁全部收纳盒皮肤（' + SKIN_TOP + ' 颗星）', mark: '盒', goal: SKIN_TOP, of: function (f) { return f.stars } },
  { id: 'topTitle', group: 'collect', name: '称号到顶', desc: '拿到最高称号「' + TITLE_TOP.name + '」', mark: '冠', goal: TITLE_TOP.stars, of: function (f) { return f.stars } }
)

const BY_ID = {}
LIST.forEach(function (a) { BY_ID[a.id] = a })

function byId(id) {
  return BY_ID[id] || null
}

function groupOf(a) {
  for (let i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === a.group) return GROUPS[i]
  return GROUPS[0]
}

function num(v) {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

// 判定要用的数：data 是 storage 清洗过的存档；ev = { win, stats, time } 是刚过的这一局（time = 实际用时秒，不给就只看存档）
function facts(data, ev) {
  const d = data || {}
  const by = d.clearsBy || {}
  let clears = 0
  Object.keys(by).forEach(function (k) { clears += num(by[k]) })
  let three = 0
  const levels = d.levels || {}
  Object.keys(levels).forEach(function (mode) {
    const rows = levels[mode] || {}
    Object.keys(rows).forEach(function (k) { if (rows[k] && rows[k].stars >= 3) three += 1 })
  })
  const houses = {}
  ;((d.ach && d.ach.houses) || []).forEach(function (id) { houses[id] = true })
  const win = !!(ev && ev.win)
  const st = (win && ev.stats) || null
  const secs = win ? Number(ev.time) : 0
  return {
    tutorial: d.tutorialDone ? 1 : 0,
    clears: clears,
    by: { checklist: num(by.checklist), mismatch: num(by.mismatch), relay: num(by.relay) },
    stars: num(d.stars),
    three: three,
    items: collectedCount(d.collection),
    daily: d.daily ? 1 : 0,
    streak: d.daily ? num(d.daily.streak) : 0,
    houses: houses,
    win: win,
    // 这一局的技巧（stats 缺字段就不算，免得老版本 play.js 白送）
    noMiss: st && st.mistakes != null && Number(st.mistakes) === 0 ? 1 : 0,
    secs: Number.isFinite(secs) && secs > 0 ? secs : 0,
    noHint: st && st.hintsUsed != null && Number(st.hintsUsed) === 0 ? 1 : 0,
    combo: st ? num(st.maxCombo) : 0,
  }
}

// 这次达成、但还没记上的成就 id（按 LIST 顺序）
function check(data, ev) {
  const got = (data && data.ach && data.ach.got) || {}
  const f = facts(data, ev)
  return LIST.filter(function (a) { return got[a.id] == null && a.of(f) >= a.goal }).map(function (a) { return a.id })
}

// 成就页一张卡的进度：{ have, goal, done, at }（at 是解锁时间 ms，老存档补算的是 0）
function progressOf(a, data) {
  const got = (data && data.ach && data.ach.got) || {}
  const done = got[a.id] != null
  const have = done ? a.goal : Math.max(0, Math.min(a.goal, a.of(facts(data, null)) || 0))
  return { have: have, goal: a.goal, done: done, at: done ? got[a.id] : 0 }
}

// 首页入口：已解锁几个、一共几个、有没有成就页还没看过的新解锁
function summary(data) {
  const ach = (data && data.ach) || {}
  const got = ach.got || {}
  const n = LIST.filter(function (a) { return got[a.id] != null }).length
  return { got: n, total: LIST.length, fresh: n > num(ach.seen) }
}

// 老存档只需补算首轮，前六关依次去过全部房子。
function housesFromClears(clearsBy) {
  const out = []
  Object.keys(clearsBy || {}).forEach(function (mode) {
    const n = Math.min(HOUSE_IDS.length, num(clearsBy[mode]))
    for (let i = 0; i < n; i++) if (out.indexOf(HOUSE_IDS[i]) < 0) out.push(HOUSE_IDS[i])
  })
  return HOUSE_IDS.filter(function (id) { return out.indexOf(id) >= 0 })
}

module.exports = { GROUPS, LIST, HOUSES, HOUSE_IDS, byId, groupOf, facts, check, progressOf, summary, housesFromClears }
