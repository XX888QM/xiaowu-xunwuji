const { hashString, mulberry32, pick } = require('./rng')
const { planFor, relayTargetCount, relayShare, relayTime, mismatchCounts } = require('./plan')
const { getTier } = require('./difficulty')
const { byRole, clashes, poseFor, fitsRoom, canFloor } = require('./items')
const { checklistSpots, neighborRooms } = require('../room3d')
const { houseFor } = require('../world/houses/index')
const { YAW, PITCH } = require('../world/house')
const { isLong, dimsOf, fitItem } = require('../world/models/index')
const { itemScale } = require('../world/view')
const { LAYOUT } = require('../world/house')
const { storyFor } = require('./story')

// astray：不速之客里有几个“放错房间”的目标（有的话目标句说“不该在这儿”，外来的、放错屋的都算）
function objectiveFor(mode, seat, phase, plan, firstName, astray) {
  if (phase === 'tutorial') return '把 3 个' + (firstName || '同样的东西') + '都找出来'
  if (mode === 'mismatch') return astray ? '找出不该在这儿的东西' : '点出不该出现在房子里的东西'
  if (mode === 'memory') return '先记住，再去找'
  if (mode === 'rush') return '限时把不该出现的都点出来'
  if (mode === 'relay' && seat === 'b') return '找剩下的一半'
  if (mode === 'relay') return '先找你的一半'
  if (plan && plan.types === 1) return '找齐 ' + plan.copies + ' 个' + (firstName || '同样的东西')
  if (plan) return '每样都有 ' + plan.copies + ' 个，全部找齐'
  return '每样东西都有好几件，全部找齐'
}

// 房子比书桌大得多，时间比原来的档位更宽（所有模式通用）：第 1 档约 112 秒，末档仍有 72 秒。
function checklistTime(tierTime) {
  const t = Math.max(40, Math.min(85, tierTime))
  return Math.round(72 + ((t - 40) * 40) / 45)
}

// 一关的时间：清单模式按关卡计划（目标多时间长）；接力按自己要找几个给（seat 不给按发起的人算）；
// 其它模式沿用档位时间放宽后的值。
function levelTime(tier, mode, seat) {
  if (mode === 'checklist') return planFor(tier).time
  if (mode === 'relay') return relayTime(relayShare(tier, seat))
  return checklistTime(tier.time)
}

// （旧）杂物数量：现在物品总数由 plan.js 决定，这个只剩下给测试和“前几档杂物上限”用
// 杂物数量（所有模式通用）：书桌档位的杂物 + 额外杂物（第 1 档 +3；第 2 档起 +8，之后每档再 +1，最多 +16），
// 再乘 2，封顶 40（正好是剩下的 normal 35 再加 5 个 foreign）。
function checklistClutterBudget(tier) {
  const n = typeof tier.id === 'number' ? tier.id : 0
  const bonus = n <= 0 ? 3 : Math.min(16, 7 + n)
  // 房子很大，东西要多：所有模式都按这个数摆杂物（比书桌时代翻倍，封顶 40）。
  return Math.min(40, ((tier.clutter || 0) + bonus) * 2)
}

// 第 1 档房间约 1.6 倍屏幕；从第 2 档起 2.4 倍，逐档长到 3 倍。
function checklistRoomScale(tier) {
  const n = typeof tier.id === 'number' ? tier.id : 0
  if (n <= 0) return 1.6
  const table = [2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3, 3, 3]
  return table[Math.min(n - 1, table.length - 1)]
}

// 错位要找的外来物：总数封顶 8 个，第 3 关起其中约 1/3 换成放错房间的家里东西（plan.mismatchCounts），
// 外来物一共 12 种，每关只用到 5 个左右，换着抽不容易重复
function foreignTargetCount(tier, pool) {
  return Math.min(pool, mismatchCounts(tier).foreign)
}

// 不速之客先抽稀客，再摆屋子。只在自主开新局时挑一个能遇到更多新面孔的种子，
// 不动抽取顺序；重玩、朋友拿到种子后无论各自的图鉴进度如何都能还原同一关。
function guestSeed(seed, tier, collection) {
  const guests = byRole('foreign')
  const count = foreignTargetCount(tier, guests.length)
  const missing = guests.filter(function (g) { return collection.indexOf(g.id) < 0 })
  if (!missing.length || missing.length === guests.length) return seed
  let best = seed
  let score = -1
  for (let i = 0; i < 32; i++) {
    const candidate = (seed + i) >>> 0
    const group = pick(mulberry32(candidate), guests, count)
    const fresh = group.filter(function (g) { return missing.indexOf(g) >= 0 }).length
    if (fresh > score) {
      best = candidate
      score = fresh
      if (score === Math.min(count, missing.length)) break
    }
  }
  return best
}

function rushTargetCount(tier, pool) {
  const extra = Math.max(4, Math.round((tier.clutter || 0) * 0.55))
  return Math.min(pool, 9, tier.targets + extra)
}

// 新手教程关：清单玩法 1 样 × 3 个，杂物少，时间给足，不限点错
const TUTORIAL_PLAN = {
  tier: 0, flavor: 'tutorial', types: 1, copies: 3, targets: 3, total: 24, scale: 1.25, mistakes: 99,
  deep: 0, deepTargets: false, time: 600, layout: 'pair',
}

// 新手教程开局和第 1 关排除教程目标共用此种子。
const TUTORIAL_SEED = 1
let tutorialIds = null
// 教程里要找的那一种：第 1 关不再挑它（刚练完 3 个苹果，第 1 关又在同一个灶台上找苹果，像在重播）
function tutorialTargetIds() {
  if (!tutorialIds) {
    const level = buildLevel({ seed: TUTORIAL_SEED, phase: 'tutorial', mode: 'checklist' })
    tutorialIds = []
    level.items.forEach(function (item) {
      if (item.target && tutorialIds.indexOf(item.id) < 0) tutorialIds.push(item.id)
    })
  }
  return tutorialIds
}

// 杂物有多大比例优先放进对口的房间（错位/连找里是 100%）
const HOME_SHARE = 0.75

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

// 洗牌后依次挑 n 件，跳过和已挑的长得像的（目标之间互相不像）；chosen 是已经挑好的
function pickApart(rng, list, n, chosen) {
  const out = (chosen || []).slice()
  const bag = pick(rng, list, list.length)
  for (let i = 0; i < bag.length && out.length < n; i++) {
    if (!clashes(bag[i].id, out)) out.push(bag[i])
  }
  return out
}

// 杂物：种类洗牌后轮流发，每种随机 1~maxCopies 件，凑够 count 件（房子大，同种杂物可以有好几件）。
function clutterFrom(rng, pool, count, maxCopies) {
  const out = []
  if (!pool.length || count <= 0) return out
  const bag = pick(rng, pool, pool.length)
  let i = 0
  while (out.length < count && i < 5000) {
    const def = bag[i % bag.length]
    const copies = 1 + Math.floor(rng() * maxCopies)
    for (let c = 0; c < copies && out.length < count; c++) out.push(def)
    i++
  }
  return out
}

// 贴着地面的位置（地板、地上的帐篷里、盆栽脚边）只放能放地上的东西
function isFloor(spot) {
  return spot.kind === 'floor' || spot.ay < 0.1
}

function okFloor(def, spot) {
  return !isFloor(spot) || canFloor(def)
}

// 这件东西有几间对口的房间（any 算 7 间）
function homeCount(def) {
  if (!def.rooms) return 7
  return def.rooms[0] === 'any' ? 7 : def.rooms.length
}

function takeSpot(rng, spots, used, placed, prefer) {
  const options = []
  for (let i = 0; i < spots.length; i++) {
    if (used[i]) continue
    if (prefer && !prefer(spots[i])) continue
    options.push(i)
  }
  if (!options.length) return -1
  if (!placed.length) return options[Math.floor(rng() * options.length)]
  let best = options[0]
  let bestScore = -1
  for (let k = 0; k < options.length; k++) {
    const spot = spots[options[k]]
    let minD = 99
    for (let p = 0; p < placed.length; p++) {
      const dx = spot.x - placed[p].x
      const dy = spot.y - placed[p].y
      const d = dx * dx + dy * dy * 1.35
      if (d < minD) minD = d
    }
    const score = minD + rng() * 0.0008
    if (score > bestScore) {
      bestScore = score
      best = options[k]
    }
  }
  return best
}

// 目标偏向对口房间的概率：低关几乎都放对口的房间，高关放宽
function targetHomeShare(tierN) {
  return tierN <= 3 ? 0.9 : tierN <= 6 ? 0.75 : 0.6
}
// 前几关（第 1～3 关）要找的东西只放在一眼能看到的位置
const EASY_UNTIL = 2

// opts: { plan, tierN, strict（普通物品必须放对口房间）, pool（strict 时换种类用的备选杂物），
//   astray（[第 i 个目标是不是“放错房间”的]：只能放进它的 wrongRooms） }
// 要找的东西得能看见完整的一件：只放在露得全的位置（spot.show ≥ SHOW，house.js 量的），
// 身边 NEAR 米内不摆别的东西（不挤在一起），它和镜头之间也不摆东西（不被挡住）。
const SHOW = 0.9
const NEAR = 0.55
const AIM_HEIGHT = 0.1
const TAN_PITCH = Math.tan(PITCH)
function shows(s, def) {
  if (s.low) return false
  const v = def && isLong(def.id) ? s.showLong : s.show
  return v == null || v >= SHOW
}
// 这件东西在这个位置最多能显得多大（米）：按位置四周的空算（窗台只有十几厘米深，放不下小熊；笔顺着墙就放得下）
const ROT = {}
LAYOUT.forEach(function (d) { ROT[d.id] = d.rot })
function fitSpan(def, s) {
  const d = dimsOf(def.id)
  if (!d || !s.clear) return 1
  return fitItem(d, s.clear, ROT[s.room] || 0, YAW, 0, 99, false).scale * d.span
}
// 放得下：要找的东西至少显得 FIT_TARGET 米大，杂物至少 FIT_CLUTTER 米
const FIT_TARGET = 0.27
const FIT_CLUTTER = 0.22

// 沿镜头水平方向往前 t 米、横向偏 side 米；前方视线范围外的物品不参与遮挡。
function sightDistance(dx, dz) {
  const t = dx * Math.sin(YAW) + dz * Math.cos(YAW)
  const side = Math.abs(dx * Math.cos(YAW) - dz * Math.sin(YAW))
  return t > 0 && t < 1.6 && side < 0.42 ? t : Infinity
}

// b 放下以后会不会挤着或挡着 a
function crowds(a, b) {
  const dx = b.ax - a.ax
  const dz = b.az - a.az
  if (Math.abs(b.ay - a.ay) < 0.45 && Math.hypot(dx, dz) < NEAR) return true
  return b.ay + 0.45 > a.ay + AIM_HEIGHT + sightDistance(dx, dz) * TAN_PITCH
}

// 森林小屋的坐垫比帐篷地面高。目标不到常规瞄准高度时，按贴地视线给前方杂物限高。
// 只缩小已放好的杂物，不重新抽位置，避免后续物品和同局好友的布局变化。
function clearTentView(items) {
  items.forEach(function (target) {
    if (!target.target || target.home !== 'tent') return
    const model = dimsOf(target.id)
    if (!model || itemScale(target, model) * model.height >= AIM_HEIGHT) return
    items.forEach(function (item) {
      if (item.target || item.room !== target.room || item.home !== 'cushion') return
      const t = sightDistance(item.ax - target.ax, item.az - target.az)
      if (!Number.isFinite(t)) return
      const d = dimsOf(item.id)
      if (!d) return
      // 杂物靠近目标的一侧可用高度最小，用水平包围半径预留旋转后的纵深。
      const radius = Math.hypot(d.x, d.z) / 2
      const limit = (target.ay + t * TAN_PITCH - item.ay) / (d.height + radius * TAN_PITCH)
      const scale = itemScale(item, d)
      if (limit > 0 && limit < scale) item.size *= limit / scale
    })
  })
}

function placeItems(rng, opts, clutterDefs, targetDefs) {
  const plan = opts.plan
  const tierN = opts.tierN
  const spots = checklistSpots(opts.house)
  const used = []
  const placed = []
  const targetsAt = []
  // 先按 guard（不挤、不挡要找的东西）挑；要找的东西实在没位置再不管它（必须摆下），
  // 杂物（strict）没有合规的位置就不摆了——少一件杂物，也不能把要找的挤住、挡住
  function claim(tries, guard, strict, own) {
    const rounds = guard ? (strict ? [guard] : [guard, null]) : [null]
    for (let r = 0; r < rounds.length; r++) {
      for (let i = 0; i < tries.length; i++) {
        const g = rounds[r]
        const t = tries[i]
        const idx = takeSpot(own || rng, spots, used, placed, g ? function (s) { return g(s) && (!t || t(s)) } : t)
        if (idx >= 0) {
          used[idx] = true
          placed.push(spots[idx])
          return spots[idx]
        }
      }
    }
    return null
  }
  function claimTarget(tries) {
    const spot = claim(tries, function (s) {
      return targetsAt.every(function (t) { return !crowds(t, s) && !crowds(s, t) })
    })
    if (spot) targetsAt.push(spot)
    return spot
  }
  function claimClutter(tries) {
    return claim(tries, function (s) {
      return targetsAt.every(function (t) { return !crowds(t, s) })
    }, true)
  }
  const roomIds = []
  spots.forEach(function (s) { if (roomIds.indexOf(s.room) < 0) roomIds.push(s.room) })
  const typeRooms = {}
  let roomsUsed = {}
  const info = { startRoom: '', nextRoom: '' }

  // —— 第 1 关 / 教程：前两个目标在开局房间一眼能看到的地方，其余在隔壁房间 ——
  if (plan.layout === 'pair' && targetDefs.length) {
    const first = targetDefs[0]
    const last = targetDefs[Math.min(2, targetDefs.length - 1)]
    // 开局镜头框得住的位置（spot.views 记着哪几间房的开局镜头能完整看到它）
    const shown = function (def, room) {
      return spots.filter(function (s) { return s.room === room && s.easy && s.views[room] && okFloor(def, s) }).length
    }
    const nextOk = function (def, room) {
      return spots.filter(function (s) { return s.room === room && s.easy && okFloor(def, s) }).length >= targetDefs.length - 2
    }
    const pairs = []
    roomIds.forEach(function (a) {
      if (a === 'hall' || shown(first, a) < 2) return
      neighborRooms(a).forEach(function (b) {
        if (!nextOk(last, b)) return
        // 隔壁有“开局镜头里一点都看不到”的位置最要紧（真得滑过去），其次两间都对口
        const hidden = spots.some(function (s) { return s.room === b && s.easy && !s.seen[a] && okFloor(last, s) })
        pairs.push({ a: a, b: b, w: (hidden ? 4 : 0) + (fitsRoom(first, a) ? 2 : 0) + (fitsRoom(last, b) ? 1 : 0) })
      })
    })
    const top = pairs.reduce(function (m, p) { return Math.max(m, p.w) }, 0)
    const best = pairs.filter(function (p) { return p.w === top })
    const pair = best.length ? best[Math.floor(rng() * best.length)] : null
    if (pair) {
      info.startRoom = pair.a
      info.nextRoom = pair.b
      const out = []
      const kinds = {}
      targetDefs.forEach(function (def, i) {
        let spot
        if (i < 2) {
          spot = claimTarget([
            function (s) { return s.room === pair.a && s.easy && shows(s, def) && s.views[pair.a] && okFloor(def, s) && fitSpan(def, s) >= FIT_TARGET && !kinds[s.kind] },
            function (s) { return s.room === pair.a && s.easy && shows(s, def) && s.views[pair.a] && okFloor(def, s) && !kinds[s.kind] },
            function (s) { return s.room === pair.a && s.easy && shows(s, def) && s.views[pair.a] && okFloor(def, s) },
            function (s) { return s.room === pair.a && s.easy && s.views[pair.a] && okFloor(def, s) },
          ])
          if (spot) kinds[spot.kind] = true
        } else {
          // 第 3 个：隔壁房间，最好开局镜头里看不到（要滑一下才看见）
          spot = claimTarget([
            function (s) { return s.room === pair.b && s.easy && shows(s, def) && !s.seen[pair.a] && okFloor(def, s) && fitSpan(def, s) >= FIT_TARGET },
            function (s) { return s.room === pair.b && s.easy && shows(s, def) && !s.seen[pair.a] && okFloor(def, s) },
            function (s) { return s.room === pair.b && s.easy && shows(s, def) && !s.views[pair.a] && okFloor(def, s) },
            function (s) { return s.room === pair.b && s.easy && shows(s, def) && okFloor(def, s) },
            function (s) { return s.room === pair.b && s.easy && okFloor(def, s) },
            function (s) { return s.room === pair.b && okFloor(def, s) },
          ])
        }
        out.push(spot)
      })
      return finish(out)
    }
  }

  // —— 要找的东西：同一种的几个分在不同房间，不同种类也轮流占房间，逼玩家把整栋房子逛一遍 ——
  function targetSpot(def) {
    const base = function (s) { return s.open && shows(s, def) && (tierN > EASY_UNTIL || s.easy) && okFloor(def, s) && fitSpan(def, s) >= FIT_TARGET }
    const t = typeRooms[def.id] || (typeRooms[def.id] = {})
    const wantDeep = plan.deepTargets || rng() < plan.deep
    const wantHome = rng() < targetHomeShare(tierN)
    const fresh = function (s) { return !t[s.room] && !roomsUsed[s.room] }
    const mine = function (s) { return !t[s.room] }
    const want = []
    if (wantDeep && wantHome) want.push(function (s) { return s.deep && fitsRoom(def, s.room) })
    if (wantDeep) want.push(function (s) { return s.deep })
    if (wantHome) want.push(function (s) { return fitsRoom(def, s.room) })
    want.push(function () { return true })
    const tries = []
    want.forEach(function (w, i) {
      tries.push(function (s) { return base(s) && fresh(s) && w(s) })
      tries.push(function (s) { return base(s) && mine(s) && w(s) })
      // 深藏口味（要找的全放在藏得深的位置）：宽裕的深位置用完了，窄一点的深位置也行（东西会小一点），再不行才放浅处
      if (plan.deepTargets && i === 1) {
        tries.push(function (s) { return s.open && shows(s, def) && okFloor(def, s) && s.deep && mine(s) && fitSpan(def, s) >= FIT_CLUTTER })
      }
    })
    tries.push(base)
    tries.push(function (s) { return s.open && !s.low && okFloor(def, s) })
    tries.push(function (s) { return okFloor(def, s) })
    tries.push(null)
    const spot = claimTarget(tries)
    if (spot) {
      t[spot.room] = true
      roomsUsed[spot.room] = true
      if (Object.keys(roomsUsed).length >= roomIds.length) roomsUsed = {}
    }
    return spot
  }
  // 放错房间的目标：只放进 wrongRooms（一眼就不对的屋），每次尽量换一间
  function astraySpot(def) {
    const wrong = function (s) { return def.wrongRooms.indexOf(s.room) >= 0 && okFloor(def, s) }
    const base = function (s) { return s.open && shows(s, def) && (tierN > EASY_UNTIL || s.easy) && wrong(s) && fitSpan(def, s) >= FIT_TARGET }
    const spot = claimTarget([function (s) { return base(s) && !roomsUsed[s.room] }, base, wrong])
    if (spot) {
      roomsUsed[spot.room] = true
      if (Object.keys(roomsUsed).length >= roomIds.length) roomsUsed = {}
    }
    return spot
  }
  return finish(targetDefs.map(function (def, i) {
    return opts.astray && opts.astray[i] ? astraySpot(def) : targetSpot(def)
  }))

  // —— 杂物：大部分放进对口的房间；地板位只给能放地上的；错位模式里普通物品一律放对 ——
  function finish(targetSpots) {
    // 大关的彩蛋宝箱：给它留一个露得全、藏得深一点的位置（和要找的东西一样不挤不挡）。
    // 用单独的随机数、不管宝箱还在不在都留位置：宝箱开过以后重玩，屋里别的东西还在老地方
    let chestSpot = null
    if (opts.chest) {
      const own = mulberry32((opts.seed ^ 0x51ed) >>> 0)
      const free = function (s) { return targetsAt.every(function (t) { return !crowds(t, s) && !crowds(s, t) }) }
      chestSpot = claim([
        function (s) { return s.open && shows(s) && s.deep },
        function (s) { return s.open && shows(s) },
      ], free, true, own)
      if (chestSpot) targetsAt.push(chestSpot)
    }
    let backups = null
    const clutterSpots = clutterDefs.map(function (def, i) {
      const wantDeep = tierN > 0 && rng() < plan.deep
      const wantHome = opts.strict || rng() < HOME_SHARE
      const homeOk = function (d) { return function (s) { return fitsRoom(d, s.room) && okFloor(d, s) } }
      const roomy = function (s) { return fitSpan(def, s) >= FIT_CLUTTER }
      const tries = []
      if (wantHome) {
        if (wantDeep) tries.push(function (s) { return s.deep && roomy(s) && homeOk(def)(s) })
        tries.push(function (s) { return roomy(s) && homeOk(def)(s) })
      }
      if (!opts.strict) {
        if (wantDeep) tries.push(function (s) { return s.deep && roomy(s) && okFloor(def, s) })
        tries.push(function (s) { return roomy(s) && okFloor(def, s) })
      }
      // 实在没有宽裕的位置：先找勉强放得下的（缩到最小也不戳墙），再不行才随便放（对口房间 / 哪儿都行）
      const snug = function (s) { return fitSpan(def, s) >= 0.2 }
      if (wantHome) tries.push(function (s) { return snug(s) && homeOk(def)(s) })
      if (!opts.strict) tries.push(function (s) { return snug(s) && okFloor(def, s) })
      if (wantHome) tries.push(homeOk(def))
      if (!opts.strict) tries.push(function (s) { return okFloor(def, s) })
      let spot = claimClutter(tries)
      if (!spot && opts.strict && opts.pool && opts.pool.length) {
        // 对口房间满了：换一种还有对口空位的普通物品（错位关里屋子本身必须看着“正常”）
        if (!backups) backups = pick(rng, opts.pool, opts.pool.length)
        for (let k = 0; k < backups.length && !spot; k++) {
          spot = claimClutter([homeOk(backups[k])])
          if (spot) clutterDefs[i] = backups[k]
        }
      }
      return spot || claimClutter([function (s) { return okFloor(def, s) }, null])
    })
    return { targets: targetSpots, clutter: clutterSpots, info: info, chest: chestSpot }
  }
}

function lay(rng, plan, tierN, def, anchor, target) {
  anchor = anchor || { x: 0.5, y: 0.62, v: 0.6, kind: 'floor', ax: 0.1, ay: 0.05, az: -0.4 }
  const depth = 0.9 + 0.12 * Math.min(1, anchor.v || 0.5)
  // 要找的东西比杂物大一圈；前几关差得更明显（好找）
  const boost = target ? (tierN <= 0 ? 1.2 : tierN <= 3 ? 1.14 : 1.08) : 0.9
  const spin = (rng() - 0.5) * 0.28
  const pose = poseFor(def.id, anchor)
  return {
    id: def.id,
    name: def.name,
    role: def.role,
    src: def.src,
    x: clamp(anchor.x + (rng() - 0.5) * 0.012, 0.06, 0.94),
    y: clamp(anchor.y + (rng() - 0.5) * 0.01, 0.16, 0.95),
    // 不再随机抖动位置：位置都经过“看得见、点得到”的检查，抖动会把物品推到柜子侧板后面
    ax: anchor.ax,
    ay: anchor.ay,
    az: anchor.az,
    // 平躺的东西在台面上随手转个角度；立着的端端正正（不再歪着身子）
    rot: pose === 'lie' ? spin * 4 : 0,
    pose: pose,
    scale: Math.max(0.7, plan.scale * boost * depth * (0.97 + rng() * 0.06)),
    // 大小档（items.js）：钥匙小一点、雨伞大一点；view.spriteHeight 再乘上它
    size: def.size || 1,
    target: target,
    mine: false,
    depth: anchor.v || 0.5,
    home: anchor.kind || 'floor',
    room: anchor.room || '',
    sit: true,
  }
}

// 接力：朋友（b）分到的不少于一半，所以 a 拿少的那一半
function assignMine(placed, mode, seat) {
  const targets = placed.filter(function (item) { return item.target })
  const half = Math.floor(targets.length / 2)
  targets.forEach(function (item, index) {
    if (mode === 'relay') item.mine = seat === 'b' ? index >= half : index < half
    else item.mine = true
  })
}

function buildLevel(opts) {
  const seed = (typeof opts.seed === 'number' ? opts.seed : hashString(String(opts.seed))) >>> 0
  const rng = mulberry32(seed)
  const phase = opts.phase || 'formal'
  const tutorial = phase === 'tutorial'
  const tier = opts.tier || getTier(0)
  // 教程关固定是清单玩法
  const mode = tutorial ? 'checklist' : opts.mode
  const seat = opts.seat === 'b' ? 'b' : 'a'
  // 这关用哪栋房子（调用方按关数/日期定；没给就按 phase 取默认，教程固定第一栋）
  const house = tutorial ? houseFor({ phase: 'tutorial' }) : (opts.house || houseFor({ phase: phase }))
  const normals = byRole('normal')
  // 错位/连找里，长得就像“不该在屋里”的东西（贝壳、蘑菇、皇冠、玩偶…）不拿来当杂物，免得玩家分不清
  const plainNormals = normals.filter(function (item) { return !item.odd })
  // 房子里有同款 3D 摆件的（台灯、盆栽、地球仪…）不当清单/接力的目标
  const targetPool = normals.filter(function (item) { return !item.prop })
  const foreigners = byRole('foreign')
  const plan = tutorial ? TUTORIAL_PLAN : planFor(tier)
  const tierN = plan.tier
  let targetDefs = []
  let clutterDefs = []
  let strictPool = null
  // 第 i 个目标是不是“放错房间的家里东西”（不速之客第 3 关起）
  const astray = []

  // 杂物不能和要找的东西长得像
  const unlike = function (pool, targets) {
    return pool.filter(function (item) { return !clashes(item.id, targets) })
  }
  // 挑目标种类：低关优先挑“对口房间够多”的（每个副本都能放进对口的房间）；第 1 关/教程挑两间相邻房间都对口的
  const chooseTypes = function (n, copies) {
    // 第 1 关（教程以外）不挑教程找过的那种
    const skip = !tutorial && tierN === 0 ? tutorialTargetIds() : []
    const pool = skip.length ? targetPool.filter(function (def) { return skip.indexOf(def.id) < 0 }) : targetPool
    let rich = pool
    if (plan.layout === 'pair') {
      rich = pool.filter(function (def) {
        return ['kitchen', 'living', 'study', 'bath', 'bedroom', 'kids'].some(function (a) {
          return fitsRoom(def, a) && neighborRooms(a).some(function (b) { return fitsRoom(def, b) })
        })
      })
    } else if (tierN <= 3) {
      rich = pool.filter(function (def) { return homeCount(def) >= copies })
    }
    return pickApart(rng, pool, n, pickApart(rng, rich, n))
  }

  if (mode === 'rush' || mode === 'mismatch') {
    const count = mode === 'rush' ? rushTargetCount(tier, foreigners.length) : foreignTargetCount(tier, foreigners.length)
    targetDefs = pick(rng, foreigners, count)
    const extra = mode === 'mismatch' ? mismatchCounts(tier).astray : 0
    if (extra > 0) {
      // 放错房间的：只从 items.js 标了 wrongRooms 的里挑，和外来物、彼此都不像
      const wrongPool = normals.filter(function (def) { return def.wrongRooms && !def.odd && !def.prop })
      const chosen = pickApart(rng, wrongPool, targetDefs.length + extra, targetDefs).slice(targetDefs.length)
      chosen.forEach(function (def) {
        astray[targetDefs.length] = true
        targetDefs.push(def)
      })
    }
    // 杂物里不会有和目标同种/长得像的（放错房间的锅在浴室，厨房里就不再摆锅，免得点哪个都犹豫）
    strictPool = unlike(plainNormals, targetDefs)
    clutterDefs = clutterFrom(rng, strictPool, Math.max(0, plan.total - targetDefs.length), 3)
  } else {
    const foreignClutter = tutorial ? 0 : Math.min(foreigners.length, Math.round((tier.likeness || 0) * 5))
    let types
    if (mode === 'checklist') {
      // 清单：挑 plan.types 样，每样 plan.copies 个
      types = chooseTypes(plan.types, plan.copies)
      targetDefs = []
      types.forEach(function (def) {
        for (let c = 0; c < plan.copies; c++) targetDefs.push(def)
      })
    } else {
      types = chooseTypes(mode === 'relay' ? relayTargetCount(tier) : tier.targets, 1)
      targetDefs = types
    }
    // 掺几个外来物当杂物（和目标长得像的不掺，可能凑不满），剩下的用普通物品补齐
    const foreignDefs = pick(rng, unlike(foreigners, types), foreignClutter)
    const normalClutter = Math.max(0, plan.total - targetDefs.length - foreignDefs.length)
    clutterDefs = clutterFrom(rng, unlike(normals, types), normalClutter, 3).concat(foreignDefs)
  }

  // 所有模式都摆进 3D 房子
  // 大关（正式关的清单）藏一个彩蛋宝箱
  const bossChest = mode === 'checklist' && phase === 'formal' && plan.flavor === 'boss'
  const spots = placeItems(rng, { plan: plan, tierN: tierN, strict: !!strictPool, pool: strictPool, astray: astray, house: house, chest: bossChest, seed: seed }, clutterDefs, targetDefs)
  const placed = targetDefs.map(function (def, i) {
    const item = lay(rng, plan, tierN, def, spots.targets[i], true)
    if (astray[i]) item.astray = true
    return item
  })
    .concat(clutterDefs.map(function (def, i) { return spots.clutter[i] ? lay(rng, plan, tierN, def, spots.clutter[i], false) : null }).filter(Boolean))
  if (house === 'forest') clearTentView(placed)
  // 宝箱：不在清单上，点到就开（opts.chest === false：这关的宝箱已经开过了，不再摆）
  if (spots.chest && opts.chest !== false) {
    const chest = lay(mulberry32((seed ^ 0x51ed) >>> 0), plan, tierN, { id: 'chest', name: '宝箱', role: 'bonus' }, spots.chest, false)
    chest.bonus = true
    chest.scale = Math.max(chest.scale, 1)
    placed.push(chest)
  }
  // 座位只决定哪些目标归你，不能再消耗随机数，否则两个人看到的不是同一张桌子。
  assignMine(placed, mode, seat)
  placed.forEach(function (item, index) {
    item.uid = item.id + '-' + index
    item.layer = index
  })
  const objective = objectiveFor(mode, seat, phase, mode === 'checklist' ? plan : null, targetDefs[0] && targetDefs[0].name, astray.length)
  const lenient = plan.mistakes >= 90

  const level = {
    seed: seed,
    house: house,
    mode: mode,
    phase: phase,
    seat: seat,
    objective: objective,
    // 清单的小故事（开场卡片的大字；没有就用 objective）
    story: mode === 'checklist' && !tutorial ? storyFor(seed, targetDefs.map(function (d) { return d.name }).filter(function (n, i, all) { return all.indexOf(n) === i }), plan.flavor) : '',
    rule: mode === 'checklist' ? (lenient ? '点错也没关系' : '只能点错 ' + plan.mistakes + ' 次') : tier.rule,
    tierName: tutorial ? '教程' : tier.name,
    flavor: mode === 'checklist' ? plan.flavor : '',
    time: tutorial ? plan.time : levelTime(tier, mode, seat),
    maxMistakes: mode === 'checklist' ? plan.mistakes : tier.maxMistakes,
    timePenalty: tutorial ? 0 : tier.timePenalty,
    showMistakes: mode === 'checklist' ? !lenient : tier.showMistakes,
    overlap: 0,
    roomScale: checklistRoomScale(tier),
    items: placed,
  }
  // 教程引导用：开局房间、隔壁房间、开局能看到的两个、要滑过去找的最后一个
  if (tutorial && placed.length >= 3) {
    level.tutorial = {
      startRoom: spots.info.startRoom || placed[0].room,
      nextRoom: spots.info.nextRoom || placed[2].room,
      firstUids: [placed[0].uid, placed[1].uid],
      lastUid: placed[2].uid,
    }
  }
  return level
}

module.exports = {
  foreignTargetCount, guestSeed, buildLevel, objectiveFor, checklistTime, levelTime, checklistRoomScale, checklistClutterBudget,
  isFloor, TUTORIAL_PLAN, TUTORIAL_SEED, tutorialTargetIds,
}
