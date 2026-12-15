// 关卡计划（所有模式的物品总数、清单模式的“找几样 × 每样几个”都在这里）。一共 LEVEL_COUNT = 200 关。
// 整体偏轻松（老板要求：刚开始要好找，后面也别太难）：
//   前 3 关：屋里东西很少（24～36 件）、物品最大、点错不扣分、要找的只放在一眼能看到的地方（level.js）；
//   第 1 关 1 样 × 3 个（2 个开局就看得见，第 3 个在隔壁房间，教会滑屏）；第 2、3 关 2 样 × 2 个；
//   之后每一档只多一项（多一样、或每样多一个），东西慢慢多一点、小一点、藏深一点。
// 第 8 关起几种“口味”轮换（标准 / 宽名单 / 深藏），往后 120 关慢慢变难，第 128 关左右到顶：
//   屋里最多 110 件，物品大小最低停在 0.88，要找的最多 24 个（大关 28 个）。
// 节奏：每 10 关一个“大关”（第 10、20…200 关：名单多一样、时间多给、可多错一次），大关后面一关是“轻松关”（喘口气）。
//
// types 每关要找几样；copies 每样几个；total 房子里一共摆多少件（含要找的）；scale 物品大小倍数；
// mistakes 能点错几次（99=不限）；deep 杂物/目标被摆在“藏得深”位置的比例；time 清单模式的秒数（现在不限时，只用来排档）。
// layout：'pair' = 前两个目标放在开局房间一眼能看到的位置，其余放在相邻的房间。
const PLAN = [
  { types: 1, copies: 3, total: 24, scale: 1.25, mistakes: 99, deep: 0, time: 120, layout: 'pair' },
  { types: 2, copies: 2, total: 30, scale: 1.2, mistakes: 99, deep: 0, time: 120 },
  { types: 2, copies: 2, total: 36, scale: 1.16, mistakes: 99, deep: 0, time: 120 },
  { types: 2, copies: 3, total: 44, scale: 1.12, mistakes: 6, deep: 0.05, time: 125 },
  { types: 3, copies: 3, total: 52, scale: 1.08, mistakes: 6, deep: 0.1, time: 130 },
  { types: 3, copies: 3, total: 60, scale: 1.04, mistakes: 5, deep: 0.15, time: 135 },
  { types: 3, copies: 4, total: 68, scale: 1.0, mistakes: 5, deep: 0.2, time: 150 },
]
// 第 8 关（clears=7）起按顺序轮换的口味
const FLAVORS = [
  { flavor: 'standard', types: 4, copies: 4, time: 180 },
  { flavor: 'wide', types: 8, copies: 2, time: 170 }, // 宽名单：样数多、每样少
  { flavor: 'deep', types: 3, copies: 4, time: 160, deepTargets: true }, // 深藏：目标尽量放在藏得深的位置
]
const MIN_SCALE = 0.88
const LEVEL_COUNT = 200
// 后段慢坡走多少关到顶
const RAMP = 120
// 屋里最多摆多少件
const MAX_TOTAL = 110

// 第 n 关（0 起）是大关 / 轻松关 / 普通关
function levelKind(n) {
  const k = Math.max(0, n | 0)
  if (k >= 9 && k % 10 === 9) return 'boss'
  if (k >= 10 && k % 10 === 0) return 'rest'
  return 'normal'
}

function planFor(tier) {
  tier = tier || {}
  // tier.n 是不封顶的关数（difficulty.getTier 给的），没有就按档位 id 算
  const n = typeof tier.n === 'number' ? tier.n : typeof tier.id === 'number' ? tier.id : 0
  if (n < PLAN.length) {
    const base = PLAN[n]
    return {
      tier: n,
      flavor: n === 0 ? 'intro' : 'standard',
      kind: 'normal',
      types: base.types,
      copies: base.copies,
      targets: base.types * base.copies,
      total: base.total,
      scale: base.scale,
      mistakes: base.mistakes,
      deep: base.deep,
      deepTargets: false,
      time: base.time,
      layout: base.layout || 'spread',
    }
  }
  const extra = n - PLAN.length // 0,1,2…
  const kind = levelKind(n)
  const f = FLAVORS[extra % FLAVORS.length]
  // 慢坡：p 从 0 走到 1（RAMP 关），东西多一点（76→110）、小一点（0.96→0.88）、藏深一点（0.25→0.45）
  const p = Math.min(1, extra / RAMP)
  const total = 76 + Math.round((MAX_TOTAL - 76) * p)
  const scale = Math.max(MIN_SCALE, 0.96 - 0.08 * p)
  const deep = 0.25 + 0.2 * p
  const mistakes = p >= 0.5 ? 3 : 4
  // 样数：标准口味到 30% / 70% 各多一样；宽名单到 50% 多一样；深藏到 60% 多一样
  const grow = f.flavor === 'standard' ? (p >= 0.3) + (p >= 0.7) : f.flavor === 'wide' ? (p >= 0.5 ? 1 : 0) : (p >= 0.6 ? 1 : 0)
  let types = f.types + grow
  let copies = f.copies
  let flavor = f.flavor
  let time = f.time + 6 * grow * f.copies
  let moreMistakes = 0
  let deepTargets = !!f.deepTargets
  let size = scale
  let count = total
  if (kind === 'boss') {
    // 大关：标准口味的名单再多一样、时间多给 45 秒、可多错一次
    const std = FLAVORS[0]
    const sg = (p >= 0.3) + (p >= 0.7)
    flavor = 'boss'
    types = std.types + sg + 1
    copies = std.copies
    time = std.time + 6 * (sg + 1) * std.copies + 45
    moreMistakes = 1
    deepTargets = false
  } else if (kind === 'rest') {
    // 轻松关：3 样 × 3 个，东西少一点、大一点，时间宽裕
    flavor = 'rest'
    types = 3
    copies = 3
    time = 150
    deepTargets = false
    size = scale + 0.06
    count = total - 16
  }
  return {
    tier: n,
    flavor: flavor,
    kind: kind,
    types: types,
    copies: copies,
    targets: types * copies,
    total: count,
    scale: size,
    mistakes: mistakes + moreMistakes,
    deep: kind === 'rest' ? deep - 0.15 : deep,
    deepTargets: deepTargets,
    time: time,
    layout: 'spread',
  }
}

// 第几关（0 起）：tier.n 是不封顶的关数，没有就按档位 id；热身/教程这类非数字档按 0
function tierNumber(tier) {
  if (tier && typeof tier.n === 'number') return tier.n
  return tier && typeof tier.id === 'number' ? tier.id : 0
}

// 接力的目标总数：跟同一关清单要找的件数同一档（至少 6 个），两人各找一半
function relayTargetCount(tier) {
  return Math.max(6, planFor(tier).targets)
}

// 接力里自己找几个：发起的人（a）拿少的一半，朋友（b）拿多的一半（level.js 的 assignMine 就是这么分的）
function relayShare(tier, seat) {
  const total = relayTargetCount(tier)
  const a = Math.floor(total / 2)
  return seat === 'b' ? total - a : a
}

// 接力的时间按自己要找几个给（不随关数减）：底 90 秒，每个再给 6 秒
function relayTime(count) {
  return 90 + 6 * Math.max(0, count | 0)
}

// 不速之客要找几个：总数跟档位走（封顶 8）；第 3 关（n=2）起约 1/3 是“放错房间的家里东西”，其余是外来物
function mismatchCounts(tier) {
  const targets = tier && typeof tier.targets === 'number' ? tier.targets : 3
  const total = Math.min(8, targets)
  const astray = tierNumber(tier) >= 2 ? Math.max(1, Math.round(total / 3)) : 0
  return { total: total, astray: astray, foreign: total - astray }
}

// 首页/结果页的“下一关”说明：清单说“几样×几个”，其它模式说要找几个
function nextLine(tier, mode) {
  tier = tier || {}
  const p = planFor(tier)
  const targets = typeof tier.targets === 'number' ? tier.targets : 3
  const foreign = Math.min(8, targets)
  const harsh = p.mistakes < 90 ? '，' + p.mistakes + ' 颗爱心' : ''
  if (mode === 'checklist') {
    if (p.types === 1) return '找齐 ' + p.copies + ' 个同样的东西' + harsh
    const tag = p.flavor === 'wide' ? '（长名单）' : p.flavor === 'deep' ? '（深藏）' : p.flavor === 'boss' ? '（大扫除）' : p.flavor === 'rest' ? '（轻松）' : ''
    return p.types + ' 样，每样 ' + p.copies + ' 个' + tag + harsh
  }
  // 接力：朋友分到的不少于一半，你找少的那一半
  if (mode === 'relay') {
    return '你找 ' + relayShare(tier, 'a') + ' 个，朋友找另外 ' + relayShare(tier, 'b') + ' 个'
  }
  if (mode === 'mismatch') {
    const c = mismatchCounts(tier)
    if (c.astray) return '混进 ' + c.foreign + ' 个外来物，' + c.astray + ' 件东西放错房间'
    return '混进 ' + c.foreign + ' 个外来物，共 ' + p.total + ' 件'
  }
  return '混进 ' + foreign + ' 个外来物，共 ' + p.total + ' 件'
}

module.exports = { PLAN, FLAVORS, MIN_SCALE, MAX_TOTAL, LEVEL_COUNT, RAMP, levelKind, planFor, nextLine, relayTargetCount, relayShare, relayTime, mismatchCounts, tierNumber }
