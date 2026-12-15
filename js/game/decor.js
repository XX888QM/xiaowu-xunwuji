// 装修小屋：过关拿的星星可以花掉，布置一间自己的客厅。
// 8 个位置（墙纸、地板、地毯、沙发、茶几、落地灯、绿植、挂画），每个位置 3 种风格；买过的随时免费换。
// 称号、收纳盒皮肤还是按“累计拿到的星星”（data.stars）算，花掉的不影响；能花的 = 累计 − 已花（spent）。
// 大关里的彩蛋宝箱（level.js 摆、play.js 点开）每个多给 CHEST_STARS 颗能花的星星，每关只算一次。
// 存档 data.decor = { spent: 已花星星, own: ['sofa:cozy', …], on: { sofa: 'cozy', … }, chests: [开过宝箱的关（从 0 数）] }。
// 纯函数，界面在 scenes/decor.js，3D 在 world/decor-room.js。

const STYLES = [
  { id: 'cozy', name: '温馨原木', dots: ['#E2A862', '#FFF1DC', '#FF8A6E'] },
  { id: 'beach', name: '海边清新', dots: ['#7ED4FF', '#FFFFFF', '#F2D9A8'] },
  { id: 'candy', name: '甜品糖果', dots: ['#FFB3C4', '#B8F0CF', '#CDB8FF'] },
]

// price：温馨原木的价钱；另外两种各贵 2 颗。前几关拿的星星就够买第一件（一关最多 3 颗）
const SLOTS = [
  { id: 'wall', name: '墙纸', price: 3 },
  { id: 'floor', name: '地板', price: 3 },
  { id: 'rug', name: '地毯', price: 4 },
  { id: 'sofa', name: '沙发', price: 8 },
  { id: 'table', name: '茶几', price: 5 },
  { id: 'lamp', name: '落地灯', price: 5 },
  { id: 'plant', name: '绿植', price: 4 },
  { id: 'art', name: '挂画', price: 4 },
]

const CHEST_STARS = 2

function slotById(id) {
  for (let i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === id) return SLOTS[i]
  return null
}
function styleById(id) {
  for (let i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i]
  return null
}

function priceOf(slotId, styleId) {
  const slot = slotById(slotId)
  if (!slot || !styleById(styleId)) return 0
  return slot.price + (styleId === 'cozy' ? 0 : 2)
}

// 全部买齐要多少颗
function totalPrice() {
  let n = 0
  SLOTS.forEach(function (s) { STYLES.forEach(function (st) { n += priceOf(s.id, st.id) }) })
  return n
}

// 存档里的装修记录：只留认识的位置/风格；没买过的不能摆；花掉的不超过买过的总价
function clean(raw) {
  const own = []
  const list = raw && Array.isArray(raw.own) ? raw.own : []
  list.forEach(function (key) {
    const parts = String(key).split(':')
    if (slotById(parts[0]) && styleById(parts[1]) && own.indexOf(key) < 0) own.push(key)
  })
  const on = {}
  const rawOn = raw && raw.on && typeof raw.on === 'object' ? raw.on : {}
  SLOTS.forEach(function (s) {
    const st = rawOn[s.id]
    if (typeof st === 'string' && own.indexOf(s.id + ':' + st) >= 0) on[s.id] = st
  })
  let paid = 0
  own.forEach(function (key) {
    const parts = key.split(':')
    paid += priceOf(parts[0], parts[1])
  })
  const spent = Math.max(0, Math.min(paid, Math.floor(Number(raw && raw.spent) || 0)))
  const chests = []
  ;(raw && Array.isArray(raw.chests) ? raw.chests : []).forEach(function (n) {
    if (Number.isInteger(n) && n >= 0 && n < 100000 && chests.indexOf(n) < 0) chests.push(n)
  })
  return { spent: spent, own: own, on: on, chests: chests }
}

function owns(decor, slotId, styleId) {
  return decor.own.indexOf(slotId + ':' + styleId) >= 0
}

// 能花的星星
function wallet(data) {
  const d = data.decor
  return Math.max(0, (data.stars || 0) + (d ? d.chests.length * CHEST_STARS - d.spent : 0))
}

// 开宝箱：第 n 关的宝箱第一次开返回 true（多了 CHEST_STARS 颗能花的星星）
function openChest(data, n) {
  const k = n | 0
  if (k < 0 || data.decor.chests.indexOf(k) >= 0) return false
  data.decor.chests.push(k)
  return true
}

// 买（买过的就是换上）：改 data.decor，返回 { ok, reason: 'used'|'bought'|'short'|'bad', short: 还差几颗 }
function buy(data, slotId, styleId) {
  if (!slotById(slotId) || !styleById(styleId)) return { ok: false, reason: 'bad' }
  const decor = data.decor
  if (owns(decor, slotId, styleId)) {
    decor.on[slotId] = styleId
    return { ok: true, reason: 'used' }
  }
  const price = priceOf(slotId, styleId)
  const have = wallet(data)
  if (have < price) return { ok: false, reason: 'short', short: price - have }
  decor.spent += price
  decor.own.push(slotId + ':' + styleId)
  decor.on[slotId] = styleId
  return { ok: true, reason: 'bought' }
}

// 整套换成某个风格：这个风格里还没买的要多少颗
function setCost(decor, styleId) {
  let n = 0
  SLOTS.forEach(function (s) { if (!owns(decor, s.id, styleId)) n += priceOf(s.id, styleId) })
  return n
}
// 8 样是不是已经全是这个风格了
function wearsSet(decor, styleId) {
  return SLOTS.every(function (s) { return decor.on[s.id] === styleId })
}
// 整套换上：没买的一起买（星星不够就一件都不买），8 样全换成这个风格。
// 返回 { ok, reason: 'used'（都买过，只是换上）|'bought'|'short'|'bad', cost, short }
function buySet(data, styleId) {
  if (!styleById(styleId)) return { ok: false, reason: 'bad' }
  const decor = data.decor
  const cost = setCost(decor, styleId)
  const have = wallet(data)
  if (cost > have) return { ok: false, reason: 'short', cost: cost, short: cost - have }
  SLOTS.forEach(function (s) {
    if (!owns(decor, s.id, styleId)) decor.own.push(s.id + ':' + styleId)
    decor.on[s.id] = styleId
  })
  decor.spent += cost
  return { ok: true, reason: cost > 0 ? 'bought' : 'used', cost: cost }
}

// 首页小红点：有没有买得起、还没买过的
function canAffordNew(data) {
  const have = wallet(data)
  return SLOTS.some(function (s) {
    return STYLES.some(function (st) { return !owns(data.decor, s.id, st.id) && priceOf(s.id, st.id) <= have })
  })
}

// 摆了几样（首页按钮上写“已布置 3/8”）
function placedCount(decor) {
  return SLOTS.filter(function (s) { return !!decor.on[s.id] }).length
}

module.exports = { STYLES, SLOTS, CHEST_STARS, openChest, setCost, wearsSet, buySet, slotById, styleById, priceOf, totalPrice, clean, owns, wallet, buy, canAffordNew, placedCount }
