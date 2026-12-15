// 所有房子。骨架都一样（house.js：后墙 4 间、左墙 2 间、中间大厅，一共 7 个房间槽位），
// 每栋自己定：7 个房间里摆什么家具（rooms）、外壳颜色（shell）、天空（sky）、屋外风景（scenery）。
// 关卡按 ORDER 轮流用（相邻两关一定不同；同一关每次、接力的朋友看到的都是同一栋），教程固定第一栋。
//
// 主包只带第一栋（classic）；其余几栋在微信分包“houses”（js/world/houses/extra/，入口 game.js）里，
// 启动时在后台下载（main.js 调 loadExtra）。还没下载好的房子不会被用到：houseFor 退回第一栋。
const { hashString } = require('../../game/rng')

const SLOTS = ['kitchen', 'living', 'study', 'bath', 'bedroom', 'kids', 'hall']
// 关卡轮流的顺序（固定写死，不随下载状态变）
const ORDER = ['classic', 'beach', 'forest', 'city', 'snow', 'sweet']

const HOUSES = [require('./classic')]

function houseById(id) {
  for (let i = 0; i < HOUSES.length; i++) if (HOUSES[i].id === id) return HOUSES[i]
  return HOUSES[0]
}

function isLoaded(id) {
  for (let i = 0; i < HOUSES.length; i++) if (HOUSES[i].id === id) return true
  return false
}

// 分包里的房子登记进来（按 ORDER 排好）
function register(list) {
  ;(list || []).forEach(function (h) {
    if (h && h.id && !isLoaded(h.id)) HOUSES.push(h)
  })
  HOUSES.sort(function (a, b) { return ORDER.indexOf(a.id) - ORDER.indexOf(b.id) })
}

// 主线前两轮保留原顺序，之后每走完六栋就把起点挪一栋。
// 这样同一栋也能轮到不同清单和大关。接力、稀客和旧分享仍按原顺序。
function houseIndex(clears, mode) {
  const n = Math.max(0, Number(clears) | 0)
  const offset = mode === 'checklist' ? Math.max(0, Math.floor(n / ORDER.length) - 1) : 0
  return (n + offset) % ORDER.length
}

// 先确定关卡对应的房子，再决定是否允许在离线时退回第一栋。
function scheduledHouse(o) {
  const opt = o || {}
  if (opt.phase === 'tutorial') return ORDER[0]
  if (opt.phase === 'daily' && opt.day) return ORDER[(hashString('house|' + opt.day) >>> 0) % ORDER.length]
  return ORDER[houseIndex(opt.clears, opt.mode)]
}

function houseFor(o) {
  const id = scheduledHouse(o)
  return isLoaded(id) ? id : ORDER[0]
}

// 下载分包里的房子：done(ok)。微信里走 wx.loadSubpackage；网页 / node 里直接 require。
let loading = null
function loadExtra(done) {
  const cb = done || function () {}
  if (HOUSES.length >= ORDER.length) {
    cb(true)
    return
  }
  if (typeof wx === 'undefined' || !wx.loadSubpackage) {
    try {
      require('./extra/game')
      cb(true)
    } catch (err) {
      console.error(err)
      cb(false)
    }
    return
  }
  if (loading) {
    loading.push(cb)
    return
  }
  loading = [cb]
  const finish = function (ok) {
    const list = loading
    loading = null
    list.forEach(function (fn) { fn(ok) })
  }
  wx.loadSubpackage({
    name: 'houses',
    // 加载成功后分包入口 game.js 已经执行过（登记好了）；保险起见再 require 一次（模块有缓存，不会重复登记）
    success: function () {
      try { require('./extra/game') } catch (err) {}
      finish(HOUSES.length > 1)
    },
    fail: function (err) {
      console.error('houses subpackage', err)
      finish(false)
    },
  })
}

module.exports = { SLOTS, ORDER, HOUSES, houseIndex, scheduledHouse, houseById, houseFor, isLoaded, register, loadExtra }

// 网页预览、node 测试：没有分包，直接把几栋都登记上（要在 module.exports 之后，分包入口会反过来 require 这里）
if (typeof wx === 'undefined' || !wx.loadSubpackage) loadExtra()
