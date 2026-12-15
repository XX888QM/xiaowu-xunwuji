// 装修小屋的 3D：一间单独的客厅（后墙 + 左墙 + 地板，前面和右边敞开，和大房子里的房间一个样子），
// 按存档里摆上的风格（decor.on，见 js/game/decor.js）放家具。家具积木在 decor/pieces-a.js、pieces-b.js。
// 局部坐标和房间文件一样：房间 x∈[-2,2]、z∈[-1.6,1.6]，后墙 z=-1.6，左墙 x=-2，地板 y=0。
const { buildFloor, ROOM, WALL } = require('./house')
const A = require('./decor/pieces-a')
const B = require('./decor/pieces-b')
const PIECES = Object.assign({}, A, B)

// 墙纸、地板：没买是素的；买了按风格换颜色和花样
const WALLS = {
  none: { wall: '#F1E6D8', trim: '#FFFFFF' },
  cozy: { wall: '#FFE2C6', trim: '#FFFFFF', wainscot: '#E9B98A', wainscotH: 0.8 },
  beach: { wall: '#DDF2FF', trim: '#FFFFFF', wainscot: '#FFFFFF', wainscotH: 0.9, stripe: '#9ED8F5' },
  candy: { wall: '#FFE3EC', trim: '#FFFFFF', wainscot: '#C9F2DA', wainscotH: 0.7, dots: '#FFFFFF' },
}
const FLOORS = {
  none: { floor: '#E7D6BC', floorKind: 'plain' },
  cozy: { floor: '#E2A862', floor2: '#D49650', floorKind: 'wood' },
  beach: { floor: '#F6E7C8', floor2: '#EDD8AE', floorKind: 'wood' },
  candy: { floor: '#FFF0F4', floor2: '#DDF6E8', floorKind: 'tile' },
}

// 每样家具放在哪（底面中心 / 挂画是贴墙的底边中心）
// 沙发居中靠后墙；绿植在沙发左前方（盆不被扶手挡住），落地灯在沙发右边
const PLACES = {
  rug: [0, 0, 0.1],
  sofa: [0, 0, -1.12],
  table: [0, 0, 0.12],
  lamp: [1.5, 0, -1.15],
  plant: [-1.55, 0, -0.9],
  art: [0, 1.25, -1.6],
}

// on = { slotId: styleId }；preview = { slot, style }（试摆，没买也先摆上看看）
function buildDecorRoom(root, kit, on, preview) {
  const pick = function (slot) {
    if (preview && preview.slot === slot) return preview.style
    return on[slot] || ''
  }
  const wallStyle = WALLS[pick('wall') || 'none']
  const floorStyle = FLOORS[pick('floor') || 'none']
  // 底座：一块厚木板托着整间房（像个小模型）
  kit.box(root, [ROOM.w + 0.5, 0.26, ROOM.d + 0.45], [-0.06, -0.3, 0.1], '#F2DDBE', { r: 0.06, cast: false })
  buildFloor(root, floorStyle, ROOM.w, ROOM.d)
  // 后墙、左墙
  kit.box(root, [ROOM.w + WALL, ROOM.h, WALL], [-WALL / 2, 0, -ROOM.d / 2 - WALL / 2], wallStyle.wall, { r: 0.012 })
  kit.box(root, [WALL, ROOM.h, ROOM.d], [-ROOM.w / 2 - WALL / 2, 0, 0], wallStyle.wall, { r: 0.012 })
  kit.box(root, [ROOM.w, 0.1, 0.05], [0, 0, -ROOM.d / 2 + 0.025], wallStyle.trim, { r: 0.008 })
  kit.box(root, [0.05, 0.1, ROOM.d], [-ROOM.w / 2 + 0.025, 0, 0], wallStyle.trim, { r: 0.008 })
  if (wallStyle.wainscot) {
    kit.box(root, [ROOM.w, wallStyle.wainscotH, 0.03], [0, 0, -ROOM.d / 2 + 0.015], wallStyle.wainscot, { r: 0.006 })
    kit.box(root, [0.03, wallStyle.wainscotH, ROOM.d], [-ROOM.w / 2 + 0.015, 0, 0], wallStyle.wainscot, { r: 0.006 })
  }
  if (wallStyle.stripe) {
    ;[1.5, 2.1].forEach(function (y) {
      kit.box(root, [ROOM.w, 0.08, 0.02], [0, y, -ROOM.d / 2 + 0.01], wallStyle.stripe, { r: 0.004, outline: false })
      kit.box(root, [0.02, 0.08, ROOM.d], [-ROOM.w / 2 + 0.01, y, 0], wallStyle.stripe, { r: 0.004, outline: false })
    })
  }
  if (wallStyle.dots) {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 3; j++) {
        kit.sphere(root, 0.05, [-1.75 + i * 0.58 + (j % 2) * 0.29, 1.15 + j * 0.5, -ROOM.d / 2 + 0.01], wallStyle.dots, { scale: [1, 1, 0.3], outline: false, seg: 10 })
      }
    }
  }
  // 窗开在左墙上（后墙留给沙发、挂画、落地灯）
  kit.windowPane(root, [-2, 1.05, 0.35], 1.0, 0.9, 'left')
  // 家具：地毯先摆（垫在最下面）
  ;['rug', 'sofa', 'table', 'lamp', 'plant', 'art'].forEach(function (slot) {
    const style = pick(slot)
    const build = style && PIECES[slot] && PIECES[slot][style]
    if (!build) return
    const g = new kit.THREE.Group()
    build(g, kit)
    const p = PLACES[slot]
    g.position.set(p[0], p[1] + (slot === 'table' && pick('rug') ? 0.024 : 0), p[2])
    root.add(g)
  })
  return root
}

// 存档摆设 + 试摆 → 一个 key（变了才重建 3D）
function decorKey(on, preview) {
  const parts = ['decor']
  Object.keys(on).sort().forEach(function (k) { parts.push(k + '=' + on[k]) })
  if (preview) parts.push('try:' + preview.slot + '=' + preview.style)
  return parts.join('|')
}

module.exports = { buildDecorRoom, decorKey, PIECES, PLACES }
