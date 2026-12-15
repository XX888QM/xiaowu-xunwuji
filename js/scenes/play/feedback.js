const theme = require('../../theme')
const { heartX } = require('./layout')
const { CHEST_STARS } = require('../../game/decor')
const { sfx } = require('../../content')

const PEEK_GAP = 12 // 两次探头至少隔这么久
const PEEK_LINES = ['好眼力！', '太快啦！', '眼睛真尖！', '连着找到啦！']

// 点空了提示“点上面清单里的东西哦”：整个游戏只提示前两次
let emptyTips = 0

// 只响应已经判定的操作，不修改成绩或存档。
function createFeedback(platform, motion, round, fx) {
  const { tutorial: tut, mystery, mine, heartCount } = round
  const peek = { at: -99, text: '', n: 0 }
  let zoomTipAt = -9
  let shake = 0
  let layout = null

  function vibrate(kind) {
    if (platform.vibrate) platform.vibrate(kind)
  }

  function shakeOffset() {
    return Math.sin(round.clock * 46) * shake
  }

  // 房子里的飘字：整行（连描边）夹在房子窗口里，贴着边点也不压到窗口描边外面
  function say(str, x, y, opts) {
    const B = layout && layout.board
    const o = Object.assign({}, opts)
    if (B) {
      o.x0 = B.x + 6
      o.x1 = B.x + B.w - 6
    }
    fx.text(str, x, y, o)
  }

  function popItem(item) {
    item.pop = 0
    motion.to(item, { pop: 1 }, { duration: 0.26, ease: 'linear' })
  }

  function found(item, vis) {
    // 3D 里先弹一下：鼓起来、转小半圈、缩没（0.26 秒，view.updateItems 按 item.pop 画），
    // 同时贴纸从它身上冒出来飞向收纳盒。两个动作叠在一起，看着是“这件东西变成贴纸飞走了”，不是突然消失
    item.lift = 1
    popItem(item)
    fx.burst(vis.x, vis.y, 18)
    fx.ring(vis.x, vis.y, theme.butter, Math.max(44, vis.size * 0.9), 6)
    vibrate('light')
    // 放错房间的东西：下面再飘一行小字，告诉玩家它为什么算
    if (item.astray) say('放错房间', vis.x, vis.y + 24, { size: 14, color: theme.white, rise: 12, max: 1.1 })
    if (round.combo >= 2) {
      const n = Math.min(5, round.combo)
      // “+1”和“连找 ×N”合成一行飘字（两行一快一慢会追尾叠在一起）
      say('+1 连找×' + round.combo + (round.combo >= 3 ? '!' : ''), vis.x, vis.y - 20, { size: 20 + n * 2, color: theme.amber, rise: 46, max: 1.05 })
      sfx(platform, 'combo' + n)
      // 连找 3 个起：吉祥物从窗口角落探头夸一句（隔一阵才来一次，最后一件不来，免得和过关撞上）
      if (!tut && round.combo >= 3 && round.found < mine.length && round.clock - peek.at > PEEK_GAP) {
        peek.at = round.clock
        peek.text = PEEK_LINES[peek.n % PEEK_LINES.length]
        peek.n += 1
      }
    } else {
      say('+1', vis.x, vis.y - 16, { size: 28, color: theme.butter, rise: 52 })
      sfx(platform, 'ok')
    }
  }

  function friend(vis) {
    sfx(platform, 'tap')
    say('这件留给朋友', vis.x, vis.y - 16, { size: 16, color: theme.white })
  }

  // 大关的彩蛋宝箱：不在清单上，点到就开，多 2 颗能花的星星（去“我的小屋”装修用）
  function openChest(item, vis) {
    item.lift = 1
    popItem(item)
    fx.burst(vis.x, vis.y, 26)
    fx.ring(vis.x, vis.y, theme.butter, Math.max(50, vis.size), 6)
    say('宝箱！★+' + CHEST_STARS, vis.x, vis.y - 20, { size: 24, color: theme.butter, rise: 52 })
    sfx(platform, 'bonus')
    vibrate('success')
  }

  function zoomTip(x, y) {
    fx.ring(x, y, theme.white, 34, 3)
    if (round.clock - zoomTipAt < 1.2) return
    zoomTipAt = round.clock
    say('放大一点再找', x, y - 18, { size: 16, color: theme.white, rise: 24, max: 1.2 })
    sfx(platform, 'tap')
  }

  function emptyTap(x, y) {
    fx.ring(x, y, theme.paper, 30, 3)
    // 教程里点空由教程气泡提醒，这里不再飘一行（两条提示同时说话）
    if (tut) return
    if (emptyTips < 2) {
      emptyTips += 1
      say(mystery ? '点问号盒换条谜语吧' : '点上面清单里的东西哦', x, y - 18, { size: 15, color: theme.white, rise: 24, max: 1.3 })
    }
  }

  function miss(x, y, hud) {
    fx.cross(x, y)
    if (!round.mistakes) {
      sfx(platform, 'tap')
      vibrate('light')
      // 教程里由教程气泡提醒，不再飘字
      if (!tut) say('不是这件', x, y - 22, { size: 16, color: theme.white, rise: 26 })
      return
    }
    shake = 5
    sfx(platform, 'bad')
    vibrate('error')
    const idx = heartCount - round.mistakes
    if (idx >= 0 && idx < heartCount) {
      hud.breakHeart(idx)
      const r = layout && layout.right
      if (r) {
        // “啪”：一圈白光，再掉几片碎屑
        fx.ring(heartX(r, idx), r.y + r.h / 2, theme.white, 20, 3)
        fx.shards(heartX(r, idx), r.y + r.h / 2 + 4, theme.coral)
      }
    }
  }

  function win() {
    // 最后一件的“+1”、黄圈、红叉别压在“全部找齐！”横幅上：只留粒子（星星、彩纸）
    fx.clear(['texts', 'rings', 'marks'])
    peek.at = -99
    const B = layout && layout.board
    if (B) fx.ring(B.x + B.w / 2, B.y + B.h * 0.4, theme.butter, Math.min(B.w, B.h) * 0.6, 8)
    sfx(platform, 'win')
    vibrate('success')
  }

  function fail() {
    shake = 8
    sfx(platform, 'fail')
    vibrate('error')
  }

  function step(dt) {
    if (shake > 0) shake *= Math.exp(-dt * 9)
  }

  return {
    resize: function (box) { layout = box },
    shakeOffset, peek, step, found, friend, openChest, miss, emptyTap, zoomTip, win, fail,
  }
}

module.exports = { createFeedback }
