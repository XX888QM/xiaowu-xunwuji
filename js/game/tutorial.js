// 新手教程的步骤（纯逻辑，不画图；play.js 照 view() 的结果画遮罩、手指和气泡）。
// welcome 欢迎卡 → shelf 认识收纳盒 → point 手指指着第一个 → again 自己再找一个 → last 隔壁的最后一个
// → finale 照常的过关庆祝 → done “教程完成！”卡。每找到一个先夸一句（praise），过一会儿进下一步；
// 顺序被打乱（比如先滑到隔壁把那个找到了）也照样往下走。
const PRAISE = 1.9 // 夸一句停多久（语音“收进盒子啦！”要 1.6 秒，别被下一句打断）
const AGAIN_FLASH = 5 // “再找一个”这么久没找到，在它附近闪一圈
const LENS_AFTER = 10 // 最后一个这么久没找到，高亮放大镜
const MISS_SHOW = 1.6 // 第一步点到别处，气泡换成提醒多久

const TEXT = {
  welcomeTitle: '欢迎来到小屋寻物记！',
  welcome: '屋里乱放了好多东西，我们先练一下',
  start: '开始练习',
  skip: '跳过教程',
  shelf: '上面是收纳盒，要找的东西印在盒子上',
  shelfTip: '点任意处继续',
  point: '在房子里找到它，点一下！',
  pointMiss: '不是那里哦，点手指指着的那个',
  praise1: '收进盒子啦！',
  praise2: '真棒！',
  again: '再找一个',
  last: '最后一个在隔壁，用手指拖动屏幕看看',
  lastNear: '还剩最后一个，找找看',
  zoom: '两指捏合能放大，左下角“全屋”看整栋房子',
  lens: '找不到就点放大镜，看一眼就知道在哪',
  lensUsed: '在橙色圈里，点它！',
  doneTitle: '教程完成！',
  done: '学会啦！正式关不限时，点错越少、不用提示，星星越多',
  home: '回首页',
}

// info = level.tutorial：{ firstUids: [开局看得见的两个], lastUid: 隔壁那个 }
function createTutorial(info) {
  return {
    step: 'welcome',
    t: 0,
    after: '',
    praise: '',
    missAt: -9,
    dragged: false,
    hinted: false,
    firstUids: (info && info.firstUids ? info.firstUids : []).slice(),
    lastUid: info ? info.lastUid : '',
    found: [],
  }
}

function go(tut, step) {
  tut.step = step
  tut.t = 0
}

// 欢迎卡点“开始练习”、收纳盒那一步点任意处：进下一步
function advance(tut) {
  if (tut.step === 'welcome') go(tut, 'shelf')
  else if (tut.step === 'shelf') go(tut, 'point')
}

function tick(tut, dt) {
  tut.t += dt
  if (tut.step === 'praise' && tut.t >= PRAISE) go(tut, tut.after)
}

// 找到一个；left = 还剩几个没找到
function found(tut, uid, left) {
  if (tut.found.indexOf(uid) < 0) tut.found.push(uid)
  if (left <= 0) {
    go(tut, 'finale')
    return
  }
  tut.praise = tut.found.length === 1 ? TEXT.praise1 : TEXT.praise2
  tut.after = left >= 2 ? 'again' : 'last'
  go(tut, 'praise')
}

// 过关庆祝放完：出“教程完成！”卡
function finish(tut) {
  go(tut, 'done')
}

// 第一步点到了别处（不扣什么，气泡轻轻提醒一下）
function missed(tut) {
  if (tut.step === 'point') tut.missAt = tut.t
}

function dragged(tut) {
  if (tut.step === 'last') tut.dragged = true
}

function hinted(tut) {
  if (tut.step === 'last') tut.hinted = true
}

// 这一步该指着哪个（left = 还没找到的 uid）：先是开局就看得见的两个，最后是隔壁那个
function target(tut, left) {
  for (let i = 0; i < tut.firstUids.length; i++) {
    if (left.indexOf(tut.firstUids[i]) >= 0) return tut.firstUids[i]
  }
  if (left.indexOf(tut.lastUid) >= 0) return tut.lastUid
  return left[0] || null
}

// 这一步画什么：mask 遮罩的洞对准谁（shelf 收纳盒 / target 目标 / lens 放大镜）；finger 手指（tap 点 / drag 拖）；
// bubble 气泡文字，at 气泡指着哪（shelf / target / top / all / lens）；flash 在目标附近闪圈；ring 圈出“全屋”按钮。
// welcome / finale / done 返回空：卡片和庆祝由 play.js 自己画。
function view(tut, left) {
  const s = tut.step
  if (s === 'shelf') return { mask: 'shelf', bubble: TEXT.shelf, sub: TEXT.shelfTip, at: 'shelf' }
  if (s === 'point') return { mask: 'target', finger: 'tap', bubble: tut.t - tut.missAt < MISS_SHOW ? TEXT.pointMiss : TEXT.point, at: 'target' }
  if (s === 'praise') return { bubble: tut.praise, at: 'shelf' }
  if (s === 'again') return { bubble: TEXT.again, at: 'top', flash: tut.t >= AGAIN_FLASH }
  if (s === 'last') {
    if (tut.hinted) return { bubble: TEXT.lensUsed, at: 'top' }
    if (tut.t >= LENS_AFTER) return { mask: 'lens', bubble: TEXT.lens, at: 'lens' }
    if (target(tut, left) !== tut.lastUid) return { bubble: TEXT.lastNear, at: 'top' }
    if (tut.dragged) return { bubble: TEXT.zoom, at: 'all', ring: 'all' }
    return { finger: 'drag', bubble: TEXT.last, at: 'top' }
  }
  return {}
}

// 要不要先进教程：存档里没标记过就要（老存档没有这个字段，也算没做过）
function needed(data) {
  return !(data && data.tutorialDone)
}

// 教程收尾：找到的东西照常进图鉴，标记教程（连同老的热身）做过了；不加关数、不记星星
function settle(save, foundIds) {
  if (save.collect) save.collect(foundIds || [])
  save.markTutorial()
}

// 跳过，或点完成卡上的按钮：重玩的回首页；第一次的直接进所选玩法的下一关（新玩家就是第 1 关）。
// begin 第二个参数 true = 别再查教程（万一存档写不进去，也不会又绕回教程）
function leave(app, opts) {
  // 完成卡出现前已处理图鉴和教程标记，只有中途跳过才要在这里补存。
  if (!opts.settled) settle(app.save, opts.foundIds)
  if (opts.review) app.openHome()
  else app.begin(opts.mode || 'checklist', true)
}

module.exports = {
  TEXT, PRAISE, AGAIN_FLASH, LENS_AFTER,
  createTutorial, advance, tick, found, finish, missed, dragged, hinted, target, view, needed, settle, leave,
}
