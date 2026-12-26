const { PARTS } = require('./toys')
const { dayKey } = require('../game/progress')
const { mulberry32, hashString, shuffle } = require('../game/rng')

const ROOMS = ['甜品厨房', '玩具车站', '贝壳港湾', '林间花房', '雪山木屋', '星空阁楼']
const MUSIC = ['sweet', 'classic', 'beach', 'forest', 'snow', 'city']
const TYPES = ['fridge', 'drawer', 'wardrobe', 'cushion', 'blanket', 'pot', 'chest']
const CLUES = ['有雪花的门，里面凉飕飕', '窗下有个小把手，拉出来瞧瞧', '两扇木门把衣服藏得很好', '坐下前，先把软垫翻起来', '谁把毯子铺得这么整齐？', '有片叶子在晃，挪挪它的家', '金色搭扣后面，藏着小秘密']
const EMPTY = ['凉气跑出来啦', '有张纸条，画着狗爪', '衣架晃了两下', '只剩一小撮猫毛', '被窝还暖乎乎的', '一颗种子滚走了', '原来是个空箱子']
const EPISODES = [
  { id: 'cake', room: 0, guest: 'penguin', title: '消失的生日蛋糕', gift: '生日蛋糕', line: '朋友快到了，我的蛋糕还没做好！', end: '原来大家都没忘记我的生日！', spots: [0, 1, 3], paw: 6, action: 'tap', cue: '点亮蛋糕上的蜡烛' },
  { id: 'train', room: 1, guest: 'bear', title: '赶不上末班车', gift: '蒸汽火车', line: '小熊想回家，火车却散架了。', end: '呜——下一站，妈妈的怀抱！', spots: [6, 2, 4], paw: 5, action: 'down', cue: '向下拉响汽笛' },
  { id: 'boat', room: 2, guest: 'rabbit', title: '给鲸鱼送封信', gift: '邮差帆船', line: '风来了！帮我把信送到海那头。', end: '鲸鱼回信了，一串蓝色的泡泡！', spots: [1, 4, 5], paw: 0, action: 'right', cue: '向右推小船出港' },
  { id: 'mill', room: 3, guest: 'chick', title: '山谷里的风铃', gift: '铃铛风车', line: '风铃不响，小鸡找不到回家的路。', end: '听到了！风把妈妈也带来了。', spots: [5, 3, 2], paw: 1, action: 'spin', cue: '绕着花芯转动风车' },
  { id: 'tree', room: 4, guest: 'bear', title: '圣诞树停电了', gift: '许愿树', line: '星星亮起来，雪橇才能找到我们。', end: '屋顶传来一阵细细的铃声。', spots: [4, 6, 0], paw: 3, lock: 1, action: 'pattern', pattern: [0, 2, 1], cue: '照灯串顺序点亮' },
  { id: 'music', room: 0, guest: 'rabbit', title: '八音盒的舞会', gift: '芭蕾八音盒', line: '舞鞋藏好了，谁来替我上发条？', end: '小兔踮起脚尖，转了第一圈。', spots: [2, 1, 6], paw: 4, lock: 2, action: 'spin', cue: '绕着八音盒上发条' },
  { id: 'rocket', room: 5, guest: 'penguin', title: '去月亮上看雪', gift: '星际火箭', line: '天黑后，月光会照出燃料。', end: '从月亮看地球，像一颗蓝糖！', spots: [6, 5, 2], paw: 1, moon: 2, action: 'hold', cue: '按住火箭，蓄满发射' },
  { id: 'garden', room: 3, guest: 'chick', title: '睡懒觉的花', gift: '魔法花园', line: '小花睡过了头，快给它浇点水。', end: '开花啦！第一朵留给你。', spots: [3, 0, 5], paw: 2, lock: 2, action: 'pattern', pattern: [1, 0, 2], cue: '跟着水滴的顺序浇花' },
  { id: 'snowman', room: 4, guest: 'rabbit', title: '雪人怕冷吗', gift: '围巾雪人', line: '雪人说它不冷，鼻尖却冻红了。', end: '它把围巾分了一半给小兔。', spots: [2, 0, 4], paw: 6, moon: 2, action: 'up', cue: '向上推，扶正雪人的礼帽' },
  { id: 'light', room: 2, guest: 'penguin', title: '雾里的灯塔', gift: '小小灯塔', line: '小船迷路了，夜里的透镜会发亮。', end: '海面亮起一排平安归来的灯。', spots: [1, 3, 6], paw: 5, moon: 1, lock: 2, action: 'spin', cue: '绕塔顶转动探照灯' },
  { id: 'balloon', room: 5, guest: 'bear', title: '追上那朵云', gift: '热气球', line: '想摘一朵云，做一张会飞的床。', end: '风把我们送到星星身边了！', spots: [5, 4, 2], paw: 3, lock: 1, moon: 2, action: 'hold', cue: '按住气球，装满热空气' },
  { id: 'carousel', room: 1, guest: 'chick', title: '午夜游乐园', gift: '旋转木马', line: '午夜的皇冠，能唤醒整座游乐园。', end: '多出来的那匹小马，是留给你的！', spots: [4, 1, 6], paw: 2, moon: 2, lock: 1, action: 'pattern', pattern: [2, 0, 1, 2], cue: '记住彩灯，唤醒木马' },
]

const ITEMS = []
EPISODES.forEach((episode, i) => {
  episode.items = [3 * i, 3 * i + 1, 3 * i + 2]
  ITEMS.push(...PARTS[episode.id])
})

function remix(episode, seed) {
  const rng = mulberry32(seed)
  const original = episode.spots.concat(episode.paw)
  const places = shuffle(rng, [0, 1, 2, 3, 4, 5, 6])
  const chosen = original.map((spot, i) => {
    const j = places.findIndex(v => v !== spot && (i !== 0 || !episode.spots.includes(v)))
    return places.splice(j, 1)[0]
  })
  return { ...episode, spots: chosen.slice(0, 3), paw: chosen[3], remix: true }
}

const SEASONS = [
  ['春日花市', '替春天凑一束会发光的花。', '花市开张了，送你第一束春光。', 7],
  ['夏日漂流', '趁浪花还没睡，把小船送进海。', '海风把夏天送到了远方。', 2],
  ['秋日风车', '转起风车，让枫叶飞过山谷。', '第一片红叶正落在你的手心。', 3],
  ['冬日初雪', '在雪化以前，给雪人戴上礼帽。', '这场雪，足够我们玩到明天。', 8],
]

function seasonOf(date = new Date()) {
  return Math.floor(((date.getMonth() + 10) % 12) / 3)
}

function seasonal(date = new Date()) {
  const season = seasonOf(date)
  const [title, line, end, index] = SEASONS[season]
  const day = dayKey(date)
  const order = shuffle(mulberry32(hashString('season-' + day)), [0, 1, 2, 3, 4, 5, 6])
  const { id, items, room, guest, action, cue, pattern } = EPISODES[index]
  return { id, items, room, guest, action, cue, pattern, title, line, end, day, season, spots: order.slice(0, 3) }
}

function illustration(ctx, images, index, x, y, size) {
  const atlas = images && images.prizes
  if (!atlas || !atlas.width || !atlas.height) return false
  const edge = atlas.width / 6
  ctx.drawImage(atlas, (index % 6) * edge, Math.floor(index / 6) * edge, edge, edge, x - size / 2, y - size / 2, size, size)
  return true
}

module.exports = { EPISODES, ROOMS, MUSIC, TYPES, CLUES, EMPTY, ITEMS, seasonOf, seasonal, illustration, remix }
