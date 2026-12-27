const theme = require('../theme')
const draw = require('../draw')
const ui = require('../ui-meta')
const { icon } = require('../icons')
const { sfx } = require('../content')

// 适龄提示 / 隐私说明 / 关于：上架要求的三页说明。
// 设置页里点开（覆盖在设置页上），启动页的“8+”角标也能点开；其他场景用 app.openLegal(id)。

// 上传代码时填的版本号；正式版里优先用微信给的真实版本号（体验版/开发版拿不到就用这个）。
const VERSION = '1.3.1'
const DEVELOPER = '陕西云鑫实业有限公司'
const ADVICE = [
  '抵制不良游戏，拒绝盗版游戏。',
  '注意自我保护，谨防受骗上当。',
  '适度游戏益脑，沉迷游戏伤身。',
  '合理安排时间，享受健康生活。',
]

function appVersion() {
  if (typeof window !== 'undefined' && window.houseIOS) return window.houseIOS.version
  try {
    if (typeof wx !== 'undefined' && wx.getAccountInfoSync) {
      const info = wx.getAccountInfoSync()
      const v = info && info.miniProgram && info.miniProgram.version
      if (v) return v
    }
  } catch (err) {}
  return VERSION
}

// 每页：标题 + 若干段（head 小标题，body 正文，'\n' 强制换行）
const PAGES = {
  age: {
    title: '适龄提示',
    icon: 'age',
    blocks: [
      { head: '适合 8 岁以上', body: '本游戏适合 8 周岁及以上的玩家。8 岁以下的小朋友请在家长陪同下玩。' },
      { head: '玩什么', body: '在 3D 卡通小屋里滑动、放大，找出清单上的物品。正式关不限时，点错次数有限，考验观察力和耐心。过关拿到的星星可以用来布置自己的小屋。还能和朋友双人接力：你找一半，发给朋友找另一半。' },
      { head: '内容', body: '画面是卡通风格，没有暴力、血腥、恐怖内容。' },
      { head: '没有付费', body: '游戏里没有任何付费内容，不能充值、购买或抽奖。布置小屋用的是过关拿到的星星，不用花钱。' },
      { head: '没有聊天', body: '游戏里不能聊天，也不能加陌生人。分享给朋友是通过微信完成的。' },
      { head: '注意休息', body: '每玩一会儿就让眼睛休息一下，合理安排游戏时间。' },
    ],
  },
  privacy: {
    title: '隐私说明',
    icon: 'lock',
    blocks: [
      { head: '一句话', body: '我们自己不收集你的个人信息。只有你主动打开“好友排名”，才会用到微信好友关系。' },
      { head: '不用登录', body: '游戏不需要登录，不读取你的手机号、位置、通讯录和相册，也不使用麦克风和摄像头。' },
      { head: '好友排名', body: '在“今日难题”里点“看好友排名”并同意后，你当天的日期和最快用时会存到微信，同样在玩的微信好友能在排名里看到你的头像、昵称和用时。这些头像和昵称由微信直接显示，我们拿不到，也不保存。不打开不影响玩游戏。打开以后，可以在右上角“···”的设置里关掉，之后不再更新成绩。' },
      { head: '只存在你手机上', body: '游戏进度（过到第几关、最好用时、收集到的物品）和设置（音乐、音效、震动、画质）只保存在这台手机的微信本地缓存里。除了上面说的好友排名，都不会上传。删除这个小游戏或清理微信缓存后，这些记录会一起清掉。' },
      { head: '分享', body: '只有你自己点分享时，微信才会把卡片发给你选的朋友或朋友圈。卡片里只带游戏标题、图片和关卡编号、用时这类游戏数据，方便朋友接着玩；你发给了谁，我们看不到。' },
      { head: '不联网收集', body: '游戏没有自己的服务器，没有接入广告和统计工具。为了把画面排好，会在本机读取屏幕尺寸；为了震动反馈，会调用手机震动。这些都不会传出去。' },
      { head: '联系我们', body: '开发者：' + DEVELOPER + '\n有问题可以点右上角“···”里的“反馈与投诉”告诉我们。' },
    ],
  },
  about: {
    title: '关于',
    icon: 'house',
    blocks: [
      { head: '游戏名', body: '小屋寻物记' },
      { head: '版本', body: '' },
      { head: '开发者', body: DEVELOPER },
      { head: '简介', body: '在一栋 3D 卡通大房子里找东西的休闲小游戏。' },
      { head: '健康游戏忠告', body: ADVICE.join('\n') },
    ],
  },
}

// 适龄角标：绿色圆角牌子，大字“8+”，下面一行“适龄提示”。(x, y) 是左上角，s 是宽度。
function drawAgeBadge(ctx, x, y, s, pressed) {
  const h = Math.round(s * 1.18)
  draw.pressable(ctx, { x: x, y: y, w: s, h: h }, pressed, function () {
    draw.card(ctx, x, y, s, h, Math.round(s * 0.22), '#3FBF6A')
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = theme.white
    ctx.font = theme.sans(Math.round(s * 0.46), 700)
    ctx.fillText('8+', x + s / 2, y + h * 0.4)
    ctx.font = theme.sans(Math.max(9, Math.round(s * 0.2)), 700)
    ctx.fillText('适龄提示', x + s / 2, y + h * 0.78)
  })
  return { x: x, y: y, w: s, h: h }
}

// 小房子图标（启动页、关于页用）：中心 (x, y)，s 是房身宽度。
function drawHouse(ctx, x, y, s, lit) {
  const bodyH = s * 0.68
  const top = y - bodyH * 0.2
  ctx.save()
  // 烟囱
  draw.roundRect(ctx, x + s * 0.18, top - s * 0.5, s * 0.16, s * 0.34, 3)
  ctx.fillStyle = theme.coral
  ctx.fill()
  draw.strokeInk(ctx, 3)
  // 房身
  draw.roundRect(ctx, x - s / 2, top, s, bodyH, s * 0.08)
  ctx.fillStyle = theme.paper
  ctx.fill()
  draw.strokeInk(ctx, 3.5)
  // 屋顶
  ctx.beginPath()
  ctx.moveTo(x - s * 0.66, top + 4)
  ctx.lineTo(x, top - s * 0.46)
  ctx.lineTo(x + s * 0.66, top + 4)
  ctx.closePath()
  ctx.fillStyle = theme.coral
  ctx.fill()
  draw.strokeInk(ctx, 3.5)
  // 门
  draw.roundRect(ctx, x - s * 0.13, top + bodyH - s * 0.36, s * 0.26, s * 0.36, s * 0.1)
  ctx.fillStyle = theme.wood
  ctx.fill()
  draw.strokeInk(ctx, 3)
  // 两扇窗：lit 0..1 依次亮起来
  const win = s * 0.2
  ;[-1, 1].forEach(function (side, i) {
    const wx0 = x + side * s * 0.3 - win / 2
    const wy0 = top + s * 0.1
    draw.roundRect(ctx, wx0, wy0, win, win, 4)
    const on = lit == null ? 1 : Math.max(0, Math.min(1, lit * 2 - i))
    ctx.fillStyle = theme.mix([185, 236, 255], [255, 229, 106], on)
    ctx.fill()
    draw.strokeInk(ctx, 2.5)
  })
  ctx.restore()
}

function edgeFade(ctx, x, y, w, h, top) {
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(top ? 0 : 1, theme.paper)
  g.addColorStop(top ? 1 : 0, 'rgba(255, 248, 238, 0)')
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)
}

function layoutLegal(w, h, safe) {
  const top = (safe.top || 0) + 4
  const back = { x: 16, y: top, w: 48, h: 48 }
  const cardY = top + 48 + 14
  const floor = h - Math.max(safe.bottom || 0, 12) - 10
  const cardW = Math.min(w - 32, 520)
  const card = { x: Math.round((w - cardW) / 2), y: cardY, w: cardW, h: Math.max(120, floor - cardY) }
  return { back: back, titleY: top + 24, card: card }
}

// 按卡片宽度把正文排成行（只在宽度变化时重排，不每帧量字）
function typeset(ctx, page, textW) {
  const lines = []
  let y = page.icon === 'age' ? 96 : 82
  page.blocks.forEach(function (block, i) {
    if (i) y += 18
    lines.push({ kind: 'head', text: block.head, y: y + 11 })
    y += 29
    ctx.font = theme.sans(15, 500)
    const body = block.head === '版本' ? appVersion() : block.body
    String(body).split('\n').forEach(function (para) {
      draw.wrapText(ctx, para, textW).forEach(function (line) {
        lines.push({ kind: 'body', text: line, y: y + 11 })
        y += 25
      })
    })
  })
  return { lines: lines, height: y + 18 }
}

// 一页说明。onBack 在点“‹”或 Esc 时调用。
function createLegalPage(app, id, onBack) {
  const mobile = app.platform.mobile
  const page = (mobile && mobile.pages[id]) || PAGES[id] || PAGES.about
  const state = {
    a: 0,
    press: '',
    scroll: 0,
    vel: 0,
    drag: null,
    laid: null,
    laidW: 0,
    box: null,
  }
  app.motion.to(state, { a: 1 }, { duration: 0.3, ease: 'outCubic' })

  function maxScroll() {
    if (!state.laid || !state.box) return 0
    return Math.max(0, state.laid.height - state.box.card.h)
  }

  function clampScroll() {
    state.scroll = Math.max(0, Math.min(maxScroll(), state.scroll))
  }

  function back() {
    sfx(app.platform, 'tap')
    onBack()
  }

  return {
    update: function (dt) {
      // 松手后的惯性
      if (!state.drag && Math.abs(state.vel) > 1) {
        state.scroll += state.vel * dt
        state.vel *= Math.exp(-dt * 5)
        const before = state.scroll
        clampScroll()
        if (before !== state.scroll) state.vel = 0
      }
    },
    draw: function (ctx) {
      const w = app.platform.width
      const h = app.platform.height
      const box = layoutLegal(w, h, app.platform.safe)
      state.box = box
      const inset = box.card.w < 320 ? 18 : 24
      const textW = box.card.w - inset * 2
      if (!state.laid || state.laidW !== textW) {
        state.laid = typeset(ctx, page, textW)
        state.laidW = textW
        clampScroll()
      }
      // 和关卡页、图鉴同一套柔和背景（底下不再有木色带压在 iPhone 横条区）
      ui.backdrop(app.platform, ctx, w, h)
      draw.fade(ctx, Math.max(0.001, state.a), function () {
        ui.pageHeader(ctx, box.back, w, page.title, state.press === 'back')

        // 正文卡片（可上下滑）
        const c = box.card
        draw.card(ctx, c.x, c.y, c.w, c.h, 24, theme.paper)
        ctx.save()
        draw.roundRect(ctx, c.x + 2, c.y + 2, c.w - 4, c.h - 4, 22)
        ctx.clip()
        ctx.translate(0, c.y - state.scroll)
        if (page.icon === 'age') drawAgeBadge(ctx, w / 2 - 30, 12, 60)
        else if (page.icon === 'lock') icon(ctx, 'lock', w / 2, 43, 42, theme.teal)
        else if (!ui.menuArt(ctx, app.images, 'cottage', w / 2, 44, 70)) drawHouse(ctx, w / 2, 46, 46)
        const x0 = c.x + inset
        state.laid.lines.forEach(function (line) {
          const sy = c.y - state.scroll + line.y
          if (sy < c.y - 30 || sy > c.y + c.h + 30) return
          ctx.textAlign = 'left'
          ctx.textBaseline = 'middle'
          if (line.kind === 'head') {
            ctx.font = theme.sans(17, 700)
            ctx.fillStyle = theme.teal
            ctx.fillText(line.text, x0, line.y)
          } else {
            ctx.font = theme.sans(15, 500)
            ctx.fillStyle = theme.ink
            ctx.fillText(line.text, x0, line.y)
          }
        })
        // 上下边缘渐隐：看得出还能往上/往下滑
        const max = maxScroll()
        ctx.translate(0, -(c.y - state.scroll))
        if (state.scroll > 1) edgeFade(ctx, c.x, c.y, c.w, 24, true)
        if (state.scroll < max - 1) edgeFade(ctx, c.x, c.y + c.h - 24, c.w, 24, false)
        ctx.restore()

        // 还有没看完的：右边一条滚动条
        if (max > 0) {
          const trackH = c.h - 40
          const barH = Math.max(36, trackH * c.h / state.laid.height)
          const barY = c.y + 20 + (trackH - barH) * (state.scroll / max)
          draw.roundRect(ctx, c.x + c.w - 10, barY, 4, barH, 2)
          ctx.fillStyle = 'rgba(34, 103, 94, 0.38)'
          ctx.fill()
        }
      })
    },
    pointer: function (e) {
      const box = state.box
      if (!box) return
      if (e.type === 'down') {
        state.press = draw.hit(e.x, e.y, box.back) ? 'back' : ''
        state.drag = state.press ? null : { id: e.id, y: e.y, t: app.platform.now() }
        state.vel = 0
        return
      }
      if (e.type === 'move') {
        const d = state.drag
        if (!d || d.id !== e.id) return
        const now = app.platform.now()
        const dy = e.y - d.y
        state.scroll -= dy
        clampScroll()
        const dt = Math.max(1, now - d.t) / 1000
        state.vel = state.vel * 0.3 + (-dy / dt) * 0.7
        d.y = e.y
        d.t = now
        return
      }
      if (e.type !== 'up') return
      const was = state.press
      state.press = ''
      if (state.drag && app.platform.now() - state.drag.t > 80) state.vel = 0
      state.drag = null
      if (was === 'back' && draw.hit(e.x, e.y, box.back)) back()
    },
    wheel: function (e) {
      state.vel = 0
      state.scroll += e.dy || 0
      clampScroll()
    },
    key: function (key) {
      if (key === 'Escape') back()
    },
  }
}

// app.openLegal(id)：在当前场景上盖一页说明，返回时回到原场景（借设置页的“盖在上面”通道）。
function bindLegal(app) {
  if (app.openLegal) return
  app.openLegal = function (id) {
    if (typeof app.openSettings !== 'function') return
    app.legalStart = id
    app.openSettings('pause')
    app.legalStart = ''
  }
}

module.exports = {
  PAGES,
  ADVICE,
  DEVELOPER,
  createLegalPage,
  bindLegal,
  drawAgeBadge,
  drawHouse,
  appVersion,
}
