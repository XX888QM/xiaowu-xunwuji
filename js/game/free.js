const { LEVEL_COUNT } = require('./plan')
const { ORDER, scheduledHouse } = require('../world/houses/index')

// 自由寻物沿用清单的连续局号。房屋、星级和宝箱始终以原存档中的编号为准。
function isFree(spec) {
  return !!spec && spec.phase === 'formal' && spec.selectedMode === 'checklist' && spec.clears >= LEVEL_COUNT
}

function freeNumber(n) {
  return n - LEVEL_COUNT + 1
}

function roundName(spec) {
  const n = spec.clears | 0
  return isFree(spec) ? '自由寻物 · 第 ' + freeNumber(n) + ' 局' : '第 ' + (n + 1) + ' 关'
}

function unlocked(data) {
  return !!(data && data.clearsBy && data.clearsBy.checklist >= LEVEL_COUNT)
}

function hasLayout(row) {
  return !!row && ORDER.indexOf(row.house) >= 0 && Number.isInteger(row.seed) && row.seed >= 0 && row.seed <= 0xffffffff
}

// 只能开当前局或回顾已完成的局。旧成绩缺布局时按当前版本重摆，原成绩照留。
function freeSpec(data, options) {
  if (!unlocked(data)) return null
  const opts = options || {}
  const frontier = data.clearsBy.checklist
  const n = opts.clears == null ? frontier : opts.clears
  if (!Number.isInteger(n) || n < LEVEL_COUNT || n > frontier) return null
  const row = data.levels && data.levels.checklist && data.levels.checklist[n]
  const fixed = n < frontier && hasLayout(row)
  const house = fixed ? row.house : opts.house || scheduledHouse({ mode: 'checklist', clears: n })
  if (ORDER.indexOf(house) < 0) return null
  const spec = {
    phase: 'formal', selectedMode: 'checklist', seat: 'a', clears: n, house: house,
    variant: fixed ? 0 : Math.max(0, opts.variant | 0), strictHouse: true,
  }
  if (fixed) spec.seed = row.seed
  else if (opts.seed != null && hasLayout({ house: house, seed: opts.seed })) spec.seed = opts.seed
  return spec
}

module.exports = { isFree, freeNumber, roundName, unlocked, hasLayout, freeSpec }
