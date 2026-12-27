// 结算页：背景是刚玩完的房子（柔和模糊再压暗；冷启动没画过 3D 就现画一帧全屋），中间一张卡片。
// 赢了：横幅、星星一颗颗弹出、用时和纪录、新称号、和朋友比快慢、找到的贴纸（新进图鉴的标“新”）；
// 输了：按找到多少给标题、找到 x/y 件、还差哪几个。
// 接力：交接页 / 朋友进来的说明卡 / 朋友找完 / 发起人看回报。考考朋友：朋友进来的说明卡（vs-intro）。
// 高光时刻一次出一个：星星 → “首通/新纪录”印章砸下来 → 新进图鉴的贴纸飞进图鉴小书 → 旅行纪念章、称号、皮肤、成就弹卡（点一下可跳过）。
// 解锁成就的弹卡里徽章一个个盖上去（一次最多 ACH_ROWS 个，多的写“还有 N 个”）；输了也可能解锁（图鉴收满之类），照样弹。
// 吉祥物有表情：赢了开心/欢呼，盖章时惊喜，输了难过但给你打气。
const theme = require('../theme')
const draw = require('../draw')
const { icon } = require('../icons')
const room3d = require('../room3d')
const { houseById } = require('../world/houses/index')
const ui = require('../ui-meta')
const audio = require('../audio')
const { sfx, modeById } = require('../content')
const { getTier } = require('../game/difficulty')
const { LEVEL_COUNT, nextLine } = require('../game/plan')
const { nextOf, replayForResult, shareQuery, dailyCard } = require('../game/round-spec')
const { isFree, roundName, unlocked, freeNumber } = require('../game/free')
// 'YYYY-MM-DD' → 'M 月 D 日'
const { dayKey, dayLabel, versus, DAILY_CLEARS } = require('../game/progress')
const { skinById } = require('../skins')
const { aimHome } = require('./home')
const A = require('../game/achievements')
const { drawBadge } = require('./achievements')
const { layoutResult } = require('./result/layout')

const clamp = ui.clamp
// 皮肤预览盒子正面贴的小贴纸（和关卡页一致）
const SKIN_ICON = { candy: 'duck', wood: 'bear', mint: 'cactus', night: 'rocket', gold: 'crown' }
// 游戏界面那边加了 'star' 音效（并从 audio.js 导出 FILES）就用它，否则用现有的 ok / bonus
const HAS_STAR = !!(audio.FILES && audio.FILES.star)
const WIN_KINDS = { win: true, 'relay-offer': true, 'relay-done': true, 'rush-done': true, 'daily-done': true }
// 成就弹卡：一次最多列几个、每个徽章隔多久盖下一个（秒）
const ACH_ROWS = 4
const ACH_GAP = 0.42
const ACH_FILL = '#E8DEFF'

function secs(t) {
  return (Math.round((Number(t) || 0) * 10) / 10).toFixed(1)
}

function uniq(list) {
  const seen = {}
  return (list || []).filter(function (id) {
    if (!id || seen[id]) return false
    seen[id] = true
    return true
  })
}

// 只有旧版没带清单时才从上一局补取。两人接力种子相同，座位、房子也要对得上。
function lastPlayOf(app, payload) {
  const lp = app.lastPlay
  const replay = payload.replay
  if (!lp || !lp.level || !lp.level.items || replay.seed == null || lp.seed !== replay.seed) return null
  if (replay.house && lp.level.house !== replay.house) return null
  if (replay.selectedMode === 'relay' && !replay.seat) return null
  return ['phase', 'selectedMode', 'clears', 'seat', 'day', 'variant'].every(function (key) {
    return replay[key] == null || lp[key] === replay[key]
  }) ? lp : null
}

// 这局的数据：优先用 play.js 给的 stats；老版本没给就从刚开的关卡里推（只推得出“我要找的”）
function roundStats(app, payload) {
  if (payload.stats) return payload.stats
  const lp = lastPlayOf(app, payload)
  if (!lp) return null
  const mine = lp.level.items.filter(function (item) { return item.target && item.mine })
  const ids = uniq(mine.map(function (item) { return item.id }))
  const won = !!WIN_KINDS[payload.kind]
  return { targetIds: ids, foundIds: won ? ids : [], missedIds: won ? [] : null, timeLimit: lp.level.time }
}

// 件数（不是种类数）：这局一共要找几件、找到了几件
function targetCount(app, payload, stats) {
  if (stats && stats.targetCount != null) return Math.max(0, stats.targetCount | 0)
  const lp = lastPlayOf(app, payload)
  if (lp) return lp.level.items.filter(function (item) { return item.target && item.mine }).length
  return stats && stats.targetIds ? stats.targetIds.length : 0
}
function foundCount(payload, stats) {
  if (stats && stats.foundCount != null) return Math.max(0, stats.foundCount | 0)
  if (payload.found != null) return Math.max(0, payload.found | 0)
  return stats && stats.foundIds ? uniq(stats.foundIds).length : 0
}

// 和朋友比快慢的那一行
function vsLine(mine, rival) {
  const v = versus(mine, rival)
  if (v.tie) return { text: '和 TA 一样快！', win: true }
  if (v.win) return { text: '比 TA 快 ' + secs(v.diff) + ' 秒，赢了！', win: true }
  return { text: '比 TA 慢 ' + secs(v.diff) + ' 秒，再来一次？', win: false }
}

// 接力 A 的结算优先用本局给出的件数，旧版才按座位补算。
function relayLeft(app, payload) {
  if (payload.left != null) return payload.left
  const lp = lastPlayOf(app, payload)
  if (!lp || lp.seat !== 'a') return 0
  return lp.level.items.filter(function (item) { return item.target && !item.mine }).length
}

function baseStory(app, payload, data) {
  const replay = payload.replay
  const kind = replay.phase === 'daily' && payload.kind === 'win' ? 'daily-done' : payload.kind
  const mode = replay.selectedMode || 'checklist'
  const last = WIN_KINDS[kind] ? data.last : null
  const stats = roundStats(app, payload)
  const page = {
    kind: kind,
    tone: 'win',
    banner: '过关啦！',
    stars: last && last.stars || 0,
    time: null,
    record: '',
    hot: false, // 纪录那行用醒目的颜色（真破了纪录）
    badges: [], // 卡片里的小胶囊（新称号、新皮肤）：对应的弹卡收起来以后才出现
    pops: [], // 高光弹卡：纪念章、称号、皮肤、成就
    stamp: null, // 印章 { text, color }（首通 / 新纪录）
    mood: '', // 吉祥物表情（ui.mascot 的 mood）
    cheer: '', // 输了时吉祥物说的话
    newIds: [], // 这局新进图鉴的（飞进图鉴小书）
    vs: null,
    lines: [],
    stickers: null,
    footer: '',
    buttons: [],
  }
  const found = stats && stats.foundIds ? uniq(stats.foundIds) : null
  const newIds = {}
  ;((last && last.newItems) || []).forEach(function (id) { newIds[id] = true })
  const elapsed = payload.elapsed || 0
  const rival = replay.rival

  // 贴纸那一排只放这局新进图鉴的（没有新的就整排不出，卡片清爽些）；以前把这局找到的全列一遍，卡片太挤
  function foundRow() {
    const fresh = (found || []).filter(function (id) { return newIds[id] })
    if (!fresh.length) return null
    return { label: fresh.length + ' 件新进图鉴', ids: fresh, newIds: newIds }
  }

  function recordLine() {
    // 朋友链接里比自己进度远的关：不推进、不记星，别让星星弹出来造成误会
    if (last && last.ahead) return '朋友的关 · 练习局不计星'
    if (!last) return ''
    if (last.record) {
      page.hot = true
      return '新纪录！比最好快 ' + secs(last.prevBest - last.time) + ' 秒'
    }
    // 第一次过这关：角上已经盖了“首通”章，不再多写一行
    if (last.first && !isFree(replay)) return ''
    return last.best ? '本局最好 ' + secs(last.best) + ' 秒' : ''
  }

  if (kind === 'lose') {
    page.tone = 'lose'
    page.stars = 0
    const total = targetCount(app, payload, stats)
    const got = total ? Math.min(total, foundCount(payload, stats)) : foundCount(payload, stats)
    // 标题跟着找到多少走：一个没找到“再来一次”，不到一半“加把劲”，过半才“差一点”
    if (!got) page.banner = '再来一次！'
    else if (total && got >= total) page.banner = '时间到！'
    else if (total && got * 2 < total) page.banner = '加把劲！'
    else page.banner = '差一点！'
    page.time = total ? ('找到 ' + got + '/' + total) : ('找到 ' + got + ' 个')
    page.lines = [payload.reason === 'mistake' ? '点错的机会用完了，同一栋房子还在' : '时间到了，同一栋房子还在']
    if (isFree(replay)) page.lines.unshift(roundName(replay))
    const missed = stats && stats.missedIds ? uniq(stats.missedIds) : null
    if (missed && missed.length && got < (total || Infinity)) page.stickers = { label: '还差这几个', ids: missed, newIds: {} }
    page.buttons = [
      { id: 'retry', label: '再试一次', fill: 'pop' },
      { id: 'home', label: '首页', fill: 'paper' },
    ]
    if (replay.phase === 'daily') {
      page.score = { found: got, total: total }
      page.buttons.push({ id: 'daily-share', label: '喊朋友来试', fill: 'paper' })
    }
    return page
  }
  if (kind === 'relay-offer') {
    page.shareRest = relayLeft(app, payload)
    page.banner = '你的一半找完了'
    page.time = '用时 ' + secs(elapsed) + ' 秒'
    page.lines = ['你找了 ' + foundCount(payload, stats) + ' 件', page.shareRest ? '剩下 ' + page.shareRest + ' 件交给朋友' : '剩下的交给朋友']
    page.stickers = foundRow()
    page.buttons = [
      { id: 'share', label: '交给朋友', fill: 'pop' },
      { id: 'retry', label: '再来一次', fill: 'paper' },
      { id: 'next', label: '下一关', fill: 'paper' },
      { id: 'home', label: '首页', fill: 'paper' },
    ]
    return page
  }
  if (kind === 'relay-intro') {
    const aTime = payload.aTime || 0
    page.tone = 'neutral'
    page.banner = '朋友喊你接力'
    page.stars = 0
    page.time = '剩下 ' + (payload.left || 0) + ' 件交给你'
    // aTime 是 0：TA 在关卡中途就转发了（还没找完自己那一半），当普通邀请说
    page.lines = aTime > 0 ? ['TA 用 ' + secs(aTime) + ' 秒找完了一半', '找完剩下的，两人一起过关'] : ['TA 喊你一起找这栋房子', '你找你那一半，TA 找 TA 的']
    // 朋友点分享卡进来不强制教程（别打断接力），没做过教程的给一句怎么操作
    if (!data.tutorialDone) page.lines.push('拖动看房子，两指放大，点物品收集')
    if (payload.ids && payload.ids.length) page.stickers = { label: '轮到你找的', ids: payload.ids, newIds: {} }
    page.buttons = [
      { id: 'go', label: '接着找', fill: 'pop' },
      { id: 'home', label: '先回首页', fill: 'paper' },
    ]
    return page
  }
  if (kind === 'vs-intro') {
    // 朋友点“考考朋友”/每日一房的分享卡进来：先说清楚谁、多快，再开始
    const play = replay
    const today = dayKey(new Date())
    page.tone = 'neutral'
    page.banner = '朋友来挑战'
    page.stars = 0
    page.time = rival ? '朋友用了 ' + secs(rival) + ' 秒' : '一起来找'
    if (play.phase === 'daily') {
      // 日期不是今天、或者难度和自己该玩的不一样，都只算练习（storage.recordDaily 同样这么判）
      let line = '今日难题 · 大家玩同一关'
      if (play.day && play.day !== today) line = dayLabel(play.day) + '的难题 · 不算进你今天的成绩'
      else if (play.clears != null && play.clears !== DAILY_CLEARS) line = '今天这栋 · TA 那档难度，不算进你的成绩'
      else if (play.expectedHouse && play.house !== play.expectedHouse) line = '和你今天的房子不同，只比这一次'
      page.lines = [rival ? '你能比 TA 更快吗？' : '看看你多久能找齐', line]
    } else {
      const label = isFree(play) ? roundName(play) : modeById(play.selectedMode).title + ' · ' + roundName(play)
      page.lines = ['你能比 TA 更快吗？', label + ' · 同一栋房子']
    }
    if (!data.tutorialDone) page.lines.push('拖动看房子，两指放大，点物品收集')
    page.buttons = [
      { id: 'go', label: '接受挑战', fill: 'pop' },
      { id: 'home', label: '先回首页', fill: 'paper' },
    ]
    return page
  }
  if (kind === 'relay-done') {
    const mine = payload.bTime || elapsed
    const theirs = payload.aTime || 0
    if (theirs > 0) {
      page.banner = '这关一起过了！'
      page.time = '合计 ' + secs(mine + theirs) + ' 秒'
      page.lines = ['你 ' + secs(mine) + ' 秒 + TA ' + secs(theirs) + ' 秒']
    } else {
      // TA 是关卡中途转发的，还没找完 TA 那一半：不写“一起过了”“TA 0.0 秒”和半截合计
      page.banner = '你那一半找完了'
      page.time = '用时 ' + secs(mine) + ' 秒'
      page.lines = ['TA 那一半还没找完', '发给 TA 看看，催 TA 一下']
    }
    page.stickers = foundRow()
    page.buttons = [
      { id: 'report', label: theirs > 0 ? '把结果发回给 TA' : '发给 TA 看看', fill: 'pop' },
      { id: 'next', label: '我也出一关', fill: 'paper' },
      { id: 'home', label: '首页', fill: 'paper' },
    ]
    return page
  }
  if (kind === 'relay-report') {
    const a = payload.aTime || 0
    const b = payload.bTime || 0
    page.stars = 0
    if (a <= 0) {
      // 自己是关卡中途转发的：朋友找完了 TA 那一半，自己这一半还没找
      page.banner = '朋友找完了！'
      page.time = '朋友用了 ' + secs(b) + ' 秒'
      page.lines = ['朋友那一半找完了', '你那一半还没找，去把这关一起过了吧']
      page.buttons = [
        { id: 'retry', label: '去找我那一半', fill: 'pop' },
        { id: 'home', label: '首页', fill: 'paper' },
      ]
      return page
    }
    page.banner = '我们一起过了！'
    page.time = '合计 ' + secs(a + b) + ' 秒'
    page.lines = ['你 ' + secs(a) + ' 秒 + 朋友 ' + secs(b) + ' 秒', '朋友把剩下的都找到了']
    page.buttons = [
      { id: 'next', label: '再出一关', fill: 'pop' },
      { id: 'home', label: '首页', fill: 'paper' },
    ]
    return page
  }
  if (kind === 'daily-done') {
    const t = last && last.daily ? last.time : elapsed
    const practice = !!(last && last.practice)
    // 往日的房子、朋友那档难度：练习局，不弹星星（弹了也不算数）
    if (practice) page.stars = 0
    page.banner = practice ? '这栋找完了！' : '今日难题完成！'
    page.time = (practice ? '用时 ' : '今天用时 ') + secs(t) + ' 秒'
    if (last && last.daily && !practice) {
      if (last.record) {
        page.hot = true
        page.record = '新的今日最好！快了 ' + secs(last.prevBest - last.time) + ' 秒'
      } else if (last.prevBest) {
        page.record = '今日最好 ' + secs(last.best) + ' 秒'
      }
      page.lines = [(last.streak > 1 ? '已经连续 ' + last.streak + ' 天' : '打卡第 1 天') + '，明天还有新的一栋']
    } else if (practice) {
      const reason = last.why === 'level' ? '朋友那档难度'
        : last.why === 'house' ? '和今天的房子不同' : dayLabel(last.day || replay.day || dayKey()) + '的房子'
      page.lines = [reason + '，不算进今天的成绩', '练习局不计星']
    } else {
      page.lines = ['明天还有新的一栋']
    }
    if (rival) page.vs = vsLine(t, rival)
    page.stickers = foundRow()
    const local = app.platform && app.platform.kind === 'ios'
    page.buttons = [
      { id: 'daily-share', label: rival ? '回敬一下' : local ? '邀请朋友' : '发群里挑战', fill: 'pop' },
      { id: 'rank', label: local ? '看记录' : '看排名', fill: 'paper' },
      { id: 'retry', label: '再来一次', fill: 'paper' },
      { id: 'home', label: '首页', fill: 'paper' },
    ]
    return page
  }
  if (kind === 'rush-done') {
    page.banner = '连找结束'
    page.time = '找到 ' + (payload.found || 0) + ' 个'
    page.lines = ['用时 ' + secs(elapsed) + ' 秒']
    page.buttons = [
      { id: 'next', label: '下一关', fill: 'pop' },
      { id: 'retry', label: '再来一次', fill: 'paper' },
      { id: 'home', label: '首页', fill: 'paper' },
    ]
    return page
  }
  // 普通过关
  const mineTime = last && last.time ? last.time : elapsed
  page.time = '用时 ' + secs(mineTime) + ' 秒'
  page.record = recordLine()
  // 朋友链接里比自己远的关不记星：结算页也不弹星星（纪录那行写“练习局不计星”）
  if (last && last.ahead) page.stars = 0
  page.stickers = foundRow()
  const free = isFree(replay)
  const completed = replay.phase === 'formal' && mode === 'checklist' && unlocked(data)
  const finale = completed && !free && last && last.first && last.level === LEVEL_COUNT - 1
  if (free) page.banner = roundName(replay)
  if (rival) page.vs = vsLine(mineTime, rival)

  const retry = { id: 'retry', label: '重玩', fill: 'paper' }
  const home = { id: 'home', label: '首页', fill: 'paper' }
  const vs = { id: 'vs', label: rival ? '回敬一下' : '考考朋友', fill: 'paper' }
  // 分享卡里的远期局只让玩家同局重试、回敬朋友，不提供跳过自己主线的入口。
  const practice = free && (!completed || replay.fromFriend || (last && last.ahead))
  if (practice || (rival && !finale)) {
    vs.fill = 'pop'
    page.buttons = [vs, retry, home]
    return page
  }
  const frontier = data.clearsBy[mode] || 0
  const onTrack = !last || last.level + 1 === frontier
  if (completed && !free) {
    if (finale) {
      page.banner = LEVEL_COUNT + ' 关全通关'
      page.lines = ['自由寻物已开启']
      page.milestone = true
    }
    page.buttons = [{ id: 'free', label: '自由寻物', fill: 'pop' }, retry, home, vs]
    return page
  }
  if (kind === 'win' && free && last && !last.practice && payload.souvenir) {
    addSouvenir(page, payload.souvenir)
  }
  const next = payload.nextTier || getTier(frontier)
  const label = free ? (onTrack ? '下一局' : '去第 ' + freeNumber(frontier) + ' 局')
    : (onTrack ? '下一关' : '去第 ' + (frontier + 1) + ' 关')
  page.nextGoal = nextLine(next, mode)
  page.footer = (free ? '下一局' : '下一关') + ' · ' + page.nextGoal
  page.buttons = [{ id: 'next', label: label, fill: 'pop' }]
  if (free) page.buttons.push({ id: 'free', label: '选房', fill: 'paper' })
  page.buttons.push(retry, home, vs)
  return page
}

// 只有自己的自由局走到这里。结算只展示本局回执，不再读写集章存档。
function addSouvenir(page, souvenir) {
  if (souvenir.status === 'missed') page.lines.push('按顺序找三样，重玩可集章')
  if (souvenir.status === 'error') page.lines.push('暂时无法确认盖章，请查看旅行册')
  if (souvenir.status !== 'new') return
  const house = A.HOUSES.find(h => h.id === souvenir.house)
  if (!house) return
  const total = A.HOUSES.length
  const count = souvenir.count
  let sub = '已放入旅行册'
  if (Number.isInteger(count) && count >= 1 && count <= total) {
    sub = count === total ? '六栋小屋都集齐啦！' : '已收集 ' + count + '/' + total
  }
  page.pops.push({
    kind: 'souvenir', head: '收到旅行纪念章', name: house.name, house: house.id,
    sub,
    badge: house.name + '纪念章',
  })
}

// 这局新解锁的成就（storage 放在 last.newAchievements）：合成一张弹卡，收起来变成卡片里的一个小胶囊
function addAchievements(page, last) {
  const list = ((last && last.newAchievements) || []).map(A.byId).filter(Boolean)
  if (!list.length) return
  const one = list.length === 1
  page.pops.push({
    kind: 'ach',
    head: one ? '解锁成就' : '解锁 ' + list.length + ' 个成就',
    name: list[0].name,
    list: list,
    badge: one ? '解锁成就「' + list[0].name + '」' : '解锁 ' + list.length + ' 个成就',
  })
}

// 高光时刻和吉祥物表情：印章（首通/新纪录）、新称号/新皮肤/成就弹卡、新进图鉴的贴纸
function story(app, payload, snapshot) {
  const data = snapshot || app.save.load()
  const replay = replayForResult(payload)
  const page = baseStory(app, Object.assign({}, payload, { replay: replay }), data)
  page.replay = replay
  if (page.tone === 'lose') {
    page.mood = 'sad'
    // 横幅已经写了“再来一次！”就换个说法，别重复
    page.cheer = page.banner === '再来一次！' ? '别灰心，你可以的！' : '再来一次，你可以的！'
    // 输了没有过关结算，但这局收进图鉴的东西可能凑满了成就
    addAchievements(page, data.last)
    page.badges = page.pops.map(function (p) { return p.badge })
    return page
  }
  if (page.tone !== 'win') return page
  page.mood = page.stars === 3 ? 'cheer' : 'happy'
  const last = WIN_KINDS[page.kind] ? data.last : null
  if (!last) return page
  if ((page.kind === 'win' || page.kind === 'relay-offer' || page.kind === 'daily-done') && !last.ahead && !last.practice) {
    if (last.record) page.stamp = { text: '新纪录', color: '#E2405A' }
    else if (last.first) page.stamp = { text: '首通', color: '#E0612A' }
  }
  if (last.newTitle) page.pops.push({ kind: 'title', head: '获得新称号', name: last.newTitle, badge: '获得新称号「' + last.newTitle + '」' })
  if (last.newSkin) page.pops.push({ kind: 'skin', head: '解锁新皮肤', name: last.newSkin, skinId: last.newSkinId, badge: '解锁新皮肤「' + last.newSkin + '」' })
  addAchievements(page, last)
  page.badges = page.pops.map(function (p) { return p.badge })
  page.newIds = uniq(last.newItems || [])
  return page
}

function createResultScene(app, payload) {
  const data = app.save.load()
  const page = story(app, payload, data)
  const replay = page.replay
  const next = page.buttons.some(function (b) { return b.id === 'next' }) ? nextOf(replay, data) : null
  const w0 = app.platform.width
  const h0 = app.platform.height
  const state = {
    t: 0,
    q: 0, // 高光时刻的时钟：平时跟 t 一起走，点掉弹卡时往前跳
    press: '',
    zones: [],
    starsShown: 0,
    confetti: page.tone === 'win' ? ui.makeConfetti(70, w0, h0) : null,
    shakeAt: -9, // 印章/弹卡砸下来时轻微震屏
    shakeAmp: 0,
    wowAt: -9, // 吉祥物惊喜一下
    arrived: 0, // 已经飞进图鉴的贴纸数
    bumpAt: -9, // 图鉴小书被贴纸撞一下
  }
  // 背景：刚玩完的那一帧房子，柔和地糊掉（拿不到就等第一帧画完再现画一帧全屋，见 houseBackdrop）
  let bg = ui.blurCopy(app.platform, room3d.snapshot(), Math.max(48, Math.round(w0 / 6)), w0)
  let bgTried = !!bg
  const STAR_AT = 0.5
  const STAR_GAP = 0.32
  const afterStars = STAR_AT + (page.stars ? page.stars * STAR_GAP + 0.1 : 0)
  const STICKER_AT = 0.55 // 贴纸和星星一起出来，卡片中间不留一大块空白

  // 高光时刻排成一串，一次一个：印章 → 贴纸飞进图鉴 → 新称号弹卡 → 新皮肤弹卡
  const FLY_EACH = 0.55
  const FLY_GAP = 0.12
  const flyIds = page.newIds.slice(0, 6)
  const events = []
  let cue = afterStars + 0.2
  if (page.stamp) {
    events.push({ kind: 'stamp', at: cue, land: cue + 0.2 })
    cue += 0.85
  }
  if (flyIds.length) {
    const dur = FLY_EACH + FLY_GAP * (flyIds.length - 1)
    events.push({ kind: 'fly', at: cue, end: cue + dur })
    cue += dur + 0.25
  }
  page.pops.forEach(function (pop, i) {
    // 成就有好几个：弹卡落地后徽章一个个盖下去（rowsAt 是每个落下的时刻），弹卡多停一会儿
    const many = pop.kind === 'ach' && pop.list.length > 1
    const rowsAt = []
    if (many) for (let r = 0; r < Math.min(ACH_ROWS, pop.list.length); r++) rowsAt.push(cue + 0.3 + r * ACH_GAP)
    const extra = many ? 0.1 + (rowsAt.length - 1) * ACH_GAP : 0
    events.push({ kind: 'pop', at: cue, land: cue + 0.22, leave: cue + 1.7 + extra, end: cue + 2.05 + extra, pop: pop, index: i, rowsAt: rowsAt, rung: 0 })
    cue += 2.15 + extra
  })
  const starTotal = data.stars || 0
  const stampEv = events.filter(function (e) { return e.kind === 'stamp' })[0] || null
  const flyEv = events.filter(function (e) { return e.kind === 'fly' })[0] || null
  // 绘制和输入共用弹卡的可见时间。退场时仍挡住按钮，但不能再跳回退场起点。
  function activePop() {
    for (let i = 0; i < events.length; i++) {
      const e = events[i]
      if (e.kind === 'pop' && state.q >= e.at && state.q < e.end) return e
    }
    return null
  }
  function skipPop(e) {
    if (state.q >= e.leave) return
    // 还没砸下来：先让它砸完（音效、震屏别丢），落地后停一小会儿就收
    if (state.q < e.land) e.hurry = true
    else state.q = e.leave
  }
  function shake(amp) {
    state.shakeAt = state.t
    state.shakeAmp = amp
  }

  // 系统转发与页内按钮共用同一张卡，日期、用时、房子都锁定在本局。
  function shareCard() {
    const elapsed = payload.elapsed || 0
    const t = secs(elapsed)
    if (page.kind === 'relay-offer') {
      return {
        query: shareQuery('relay', replay, { elapsed: elapsed }),
        title: '我用 ' + t + ' 秒找完了一半，' + (page.shareRest ? '剩下 ' + page.shareRest + ' 件交给你' : '剩下的交给你'),
      }
    }
    if (page.kind === 'relay-done') {
      const a = payload.aTime || 0
      const b = payload.bTime == null ? elapsed : payload.bTime
      return {
        kind: 'report',
        query: shareQuery('report', replay, { aTime: a, bTime: b }),
        title: a ? '剩下的我找完了！我们一起用了 ' + secs(a + b) + ' 秒' : '我用 ' + secs(b) + ' 秒找完了，轮到你啦！',
      }
    }
    if (page.kind === 'daily-done') {
      return dailyCard(replay, { time: data.last && data.last.daily ? data.last.time : elapsed })
    }
    if (page.score) return dailyCard(replay, page.score)
    if (page.kind === 'win') {
      return {
        query: shareQuery('vs', replay, { elapsed: elapsed }),
        title: replay.rival ? '我 ' + t + ' 秒就找完了，换你再来？' : '我 ' + t + ' 秒过了' + roundName(replay) + '，你来试试？',
      }
    }
    return null
  }
  const cardToShare = shareCard()
  if (cardToShare) app.platform.setShare(cardToShare)

  function act(id) {
    sfx(app.platform, 'tap')
    if (id === 'home') return app.openHome()
    if (id === 'free') return app.openFree()
    if (id === 'rank') return app.openDaily()
    if (id === 'go' || id === 'retry') return app.openPlay(replay)
    if (id === 'next') return app.openPlay(next)
    if (cardToShare) {
      app.platform.setShare(cardToShare)
      app.platform.share(cardToShare, app.toastMessage)
    }
  }

  // 冷启动从分享卡片直接进来（接力说明卡、回报页、挑战说明卡）：还没画过 3D，
  // 就用首页的镜头现画一帧全屋，糊掉当背景（只画这一次）
  function houseBackdrop(ctx, w, h) {
    bgTried = true
    try {
      if (!room3d.available(app.platform)) return
      room3d.paint(ctx, {
        platform: app.platform,
        board: { x: 0, y: 0, w: w, h: h },
        cam: aimHome(room3d.makeCamera(), w, h, 0),
        views: [],
        images: app.images,
        clock: 0,
        hintUid: null,
        maxDpr: 1,
        house: replay.house || '',
      })
      bg = ui.blurCopy(app.platform, room3d.snapshot(), Math.max(48, Math.round(w / 6)), w)
    } catch (err) {
      console.error(err)
    }
  }

  function drawBackground(ctx, w, h) {
    if (!bg && !bgTried && state.t > 0.05) houseBackdrop(ctx, w, h)
    if (bg) {
      ctx.save()
      ctx.imageSmoothingEnabled = true
      const k = 1.06 - 0.04 * clamp(state.t / 0.6, 0, 1)
      ctx.translate(w / 2, h / 2)
      ctx.scale(k, k)
      ctx.translate(-w / 2, -h / 2)
      ui.cover(ctx, bg, w, h)
      ctx.restore()
      ctx.fillStyle = page.tone === 'lose' ? 'rgba(34, 24, 30, 0.58)' : 'rgba(40, 26, 18, 0.46)'
      ctx.fillRect(0, 0, w, h)
    } else {
      draw.drawSky(ctx, w, h, replay.house ? houseById(replay.house).sky : null)
      ctx.fillStyle = page.tone === 'lose' ? 'rgba(34, 24, 30, 0.3)' : 'rgba(40, 26, 18, 0.12)'
      ctx.fillRect(0, 0, w, h)
    }
    // 过关时背后一圈慢慢转的光芒
    if (page.tone === 'win') {
      ctx.save()
      ctx.translate(w / 2, h * 0.32)
      ctx.rotate(state.t * 0.25)
      ctx.globalAlpha = 0.16 * clamp(state.t / 0.5, 0, 1)
      ctx.fillStyle = theme.butter
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(-h * 0.08, -h * 0.8)
        ctx.lineTo(h * 0.08, -h * 0.8)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }
  }

  // 横幅：一条丝带压在卡片上沿，两头折角
  function drawBanner(ctx, cx, cy, width, text) {
    const k = ui.outBack(clamp((state.t - 0.08) / 0.4, 0, 1))
    const color = page.tone === 'lose' ? '#FFD4BB' : (page.milestone ? '#FFDB65' : '#9FE8D3')
    const dark = page.tone === 'lose' ? '#DC7559' : (page.milestone ? '#D38529' : '#258778')
    const bh = 56
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(k, k)
    // 两头的尾巴
    ;[-1, 1].forEach(function (side) {
      ctx.beginPath()
      const x0 = side * (width / 2 - 14)
      const x1 = side * (width / 2 + 22)
      ctx.moveTo(x0, -bh / 2 + 10)
      ctx.lineTo(x1, -bh / 2 + 10)
      ctx.lineTo(x1 - side * 12, 4 + 10)
      ctx.lineTo(x1, bh / 2 + 10)
      ctx.lineTo(x0, bh / 2 + 10)
      ctx.closePath()
      ctx.fillStyle = dark
      ctx.fill()
    })
    draw.roundRect(ctx, -width / 2, -bh / 2 + 4, width, bh, 17)
    ctx.fillStyle = dark
    ctx.fill()
    draw.roundRect(ctx, -width / 2, -bh / 2, width, bh, 17)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
    draw.roundRect(ctx, -width / 2 + 14, -bh / 2 + 6, Math.min(70, width * 0.25), 5, 2.5)
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    draw.fitText(ctx, text, width - 28, 29, 800, 'serif')
    ctx.fillStyle = page.tone === 'lose' || page.milestone ? theme.ink : '#124E48'
    ctx.fillText(text, 0, 1)
    ctx.restore()
  }

  function drawStars(ctx, cx, y, size) {
    const n = 3
    const gap = size * 1.35
    for (let i = 0; i < n; i++) {
      const x = cx + (i - 1) * gap
      const yy = y + size / 2 + 8 + (i === 1 ? -8 : 0)
      const r = size / 2 * (i === 1 ? 1.15 : 1)
      ui.star5(ctx, x, yy, r, '#E6D5BE')
      if (i < page.stars) {
        const k = clamp((state.t - (STAR_AT + i * STAR_GAP)) / 0.35, 0, 1)
        if (k <= 0) continue
        const s = ui.outBack(k)
        ctx.save()
        ctx.translate(x, yy)
        ctx.rotate((1 - k) * -0.8)
        ctx.scale(s, s)
        ui.star5(ctx, 0, 0, r * 1.08, '#FFD343')
        ctx.restore()
        // 刚出来时冒一圈小光点
        if (k < 1) {
          ctx.save()
          ctx.globalAlpha = 1 - k
          ctx.fillStyle = theme.butter
          for (let j = 0; j < 8; j++) {
            const a = (Math.PI * 2 * j) / 8
            const d = r * (1.1 + k * 1.2)
            ctx.beginPath()
            ctx.arc(x + Math.cos(a) * d, yy + Math.sin(a) * d, 3, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }
      }
    }
  }

  // 贴纸圆的位置（画贴纸行、贴纸飞进图鉴都用）：[{ id, x, y, index }]，放不下的最后一格是“+N”
  function stickerSlots(row, x, y, inner, size, rowsInfo) {
    const ids = row.ids
    const per = rowsInfo.per
    const max = per * rowsInfo.rows
    const shown = ids.length > max ? ids.slice(0, max - 1) : ids
    const extra = ids.length - shown.length
    const all = extra > 0 ? shown.concat(['+']) : shown
    const out = []
    for (let r = 0; r < rowsInfo.rows; r++) {
      const list = all.slice(r * per, (r + 1) * per)
      const rowW = list.length * size + (list.length - 1) * 6
      list.forEach(function (id, i) {
        out.push({ id: id, x: x + (inner - rowW) / 2 + size / 2 + i * (size + 6), y: y + r * (size + 6) + size / 2, index: r * per + i, extra: extra })
      })
    }
    return out
  }

  // 一排贴纸圆：先画浅色空圆占位，贴纸再一个个弹进去（裁在圆里，宽贴纸不顶出圆框）；新进图鉴的右上角标“新”
  function drawStickerRow(ctx, row, x, y, inner, size, rowsInfo, startAt) {
    const fill = page.tone === 'lose' ? '#FFE3E7' : theme.white
    stickerSlots(row, x, y, inner, size, rowsInfo).forEach(function (slot) {
      const id = slot.id
      const index = slot.index
      const sx = slot.x
      const cy = slot.y
      const extra = slot.extra
      const k = clamp((state.t - startAt - index * 0.07) / 0.3, 0, 1)
      if (k < 1) {
        ctx.beginPath()
        ctx.arc(sx, cy, size / 2 - 1, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(58, 42, 34, 0.06)'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = 'rgba(58, 42, 34, 0.22)'
        ctx.stroke()
      }
      if (k > 0) {
        const s = ui.outBack(k)
        ctx.save()
        ctx.translate(sx, cy)
        ctx.scale(s, s)
        ctx.beginPath()
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
        if (id === '+') {
          ctx.fillStyle = theme.ink
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = theme.sans(Math.round(size * 0.36), 700)
          ctx.fillText('+' + extra, 0, 1)
        } else {
          ui.sticker(ctx, app.images && app.images[id], 0, 0, size * 0.8, size / 2 - 2.5)
        }
        ctx.beginPath()
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2)
        ctx.lineWidth = 1.5
        ctx.strokeStyle = page.tone === 'lose' ? '#E8AB9A' : '#A9DCCA'
        ctx.stroke()
        if (row.newIds[id]) {
          const bx = size * 0.36
          const by = -size * 0.36
          ctx.beginPath()
          ctx.arc(bx, by, 8.5, 0, Math.PI * 2)
          ctx.fillStyle = theme.teal
          ctx.fill()
          ctx.fillStyle = theme.white
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = theme.sans(10, 700)
          ctx.fillText('新', bx, by + 0.5)
        }
        ctx.restore()
      }
    })
  }

  // 图鉴小书（星星那排的右边）：贴纸飞进来时冒出来，撞一下、数字 +1
  function drawBook(ctx, bx, by) {
    if (!flyEv || state.q < flyEv.at - 0.1) return
    const k = ui.outBack(clamp((state.q - flyEv.at + 0.1) / 0.3, 0, 1))
    const tb = state.t - state.bumpAt
    const bump = tb >= 0 && tb < 0.4 ? Math.exp(-tb * 8) * Math.cos(tb * 22) * 0.25 : 0
    ctx.save()
    ctx.translate(bx, by)
    ctx.scale(k * (1 + bump), k * (1 + bump))
    if (!ui.menuArt(ctx, app.images, 'album', 0, -4, 39)) ui.bookIcon(ctx, 0, -4, 32)
    ctx.fillStyle = theme.inkSoft
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = theme.sans(11, 700)
    ctx.fillText('图鉴', 0, 22)
    if (state.arrived > 0) {
      const n = state.arrived >= flyIds.length ? page.newIds.length : state.arrived
      const label = '+' + n
      ctx.font = theme.sans(12, 700)
      const pw = Math.max(22, ctx.measureText(label).width + 12)
      draw.capsule(ctx, { x: 10, y: -24, w: pw, h: 20 }, theme.coral)
      ctx.fillStyle = theme.white
      ctx.textAlign = 'center'
      ctx.fillText(label, 10 + pw / 2, -13)
    }
    ctx.restore()
  }

  // 新进图鉴的贴纸一个个沿弧线飞进小书（从贴纸行里它自己的位置起飞；贴纸行被收掉了就从卡片中间起飞）
  function drawFlights(ctx, from, bx, by, size) {
    if (!flyEv || state.q < flyEv.at || state.q > flyEv.end + 0.05) return
    flyIds.forEach(function (id, i) {
      const u = (state.q - flyEv.at - i * FLY_GAP) / FLY_EACH
      if (u <= 0 || u >= 1) return
      const o = from(id)
      const e = u * u * (3 - 2 * u)
      const mx = (o.x + bx) / 2
      const my = Math.min(o.y, by) - 70
      const x = (1 - e) * (1 - e) * o.x + 2 * (1 - e) * e * mx + e * e * bx
      const y = (1 - e) * (1 - e) * o.y + 2 * (1 - e) * e * my + e * e * by
      const r = (size / 2) * (1 - 0.55 * e)
      // 后面拖一串小亮点
      ctx.save()
      ctx.fillStyle = theme.butter
      for (let j = 1; j <= 3; j++) {
        const ue = Math.max(0, u - j * 0.05)
        const ee = ue * ue * (3 - 2 * ue)
        ctx.globalAlpha = 0.7 - j * 0.18
        ctx.beginPath()
        ctx.arc((1 - ee) * (1 - ee) * o.x + 2 * (1 - ee) * ee * mx + ee * ee * bx, (1 - ee) * (1 - ee) * o.y + 2 * (1 - ee) * ee * my + ee * ee * by, 4 - j * 0.8, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = theme.white
      ctx.fill()
      ui.sticker(ctx, app.images && app.images[id], x, y, r * 1.6, r - 2)
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      draw.strokeInk(ctx, 2.2)
    })
  }

  // 奖牌（新称号弹卡用）
  function medal(ctx, x, y, r) {
    ctx.save()
    ctx.translate(x, y)
    ;[[-1, theme.coral], [1, theme.sky]].forEach(function (rb) {
      ctx.beginPath()
      ctx.moveTo(rb[0] * r * 0.2, r * 0.5)
      ctx.lineTo(rb[0] * r * 0.75, r * 1.45)
      ctx.lineTo(rb[0] * r * 0.45, r * 1.3)
      ctx.lineTo(rb[0] * r * 0.25, r * 1.55)
      ctx.lineTo(rb[0] * -r * 0.1, r * 0.6)
      ctx.closePath()
      ctx.fillStyle = rb[1]
      ctx.fill()
      draw.strokeInk(ctx, 2.5)
    })
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fillStyle = theme.butter
    ctx.fill()
    draw.strokeInk(ctx, 3.5)
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2)
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(210, 97, 26, 0.6)'
    ctx.stroke()
    ui.star5(ctx, 0, r * 0.04, r * 0.5, theme.amber)
    ctx.restore()
  }

  // 好几个成就的弹卡内容：一行一个（徽章 + 名字 + 说明），徽章像印章一样一个个砸下来，字随后淡入
  function drawAchRows(ctx, ev, pw, ph, q) {
    const list = ev.pop.list
    const r = 18
    const bx = -pw / 2 + 22 + r
    const tx = bx + r + 12
    const tw = pw / 2 - 18 - tx
    ev.rowsAt.forEach(function (at, i) {
      const a = list[i]
      const ry = -ph / 2 + 48 + i * 52
      const u = clamp((q - (at - 0.18)) / 0.18, 0, 1)
      if (u <= 0) return
      const s = 1 + Math.pow(1 - u, 2) * 1.8
      ctx.save()
      ctx.globalAlpha *= Math.min(1, u * 2.5)
      ctx.translate(bx, ry)
      ctx.rotate((1 - u) * -0.3)
      ctx.scale(s, s)
      drawBadge(ctx, a, 0, 0, r, true)
      ctx.restore()
      ui.burst(ctx, bx, ry, (q - at) / 0.5, 20)
      const k = clamp((q - at) / 0.2, 0, 1)
      if (k <= 0) return
      ctx.save()
      ctx.globalAlpha *= k
      ctx.translate((1 - k) * 10, 0)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = theme.ink
      ui.fitFont(ctx, a.name, tw, 17, 12, 800)
      ctx.fillText(a.name, tx, ry - 9)
      ctx.fillStyle = theme.inkSoft
      ui.fitFont(ctx, a.desc, tw, 12, 10, 700)
      ctx.fillText(a.desc, tx, ry + 11)
      ctx.restore()
    })
    const more = list.length - ev.rowsAt.length
    const last = ev.rowsAt[ev.rowsAt.length - 1]
    if (more > 0 && q >= last) {
      ctx.save()
      ctx.globalAlpha *= clamp((q - last) / 0.25, 0, 1)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = theme.inkSoft
      const text = '还有 ' + more + ' 个，去首页「成就」里看看'
      ui.fitFont(ctx, text, pw - 32, 13, 10, 700)
      ctx.fillText(text, 0, ph / 2 - 24)
      ctx.restore()
    }
  }

  // 旅行纪念章：奶油色邮票纸和烫金虚线，微缩小屋保持原图比例。
  function drawSouvenir(ctx, pop, pw, ph, burst) {
    if (ctx.setLineDash) {
      ctx.save()
      ctx.setLineDash([4, 6])
      ctx.lineCap = 'round'
      ctx.lineWidth = 1.6
      ctx.strokeStyle = '#D6A457'
      draw.roundRect(ctx, -pw / 2 + 11, -ph / 2 + 11, pw - 22, ph - 22, 17)
      ctx.stroke()
      ctx.restore()
    }
    const cy = -39
    if (!ui.menuArt(ctx, app.images, 'stamp-' + pop.house, 0, cy, 132) &&
        !ui.menuArt(ctx, app.images, 'compass', 0, cy, 112)) {
      icon(ctx, 'compass', 0, cy, 88, theme.teal, 2)
    }
    icon(ctx, 'sparkles', -84, cy - 24, 25, '#D69323', 2.3)
    icon(ctx, 'sparkles', 82, cy + 22, 19, '#D69323', 2.3)
    ui.burst(ctx, 0, cy, burst, 66)
    draw.capsule(ctx, { x: -88, y: -ph / 2 - 19, w: 176, h: 38 }, theme.mint, pop.head, 18)
    ui.label(ctx, pop.name, 0, 55, pw - 48, 27, theme.ink, 'center', 800)
    ui.label(ctx, pop.sub, 0, 92, pw - 48, 17, theme.teal)
  }

  // 高光弹卡：砸到屏幕中间（震一下、冒灰尘和小星星），停一会儿，再缩回卡片里它那个小胶囊的位置
  function drawPop(ctx, ev, w, h, toX, toY) {
    const q = state.q
    const u = q - ev.at
    const appear = ui.outBack(clamp(u / 0.3, 0, 1))
    const lk = clamp((q - ev.leave) / (ev.end - ev.leave), 0, 1)
    const leave = lk * lk
    ctx.save()
    ctx.fillStyle = 'rgba(40, 26, 18, ' + (0.45 * Math.min(1, u / 0.2) * (1 - leave)).toFixed(3) + ')'
    ctx.fillRect(0, 0, w, h)
    const pop = ev.pop
    const pw = Math.min(w - 64, 300)
    const many = pop.kind === 'ach' && pop.list.length > 1
    const ph = many ? 48 + ev.rowsAt.length * 52 + (pop.list.length > ACH_ROWS ? 22 : 0) + 14
      : pop.kind === 'souvenir' ? 268 : 236
    const x = w / 2 + (toX - w / 2) * leave
    const safe = app.platform.safe
    const center = (h + (safe.top || 0) - (safe.bottom || 0)) / 2
    const y = center + (toY - center) * leave
    const k = (0.4 + 0.6 * appear) * (1 - 0.8 * leave)
    ctx.translate(x, y)
    ctx.scale(k, k)
    ctx.globalAlpha = Math.min(1, u / 0.1) * (1 - leave * 0.6)
    // 背后一圈转着的光
    ctx.save()
    ctx.rotate(state.t * 0.6)
    ctx.fillStyle = 'rgba(255, 229, 106, 0.55)'
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-24, -pw * 0.78)
      ctx.lineTo(24, -pw * 0.78)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    draw.card(ctx, -pw / 2, -ph / 2, pw, ph, 26, theme.paper)
    if (pop.kind === 'souvenir') {
      drawSouvenir(ctx, pop, pw, ph, (q - ev.land) / 0.6)
      ctx.restore()
      return
    }
    const iconY = -ph / 2 + 74
    const headFill = pop.kind === 'skin' ? '#C8F6D8' : (pop.kind === 'ach' ? ACH_FILL : theme.butter)
    if (many) {
      drawAchRows(ctx, ev, pw, ph, q)
      ctx.font = theme.sans(14, 700)
      const mw = ctx.measureText(pop.head).width + 32
      draw.capsule(ctx, { x: -mw / 2, y: -ph / 2 - 15, w: mw, h: 30 }, headFill, pop.head, 14)
      ctx.restore()
      return
    }
    if (pop.kind === 'ach') {
      drawBadge(ctx, pop.list[0], 0, iconY - 6, 36, true)
    } else if (pop.kind === 'skin') {
      const skin = skinById(pop.skinId)
      const lid = 0.3 * Math.max(0, Math.sin(clamp((u - 0.2) / 0.6, 0, 1) * Math.PI))
      ui.skinCrate(ctx, skin, 0, iconY + 36, 66, { image: app.images && app.images[SKIN_ICON[skin.id]], open: lid })
    } else {
      medal(ctx, 0, iconY - 8, 32)
    }
    ui.burst(ctx, 0, iconY, (q - ev.land) / 0.6, 52)
    // 顶上的小丝带
    ctx.font = theme.sans(14, 700)
    const hw = ctx.measureText(pop.head).width + 32
    draw.capsule(ctx, { x: -hw / 2, y: -ph / 2 - 15, w: hw, h: 30 }, headFill, pop.head, 14)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.ink
    draw.fitText(ctx, pop.name, pw - 40, 28, 700, 'serif')
    ctx.fillText(pop.name, 0, ph / 2 - 66)
    ctx.fillStyle = theme.inkSoft
    const sub = pop.kind === 'skin' ? '去「关卡」页就能换上它' : (pop.kind === 'ach' ? pop.list[0].desc : '总星数 ' + starTotal + ' 颗，继续加油！')
    ui.fitFont(ctx, sub, pw - 40, 13, 10, 700)
    ctx.fillText(sub, 0, ph / 2 - 32)
    ctx.restore()
  }

  // 吉祥物：平时按 page.mood，印章/弹卡砸下来那一下变成惊喜脸；欢呼时一蹦一蹦
  function drawMascot(ctx, x, y, s) {
    const k = ui.outBack(clamp((state.t - 0.3) / 0.35, 0, 1))
    if (k <= 0) return
    const wow = state.t - state.wowAt < 0.9
    const mood = wow ? 'wow' : page.mood
    const hop = mood === 'cheer' ? Math.abs(Math.sin(state.t * 5)) * 4 : Math.sin(state.t * 2.4) * 1.5
    ctx.save()
    ctx.translate(x, y - hop)
    ctx.scale(k, k)
    if (page.cheer || !ui.menuArt(ctx, app.images, 'scout', 0, 0, s * 2.54)) ui.mascot(ctx, 0, 0, s, mood)
    ctx.restore()
  }

  // 输了：难过的吉祥物 + 打气的气泡
  function drawCheer(ctx, cx, y) {
    const s = 19
    ctx.font = theme.sans(15, 700)
    const tw = ctx.measureText(page.cheer).width + 28
    const groupW = s * 2.8 + 12 + tw
    const mx = cx - groupW / 2 + s * 1.2
    drawMascot(ctx, mx, y + 25, s)
    const k = ui.outBack(clamp((state.t - 0.6) / 0.35, 0, 1))
    if (k <= 0) return
    const bx = cx - groupW / 2 + s * 2.8 + 12
    ctx.save()
    ctx.translate(bx, y + 25)
    ctx.scale(k, k)
    ctx.beginPath()
    ctx.moveTo(2, -6)
    ctx.lineTo(-9, 2)
    ctx.lineTo(2, 6)
    ctx.closePath()
    ctx.fillStyle = '#D4F4E6'
    ctx.fill()
    draw.roundRect(ctx, 0, -18, tw, 36, 18)
    ctx.fill()
    ctx.fillStyle = theme.ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(page.cheer, tw / 2, 1)
    ctx.restore()
  }

  // 弹出来的一行小胶囊（新称号、比快慢）：t0 秒开始回弹放大（now 不给就按 state.t）
  function popPill(ctx, cx, y, text, fill, color, t0, maxW, now) {
    const k = clamp(((now == null ? state.t : now) - t0) / 0.35, 0, 1)
    if (k <= 0) return
    const s = ui.outBack(k)
    ctx.save()
    ctx.translate(cx, y + 16)
    ctx.scale(s, s)
    ui.fitFont(ctx, text, maxW - 36, 15, 11, 700)
    const pw = Math.min(maxW, ctx.measureText(text).width + 36)
    draw.capsule(ctx, { x: -pw / 2, y: -15, w: pw, h: 30 }, fill)
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 0, 1)
    ctx.restore()
  }

  return {
    update: function (dt) {
      const step = dt || 0
      const q0 = state.q
      state.t += step
      state.q += step
      // 结算页后面提前准备下一关：房子一帧建一步、物品模型一帧搭几件。点“下一关”或回首页时就都是现成的
      // （背景是进来时拍的一张糊图，3D 这会儿闲着）
      if (state.t > 1.6 && app.prepStep) {
        if (!state.prepared) {
          state.prepared = true
          app.prepareNext(next)
        } else app.prepStep(true)
      }
      // 高光时刻：落地那一下出声、震动、震屏、吉祥物惊喜
      events.forEach(function (e) {
        if (e.kind === 'pop' && q0 < e.at && state.q >= e.at) state.press = ''
        if (e.kind === 'stamp' && q0 < e.land && state.q >= e.land) {
          sfx(app.platform, 'bonus')
          if (app.platform.vibrate) app.platform.vibrate('medium')
          shake(5)
          state.wowAt = state.t
        }
        if (e.kind === 'pop' && q0 < e.land && state.q >= e.land) {
          sfx(app.platform, 'win')
          if (app.platform.vibrate) app.platform.vibrate('success')
          shake(7)
          state.wowAt = state.t
        }
        if (e.kind === 'pop' && e.hurry && state.q >= e.land + 0.35 && state.q < e.leave) state.q = e.leave
        // 成就徽章一个个盖下去：每个一声、轻震（点掉弹卡跳过去的就不响了）
        while (e.kind === 'pop' && e.rung < e.rowsAt.length && state.q >= e.rowsAt[e.rung]) {
          if (state.q < e.leave) {
            sfx(app.platform, 'bonus')
            if (app.platform.vibrate) app.platform.vibrate('light')
            shake(3)
            state.wowAt = state.t
          }
          e.rung += 1
        }
        if (e.kind === 'pop' && q0 < e.end && state.q >= e.end) sfx(app.platform, HAS_STAR ? 'star' : 'ok')
        if (e.kind === 'fly') {
          for (let i = state.arrived; i < flyIds.length; i++) {
            if (state.q < e.at + i * FLY_GAP + FLY_EACH) break
            state.arrived = i + 1
            state.bumpAt = state.t
            sfx(app.platform, 'ok')
            if (app.platform.vibrate) app.platform.vibrate('light')
          }
        }
      })
      // 星星按顺序弹出，每颗一声
      while (state.starsShown < page.stars && state.t >= STAR_AT + state.starsShown * STAR_GAP) {
        const i = state.starsShown
        sfx(app.platform, HAS_STAR ? 'star' : (i === 2 ? 'bonus' : 'ok'))
        if (app.platform.vibrate) app.platform.vibrate(i === 2 ? 'medium' : 'light')
        state.starsShown += 1
      }
      if (state.confetti) ui.stepConfetti(state.confetti, step, app.platform.width, app.platform.height, state.t < 2.6)
    },
    draw: function (ctx) {
      const w = app.platform.width
      const h = app.platform.height
      drawBackground(ctx, w, h)
      // 彩纸在卡片后面飘，不挡字和按钮
      if (state.confetti) ui.drawConfetti(ctx, state.confetti)
      const safe = app.platform.safe
      const layoutKey = [w, h, safe.top, safe.bottom, safe.left, safe.right].join('/')
      if (state.layoutKey !== layoutKey) {
        ctx.save()
        ctx.font = theme.sans(15, 700)
        state.layout = layoutResult(w, h, safe, page, ctx.measureText(page.footer).width)
        state.layoutKey = layoutKey
        ctx.restore()
      }
      const L = state.layout
      const card = L.card
      const P = L.parts
      const enter = 1 - Math.pow(1 - clamp(state.t / 0.35, 0, 1), 3)
      const ts = state.t - state.shakeAt
      const shakeX = ts >= 0 && ts < 0.4 ? state.shakeAmp * Math.exp(-ts * 10) * Math.sin(ts * 70) : 0
      ctx.save()
      ctx.translate(shakeX, shakeX * 0.4)
      ctx.save()
      ctx.globalAlpha = enter
      ctx.translate(0, (1 - enter) * 30)
      draw.card(ctx, card.x, card.y, card.w, card.h, 26, theme.paper)
      const cx = card.x + card.w / 2
      const x0 = cx - L.inner / 2
      const side = L.inner / 2
      let bookAt = null
      if (P.stars != null) {
        const size = L.opt.star
        drawStars(ctx, cx, card.y + P.stars, size)
        const room = side - size * 1.95
        const my = card.y + P.stars + size / 2 + 6
        drawMascot(ctx, x0 + room / 2, my, Math.min(22, room * 0.34))
        bookAt = { x: cx + side - room / 2 - 4, y: my }
        if (!flyEv) ui.menuArt(ctx, app.images, 'compass', bookAt.x, my, Math.min(room, 54))
      }
      if (P.art != null) {
        const size = L.opt.art
        const my = card.y + P.art + size / 2
        if (!ui.menuArt(ctx, app.images, 'scout', cx, my, size)) drawMascot(ctx, cx, my, size * 0.36)
        bookAt = { x: cx + size / 2 + 38, y: my }
      }
      // 计时和印章作为一组排版。四位数用时和“新纪录”同时出现也要留足空隙。
      let stampX = 0
      if (P.time != null) {
        const reserve = stampEv ? (page.stamp.text === '首通' ? 76 : 94) : 0
        const move = stampEv ? clamp((state.q - stampEv.at + 0.16) / 0.22, 0, 1) : 0
        const timeX = cx - reserve / 2 * move * move * (3 - 2 * move)
        const timeY = card.y + P.time + 20
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = page.tone === 'lose' ? '#9F4138' : theme.ink
        ui.fitFont(ctx, page.time, L.inner - reserve, 25, 15, 800)
        ctx.fillText(page.time, timeX, timeY)
        stampX = cx + ctx.measureText(page.time).width / 2 + 5
      }
      if (P.cheer != null) drawCheer(ctx, cx, card.y + P.cheer)
      if (P.record != null && state.t > afterStars) {
        const k = ui.outBack(clamp((state.t - afterStars) / 0.35, 0, 1))
        ctx.save()
        ctx.translate(cx, card.y + P.record + 10)
        ctx.scale(k, k)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = page.hot ? '#B54428' : theme.teal
        ui.fitFont(ctx, page.record, L.inner, 16, 12, 700)
        ctx.fillText(page.record, 0, 0)
        ctx.restore()
      }
      if (P.badges != null) {
        events.forEach(function (e) {
          if (e.kind !== 'pop') return
          const fill = e.pop.kind === 'skin' ? '#C8F6D8' : (e.pop.kind === 'ach' ? ACH_FILL : theme.butter)
          popPill(ctx, cx, card.y + P.badges + e.index * (32 + L.opt.gap), page.badges[e.index], fill, theme.ink, e.end - 0.05, L.inner, state.q)
        })
      }
      if (P.vs != null) {
        popPill(ctx, cx, card.y + P.vs, page.vs.text, page.vs.win ? '#D7F5E2' : '#FFE3E7', page.vs.win ? '#1F7A47' : '#B8304A', afterStars + 0.1, L.inner)
      }
      if (P.lines != null) {
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        page.lines.forEach(function (line, i) {
          ctx.fillStyle = page.milestone ? theme.teal : (i === 0 ? theme.ink : theme.inkSoft)
          ui.fitFont(ctx, line, L.inner, page.milestone ? 21 : 16, 12, 700)
          ctx.fillText(line, cx, card.y + P.lines + 12 + i * 24)
        })
      }
      if (P.stickers != null) {
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = page.tone === 'lose' ? '#C63A50' : theme.inkSoft
        ui.fitFont(ctx, page.stickers.label, L.inner, 15, 13, 700)
        ctx.fillText(page.stickers.label, cx, card.y + P.stickers + 8)
        drawStickerRow(ctx, page.stickers, x0, card.y + P.stickers + 24, L.inner, L.opt.sticker, P.stickerRows, STICKER_AT)
      }
      if (P.footer != null) {
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = theme.teal
        L.footer.forEach(function (line, i) {
          ui.fitFont(ctx, line, L.inner, 15, 12, 700)
          ctx.fillText(line, cx, card.y + P.footer + 10 + i * 21)
        })
      }
      L.buttons.forEach(function (box, i) {
        const item = page.buttons[i]
        draw.button(ctx, box, item.label, { fill: item.fill, pressed: state.press === item.id })
      })
      state.zones = L.buttons
      // 印章：砸在用时右边，带一圈灰尘小星星
      if (stampEv && P.time != null && state.q >= stampEv.at) {
        const sx = stampX
        const sy = card.y + P.time + 18
        ui.stamp(ctx, sx, sy, page.stamp.text, page.stamp.color, (state.q - stampEv.at) / (stampEv.land - stampEv.at), -0.22)
        ui.burst(ctx, sx, sy, (state.q - stampEv.land) / 0.55, 30)
      }
      // 图鉴小书和飞进去的贴纸（贴纸行里的位置算好给飞行起点用）
      if (flyEv) {
        const book = bookAt || { x: card.x + card.w - 40, y: card.y + 56 }
        let slots = null
        if (P.stickers != null) slots = stickerSlots(page.stickers, x0, card.y + P.stickers + 24, L.inner, L.opt.sticker, P.stickerRows)
        drawBook(ctx, book.x, book.y)
        drawFlights(ctx, function (id) {
          const hit = slots && slots.filter(function (sl) { return sl.id === id })[0]
          return hit || { x: cx, y: card.y + card.h / 2 }
        }, book.x, book.y - 4, L.opt.sticker)
      }
      // 横幅最后画，压在卡片上沿
      ctx.font = theme.serif(29, 800)
      const bw = Math.min(card.w - 44, Math.max(card.w * 0.59, ctx.measureText(page.banner).width + 56))
      drawBanner(ctx, cx, card.y + 4, bw, page.banner)
      ctx.restore()
      // 弹卡盖在最上面（缩回去时落到卡片里的小胶囊上）
      const e = activePop()
      if (e) {
        const ty = P.badges != null ? card.y + P.badges + e.index * (32 + L.opt.gap) + 16 + (1 - enter) * 30 : h * 0.44
        drawPop(ctx, e, w, h, cx, ty)
      }
      ctx.restore()
    },
    pointer: function (e) {
      const zones = state.zones || []
      // 弹卡盖着的时候：点一下收起它（不点到下面的按钮）
      const pop = activePop()
      if (pop) {
        state.press = ''
        if (e.type === 'up') skipPop(pop)
        return
      }
      if (e.type === 'down') {
        state.press = ''
        for (let i = 0; i < zones.length; i++) {
          if (draw.hit(e.x, e.y, zones[i])) state.press = zones[i].id
        }
        return
      }
      if (e.type !== 'up') return
      const was = state.press
      state.press = ''
      for (let i = 0; i < zones.length; i++) {
        if (zones[i].id === was && draw.hit(e.x, e.y, zones[i])) act(was)
      }
    },
    key: function (key) {
      const pop = activePop()
      if (pop) {
        skipPop(pop)
        return
      }
      if (key === 'Escape') app.openHome()
      if (key === 'Enter' && page.buttons[0]) act(page.buttons[0].id)
    },
    destroy: function () {},
  }
}

module.exports = { createResultScene, story }
