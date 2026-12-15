const { ORDER } = require('../world/houses/index')
const { isFree, unlocked } = require('./free')

// 预览和局内都按关卡原始排布取前三种目标，不受点击顺序影响。
function routeFor(level) {
  const ids = []
  if (!level || !Array.isArray(level.items)) return ids
  for (const item of level.items) {
    if (!item || !item.mine || item.id == null || item.id === '' || ids.indexOf(item.id) >= 0) continue
    ids.push(item.id)
    if (ids.length === 3) return ids
  }
  return []
}

function createTrail(level) {
  const ids = routeFor(level)
  const left = ids.map(function (id) {
    return level.items.filter(function (item) { return item && item.mine && item.id === id }).length
  })
  const trail = { ids, index: 0, done: false, missed: false, take }

  function take(id) {
    if (trail.done || trail.missed) return false
    const step = ids.indexOf(id)
    if (step < trail.index) return false
    if (step === trail.index) {
      trail.index++
      trail.done = trail.index === ids.length
      return true
    }
    // 只有提前找完了后面某一步的所有副本，才无法再按顺序完成。
    if (--left[step] === 0) trail.missed = true
    return false
  }

  return trail
}

// 每栋独立记录一枚印章，互不覆盖。只认自己的版本，不改写无法识别的内容。
const PREFIX = 'zhaoyizhao-stamp-'
const STAMP = 'earned-v1'

// 挑战是附加目标。主线、好友分享和已经盖章的房子，仍按原规则游玩。
function trailFor(payload, data, platform) {
  if (!isFree(payload) || !unlocked(data) || payload.fromFriend || payload.rival ||
      payload.clears > data.clearsBy.checklist) return null
  const level = payload.level
  if (!level || level.mode !== 'checklist' || ORDER.indexOf(level.house) < 0 ||
      stampState(platform, level.house) === 'owned') return null
  const trail = createTrail(level)
  return trail.ids.length ? trail : null
}

function stampState(platform, house) {
  // 读异常可以再核对一次。读到了不认识的格式则直接保留，不能当成空白重写。
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const value = platform.storage.get(PREFIX + house)
      if (value === STAMP) return 'owned'
      if (value == null || value === '') return 'empty'
      return 'error'
    } catch (err) {}
  }
  return 'error'
}

function readStampBook(platform, receipt) {
  const houses = []
  const unknown = []
  ORDER.forEach(function (house) {
    // 本房的写后回读就是这次结算的依据，不能再读一次推翻已经确认的结果。
    const state = receipt && receipt.house === house ? receipt.state : stampState(platform, house)
    if (state === 'owned') houses.push(house)
    if (state === 'error') unknown.push(house)
  })
  return { houses, unknown }
}

function loadStamps(platform) {
  return readStampBook(platform).houses
}

function issueStamp(platform, house) {
  const unknown = { house, status: 'error', state: 'error' }
  if (ORDER.indexOf(house) < 0) return unknown
  // 写前复查，已有印章和无法识别的值都不能覆盖。
  for (let check = 0; check < 2; check++) {
    const state = stampState(platform, house)
    if (state !== 'empty') return { house, status: state, state }
  }
  let written = false
  try {
    written = platform.storage.set(PREFIX + house, STAMP) !== false
  } catch (err) {}
  const state = stampState(platform, house)
  if (written && state === 'owned') return { house, status: 'new', state }
  // 静默失败且确认仍为空时，可以统计其它房间。写入结果和回读矛盾时不猜总数。
  if (state === 'empty') return { house, status: 'error', state }
  return unknown
}

function earnStamp(platform, house) {
  return issueStamp(platform, house).status
}

function settleStamp(platform, house, done) {
  const receipt = done ? issueStamp(platform, house) : null
  if (receipt && receipt.status === 'owned') return null
  const book = readStampBook(platform, receipt)
  // 开局后可能恢复了读取，或别处已盖章。只有本房仍确认空白才提醒重玩。
  if (!done && (ORDER.indexOf(house) < 0 || book.houses.indexOf(house) >= 0 || book.unknown.indexOf(house) >= 0)) return null
  return { house, status: receipt ? receipt.status : 'missed', count: book.unknown.length ? null : book.houses.length }
}

module.exports = { routeFor, createTrail, trailFor, readStampBook, loadStamps, earnStamp, settleStamp }
