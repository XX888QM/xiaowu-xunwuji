function pack(id, name, extra) {
  return {
    id: id,
    name: name,
    targets: extra.targets,
    clutter: extra.clutter,
    time: extra.time,
    overlap: extra.overlap,
    scale: extra.scale,
    maxMistakes: extra.maxMistakes,
    timePenalty: extra.timePenalty,
    likeness: extra.likeness,
    showMistakes: extra.maxMistakes < 90,
    rule: extra.rule,
    blurb: extra.blurb,
  }
}

function row(name, targets, clutter, time, overlap, scale, maxMistakes, likeness, rule, blurb) {
  return {
    name: name,
    targets: targets,
    clutter: clutter,
    time: time,
    overlap: overlap,
    scale: scale,
    maxMistakes: maxMistakes,
    timePenalty: 0,
    likeness: likeness,
    rule: rule,
    blurb: blurb,
  }
}

// 一共 200 关（plan.js 的 LEVEL_COUNT）：前 8 关每关一档（新手坡），之后每 12 关升一档，第 129 关到顶，
// 再往后停在最后一档（清单玩法另有自己的慢坡和大关/轻松关，见 plan.js）。
// 池子见 items.js：normal 100、foreign 12。物品总数、清单的“几样×几个”另见 plan.js。
// mismatch 的目标只能从 foreign 抽。后段目标仍停在 11，
// 多出来的 foreign 让后面的错位关换着抽，不把前面的档位改少。
// checklist / relay / memory 的目标从 normal 抽，杂物用剩下的 normal，
// likeness 最多再掺 5 个 foreign。书桌档位的杂物加到 24，错位和连找也用这张表。
// 清单不改这里的 clutter：level.js 的 checklistClutterBudget 另加杂物，
// 第 1 档 +3，第 2 档起 +8 并逐档加到 +16，末档一共 40。
const STEPS = [
  row('顺手', 3, 5, 85, 0.04, 1.12, 99, 0, '点错也没关系', '东西大，时间也宽裕'),
  row('加压', 4, 6, 72, 0.16, 1, 3, 0.2, '只能点错 3 次', '要找的和屋里的都变多了'),
  row('重叠', 4, 7, 70, 0.24, 0.97, 3, 0.3, '只能点错 3 次', '东西更多，也开始互相挡住'),
  row('五样', 5, 8, 68, 0.3, 0.94, 3, 0.4, '只能点错 3 次', '一次要找出五样'),
  row('掺假', 5, 9, 66, 0.34, 0.91, 3, 0.5, '只能点错 3 次', '不该出现的东西混进来了'),
  row('六样', 6, 10, 64, 0.38, 0.89, 3, 0.55, '只能点错 3 次', '一次要找出六样'),
  row('半遮', 6, 11, 62, 0.42, 0.87, 3, 0.6, '只能点错 3 次', '不少目标被挡住一半'),
  row('七样', 7, 12, 60, 0.46, 0.85, 3, 0.65, '只能点错 3 次', '一次要找出七样'),
  row('混淆', 7, 13, 58, 0.5, 0.83, 3, 0.7, '只能点错 3 次', '很像的东西会来捣乱'),
  row('八样', 8, 14, 56, 0.54, 0.81, 3, 0.75, '只能点错 3 次', '一次要找出八样'),
  row('深埋', 8, 15, 54, 0.58, 0.79, 3, 0.8, '只能点错 3 次', '大半目标都被压住'),
  row('九样', 9, 16, 52, 0.62, 0.77, 3, 0.85, '只能点错 3 次', '一次要找出九样'),
  row('两错', 9, 17, 50, 0.66, 0.75, 2, 0.9, '只能点错 2 次', '只剩两次点错的机会'),
  row('十样', 10, 18, 48, 0.68, 0.73, 2, 0.95, '只能点错 2 次', '一次要找出十样'),
  row('铺满', 10, 19, 46, 0.7, 0.71, 2, 1, '只能点错 2 次', '屋里几乎被东西塞满'),
  row('十一样', 11, 20, 44, 0.72, 0.69, 2, 1, '只能点错 2 次', '一次要找出十一样'),
  row('露角', 11, 22, 42, 0.74, 0.67, 2, 1, '只能点错 2 次', '多数目标只露出一角'),
  row('咬紧', 11, 23, 41, 0.76, 0.64, 2, 1, '只能点错 2 次', '又小又密，屋里堆得更满'),
  row('无尽', 11, 24, 40, 0.78, 0.62, 2, 1, '只能点错 2 次', '之后每一关都是这个硬度'),
]

// 第 n 关（0 起）用第几档
function tierIndex(n) {
  const k = Math.max(0, n | 0)
  return Math.min(STEPS.length - 1, k < 8 ? k : 8 + Math.floor((k - 8) / 12))
}

function getTier(clears) {
  const n = Math.max(0, clears | 0)
  const index = tierIndex(n)
  const step = STEPS[index]
  const tier = pack(index, step.name, step)
  // 档位 id 封顶 18，n 是真实关数（不封顶）：清单后期的“口味”按它轮换（plan.js）
  tier.n = n
  return tier
}

function warmupTier() {
  return pack('warm', '热身', {
    targets: 3,
    clutter: 3,
    time: 60,
    overlap: 0.02,
    scale: 1.18,
    maxMistakes: 99,
    timePenalty: 0,
    likeness: 0,
    rule: '随便点，先认认这栋房子',
    blurb: '热身不计入过关次数',
  })
}

module.exports = { getTier, warmupTier, tierIndex, STEP_COUNT: STEPS.length }
