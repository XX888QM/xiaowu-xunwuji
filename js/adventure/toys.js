const PARTS = {
  cake: ['奶油', '蜡烛', '樱桃'],
  train: ['车轮', '烟囱', '车厢'],
  boat: ['桅杆', '船帆', '小旗'],
  mill: ['叶片', '花芯', '铃铛'],
  tree: ['松果', '星星', '彩球'],
  music: ['琴键', '发条', '舞鞋'],
  rocket: ['尾翼', '舷窗', '燃料'],
  garden: ['种子', '水壶', '花苞'],
  snowman: ['围巾', '胡萝卜', '礼帽'],
  light: ['灯泡', '透镜', '塔顶'],
  balloon: ['吊篮', '缆绳', '气囊'],
  carousel: ['木马', '彩旗', '皇冠'],
}

const RED = '#F04758'
const PINK = '#FF9FB0'
const GOLD = '#FFB431'
const LEMON = '#FFE86A'
const TEAL = '#02AEAA'
const BLUE = '#4884E4'
const SKY = '#9FEAFF'
const NAVY = '#304269'
const MILK = '#FFF8DC'
const LEAF = '#4ABD74'
const COCOA = '#925234'
const HALF = Math.PI / 2
const TAU = Math.PI * 2
const { sin, cos } = Math
const shapes = Object.create(null)
const models = Object.create(null)

function trinket(parent, kit, id, index) {
  if (!shapes[id] || !Number.isInteger(index) || !shapes[id][index]) throw new RangeError('没有这件藏物')
  const root = kit.group(parent)
  const piece = kit.group(root)
  shapes[id][index](piece, kit, true)
  const bounds = new kit.THREE.Box3().setFromObject(piece, true)
  piece.position.set(-(bounds.max.x + bounds.min.x) / 2, -bounds.min.y, -(bounds.max.z + bounds.min.z) / 2)
  return root
}

function toy(parent, kit, id) {
  if (!models[id]) throw new RangeError('没有这件摆件')
  const root = kit.group(parent)
  const pieces = []
  function part(i, base, xyz, size = 1, angle = 0) {
    const group = kit.group(base, xyz, angle)
    shapes[id][i](group, kit)
    group.scale.setScalar(size)
    pieces.push({ group, bit: 1 << i })
    return group
  }
  const move = models[id](root, kit, part)
  for (const group of root.children) {
    if (group.isGroup) group.traverse(o => { if (o.isMesh) o.castShadow = false })
  }
  function pose(t, mask, finish = -1, phase = 0) {
    for (const p of pieces) p.group.visible = !!(p.bit & mask)
    move(t, mask, finish, phase)
  }
  pose(0, 0)
  return { root, pose }
}

module.exports = { toy, trinket, PARTS }

function plate(g, k, r, color) {
  k.cyl(g, [r * 0.95, r, 0.056], [0, 0, 0], color, { seg: 32 })
  k.cyl(g, [r, r * 0.985, 0.025], [0, 0.056, 0], MILK, { seg: 32, outline: false })
}

function star(g, k, r, xyz, color) {
  const points = []
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5
    const s = i % 2 === 0 ? r : r * 0.55
    points.push([-s * sin(a), s * cos(a)])
  }
  k.extrude(g, points, 0.04, xyz, color)
}

function sparkle(g, k, xyz, size = 0.02) {
  k.sphere(g, size, xyz, '#FFFFFF', { outline: false, seg: 7, scale: [1, 1.35, 0.62] })
}

function fire(g, k, color) {
  k.lathe(g, [[0, 0], [0.05, 0.02], [0.065, 0.072], [0.046, 0.129], [0, 0.216]], [0, 0, 0], color,
    { seg: 12, emissive: '#FF6A10', double: false })
  k.sphere(g, 0.036, [0, 0.073, 0.043], LEMON, { scale: [0.9, 1.45, 0.6], seg: 8, emissive: '#FFE666', outline: false })
}

shapes.cake = [
  (g, k, loose) => {
    if (loose) {
      k.cyl(g, [0.133, 0.191, 0.135], [0, 0, 0], PINK, { seg: 16 })
      k.cyl(g, [0.195, 0.195, 0.04], [0, 0.111, 0], RED, { seg: 16 })
      k.lathe(g, [[0.166, 0], [0.19, 0.04], [0.15, 0.083], [0.155, 0.115], [0.079, 0.17], [0.079, 0.196], [0.003, 0.27]],
        [0, 0.147, 0], MILK, { seg: 16, double: false })
      return
    }
    k.cyl(g, [0.489, 0.48, 0.076], [0, 0, 0], MILK, { seg: 32 })
    for (let i = 0; i < 14; i++) {
      const a = i * TAU / 14
      k.sphere(g, 0.1, [sin(a) * 0.425, 0.036, cos(a) * 0.425], MILK,
        { scale: [1.1, i % 2 ? 0.79 : 1.15, 1.1], outline: false, seg: 10 })
    }
    k.cyl(g, [0.36, 0.34, 0.113], [0, 0.076, 0], PINK, { seg: 28 })
    k.cyl(g, [0.356, 0.33, 0.037], [0, 0.189, 0], MILK, { seg: 28 })
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8
      k.sphere(g, 0.059, [sin(a) * 0.39, 0.116, cos(a) * 0.39], i % 2 ? LEMON : RED, { seg: 9 })
    }
  },
  (g, k) => {
    k.cyl(g, [0.065, 0.065, 0.314], [0, 0, 0], TEAL, { seg: 14 })
    for (let i = 0; i < 3; i++) {
      k.cyl(g, [0.066, 0.066, 0.034], [0, 0.05 + 0.093 * i, 0], MILK, { rot: [0, 0, -0.33], outline: false, seg: 14 })
    }
    k.cyl(g, [0.013, 0.01, 0.055], [0, 0.314, 0], COCOA, { seg: 7 })
  },
  (g, k) => {
    for (const s of [-1, 1]) {
      k.sphere(g, 0.093, [s * 0.088, 0.082, 0], '#E22B47', { seg: 14 })
      sparkle(g, k, [s * 0.088 - 0.028, 0.124, 0.077])
      k.cyl(g, [0.012, 0.012, 0.169], [s * 0.043, 0.216, 0], COCOA, { center: true, rot: [0, 0, s * 0.54], seg: 7 })
    }
    k.sphere(g, 0.055, [0.06, 0.299, 0], LEAF, { scale: [1.42, 0.61, 0.5], rot: [-0.4, 0, 0.36], seg: 9 })
  },
]

models.cake = (g, k, part) => {
  plate(g, k, 0.607, TEAL)
  k.cyl(g, [0.481, 0.473, 0.26], [0, 0.081, 0], '#FFA652', { seg: 30 })
  k.cyl(g, [0.486, 0.486, 0.069], [0, 0.174, 0], RED, { seg: 30 })
  k.cyl(g, [0.49, 0.49, 0.034], [0, 0.211, 0], MILK, { seg: 30, outline: false })
  part(0, g, [0, 0.34, 0])
  const candle = part(1, g, [-0.099, 0, -0.079])
  const fruit = part(2, g, [0.113, 0, 0.134])
  const flame = k.group(candle, [0, 0.331, 0])
  fire(flame, k, GOLD)
  return (t, mask, f, p) => {
    candle.position.y = fruit.position.y = mask & 1 ? 0.563 : 0.34
    flame.visible = f >= 0 || p > 0
    flame.scale.setScalar((f >= 0 ? 1 : p) * (1 + 0.075 * sin(t * 17)))
    flame.rotation.z = 0.14 * sin(10 * t)
  }
}

function wheel(g, k) {
  k.cyl(g, [0.073, 0.073, 0.043], [0, 0, 0], NAVY, { rot: [HALF, 0, 0], center: true, seg: 16 })
  k.cyl(g, [0.057, 0.057, 0.049], [0, 0, 0], RED, { rot: [HALF, 0, 0], center: true, seg: 16 })
  k.box(g, [0.084, 0.018, 0.051], [0, 0, 0], MILK, { r: 0.004, center: true, outline: false })
  k.sphere(g, 0.032, [0, 0, 0], GOLD, { seg: 8 })
}

shapes.train = [
  wheel,
  (g, k) => {
    k.cyl(g, [0.039, 0.055, 0.142], [0, 0, 0], NAVY, { seg: 14 })
    k.cyl(g, [0.067, 0.067, 0.039], [0, 0.135, 0], RED, { seg: 14 })
    k.cyl(g, [0.045, 0.045, 0.005], [0, 0.174, 0], NAVY, { seg: 14, outline: false })
  },
  (g, k) => {
    k.box(g, [0.326, 0.158, 0.201], [0, 0.093, 0], GOLD)
    k.box(g, [0.295, 0.117, 0.19], [0, 0.247, 0], TEAL)
    for (const s of [-1, 1]) {
      k.box(g, [0.088, 0.08, 0.201], [s * 0.069, 0.266, 0], MILK, { r: 0.012 })
      k.cyl(g, [0.057, 0.057, 0.216], [s * 0.086, 0.057, 0], NAVY, { center: true, rot: [HALF, 0, 0], seg: 12 })
    }
    k.box(g, [0.344, 0.066, 0.243], [0, 0.358, 0], RED)
  },
]

models.train = (g, k, part) => {
  plate(g, k, 0.612, LEAF)
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16
    k.box(g, [0.055, 0.03, 0.25], [0.443 * sin(a), 0.08, 0.443 * cos(a)], COCOA, { rot: a, r: 0.004, outline: false })
  }
  for (const r of [0.355, 0.531]) k.torus(g, r, 0.016, [0, 0.115, 0], NAVY, { rot: [HALF, 0, 0] })
  const train = k.group(g)
  const engine = k.group(train, [0, 0.131, 0.443])
  k.box(engine, [0.445, 0.09, 0.217], [0, 0.1, 0], RED)
  k.box(engine, [0.183, 0.232, 0.208], [-0.112, 0.189, 0], TEAL)
  k.box(engine, [0.093, 0.1, 0.215], [-0.112, 0.277, 0], MILK)
  k.box(engine, [0.229, 0.07, 0.255], [-0.112, 0.406, 0], RED)
  k.cyl(engine, [0.102, 0.102, 0.242], [0.098, 0.268, 0], BLUE, { center: true, rot: [0, 0, -HALF], seg: 18 })
  k.sphere(engine, 0.056, [0.214, 0.273, 0], LEMON, { seg: 11 })
  const wheels = []
  for (const z of [-0.098, 0.098]) {
    for (const x of [-0.115, 0.115]) wheels.push(part(0, engine, [x, 0.073, z]))
  }
  part(1, engine, [0.11, 0.354, 0])
  part(2, train, [-0.443 * sin(1.039), 0.131, 0.443 * cos(1.039)], 1, -1.039)
  const steam = [0, 1, 2].map(() => {
    const puff = k.group(g)
    k.sphere(puff, 0.082, [0, 0, 0], '#FFFFFF', { seg: 10, outline: false, cast: false })
    return puff
  })
  function angle(s) {
    return 0.49 + 2.28 * (s - 0.43 * (1 - Math.exp(-s / 0.43)))
  }
  return (t, mask, f, p) => {
    const a = f < 0 ? 0.49 - sin(p * Math.PI) * 0.14 : angle(f)
    engine.position.y = mask & 1 ? 0.131 : 0.031
    train.rotation.y = a
    for (const w of wheels) w.rotation.z = -a * 0.443 / 0.073
    for (let i = 0; i < steam.length; i++) {
      const puff = steam[i]
      const u = (Math.max(0, f) * 1.21 + i / 3) % 1
      const start = f - u / 1.21
      puff.visible = start >= 0 && !!(mask & 2)
      const b = angle(Math.max(0, start))
      puff.position.set(0.443 * sin(b) + 0.11 * cos(b), 0.667 + u * 0.39, 0.443 * cos(b) - 0.11 * sin(b))
      puff.scale.setScalar(0.02 + sin(Math.PI * u) * (0.64 + 0.73 * u))
    }
  }
}

function pennant(g, k) {
  k.extrude(g, [[0, 0.012], [0.23, 0.079], [0, 0.16]], 0.02, [0, 0, -0.01], RED)
  k.sphere(g, 0.033, [0.054, 0.084, 0.022], LEMON, { seg: 8, scale: [1, 1, 0.5], outline: false })
}

shapes.boat = [
  (g, k) => {
    k.cyl(g, [0.036, 0.027, 0.708], [0, 0, 0], COCOA, { seg: 12 })
    k.sphere(g, 0.044, [0, 0.705, 0], GOLD, { seg: 10 })
    k.box(g, [0.699, 0.049, 0.044], [-0.067, 0.109, 0], COCOA)
  },
  (g, k) => {
    k.extrude(g, [[-0.43, 0.021], [-0.036, 0.021], [-0.036, 0.53]], 0.042, [0, 0, -0.022], MILK)
    k.extrude(g, [[0.036, 0.021], [0.336, 0.021], [0.036, 0.4]], 0.042, [0, 0, -0.022], TEAL)
    k.extrude(g, [[-0.339, 0.13], [-0.025, 0.13], [-0.025, 0.213], [-0.277, 0.213]], 0.079, [0, 0, -0.039], GOLD, { bevel: false, outline: false })
  },
  pennant,
]

models.boat = (g, k, part) => {
  plate(g, k, 0.565, BLUE)
  k.cyl(g, [0.538, 0.538, 0.016], [0, 0.081, 0], SKY, { seg: 32, outline: false })
  const ship = k.group(g, [0, 0.082, 0])
  k.lathe(ship, [[0.01, 0], [0.364, 0], [0.478, 0.081], [0.568, 0.205], [0, 0.205]], [0, 0, 0], RED,
    { seg: 24, double: false, scale: [1, 1, 0.44] })
  k.cyl(ship, [0.58, 0.58, 0.05], [0, 0.2, 0], MILK, { seg: 24, scale: [1, 1, 0.44] })
  for (const x of [-0.293, 0, 0.293]) {
    k.sphere(ship, 0.061, [x, 0.126, x ? 0.188 : 0.225], NAVY, { seg: 10, scale: [1, 1, 0.5] })
  }
  part(0, ship, [0, 0.245, 0])
  const sail = part(1, ship, [0, 0.245, 0])
  const flag = part(2, ship, [0, 0.245, 0])
  return (t, mask, f, p) => {
    const wind = f < 0 ? p : 1
    const glide = Math.max(0, f)
    ship.position.x = wind * cos(glide * 2.25) * 0.129
    ship.rotation.z = wind * sin(glide * 3.17) * 0.092
    ship.rotation.y = 0.12 + wind * sin(glide * 2.25) * 0.3
    sail.position.y = mask & 1 ? 0.373 : 0.251
    sail.scale.y = mask & 1 ? 0.82 + 0.18 * wind : 0.15
    sail.rotation.y = -0.32 * wind
    flag.position.set(mask & 1 ? 0 : -0.366, mask & 1 ? 0.771 : 0.246, mask & 1 ? 0 : 0.093)
    flag.rotation.y = -0.14 + 0.29 * sin(t * 8) * wind
  }
}

function bell(g, k) {
  k.torus(g, 0.046, 0.015, [0, 0, 0], COCOA)
  k.lathe(g, [[0.113, 0], [0.113, 0.028], [0.077, 0.076], [0.071, 0.119], [0.04, 0.155], [0, 0.162]], [0, -0.191, 0], GOLD, { seg: 14 })
  k.sphere(g, 0.045, [0, -0.183, 0], RED, { seg: 10 })
}

shapes.mill = [
  (g, k) => {
    for (let i = 0; i < 4; i++) {
      const a = HALF * i
      k.extrude(g, [[0.013, 0.04], [0.13, 0.316], [0.033, 0.396], [-0.082, 0.371], [-0.088, 0.28]], 0.043, [0, 0, 0],
        [RED, TEAL, LEMON, BLUE][i], { rot: [0, 0, a] })
      k.sphere(g, 0.038, [-0.292 * sin(a), 0.292 * cos(a), 0.049], MILK, { seg: 7, scale: [1, 1, 0.55], outline: false })
    }
  },
  (g, k) => {
    k.sphere(g, 0.119, [0, 0, 0], GOLD, { seg: 16, scale: [1, 1, 0.76] })
    for (const x of [-0.04, 0.04]) k.sphere(g, 0.014, [x, 0.01, 0.087], NAVY, { seg: 7, outline: false })
    sparkle(g, k, [-0.039, 0.059, 0.075], 0.018)
  },
  bell,
]

models.mill = (g, k, part) => {
  plate(g, k, 0.511, LEAF)
  k.cyl(g, [0.287, 0.21, 0.607], [0, 0.081, 0], MILK, { seg: 18 })
  k.cyl(g, [0.291, 0.273, 0.103], [0, 0.081, 0], TEAL, { seg: 18 })
  k.cone(g, 0.301, 0.269, [0, 0.664, 0], RED, { seg: 18 })
  k.box(g, [0.133, 0.212, 0.047], [0, 0.081, 0.267], NAVY)
  k.box(g, [0.141, 0.058, 0.048], [0.318, 0.498, 0], COCOA)
  const spindle = k.group(g, [0, 0.688, 0.288])
  k.cyl(spindle, [0.053, 0.053, 0.172], [0, 0, -0.048], COCOA, { rot: [HALF, 0, 0], center: true, seg: 10 })
  part(0, spindle, [0, 0, 0])
  part(1, spindle, [0, 0, 0.057])
  const chime = part(2, g, [0.388, 0.506, 0], 0.87)
  return (t, mask, f, p) => {
    const speed = f < 0 ? p * 0.3 : 1 - Math.exp(-f * 4)
    spindle.rotation.z = 0.643 - (f < 0 ? p * TAU : f * 5.8 * speed)
    chime.rotation.z = sin(t * 7) * speed * 0.425
  }
}

shapes.tree = [
  (g, k) => {
    k.sphere(g, 0.086, [0, 0.114, 0], COCOA, { scale: [1, 1.33, 0.9], seg: 10 })
    for (let i = 0; i < 7; i++) {
      const a = i * 2.47
      k.sphere(g, 0.044, [sin(a) * 0.064, 0.069 + i * 0.017, cos(a) * 0.061], '#C37C38', { seg: 7, scale: [1, 1.31, 1] })
    }
    k.cyl(g, [0.018, 0.015, 0.055], [0, 0.219, 0], LEAF, { seg: 6 })
  },
  (g, k) => star(g, k, 0.132, [0, 0, -0.02], LEMON),
  (g, k) => {
    for (let i = 0; i < 3; i++) {
      const x = 0.156 * (i - 1)
      k.sphere(g, 0.079, [x, 0, 0], [GOLD, RED, SKY][i], { seg: 11 })
      sparkle(g, k, [x - 0.029, 0.032, 0.058], 0.016)
      k.cyl(g, [0.025, 0.023, 0.026], [x, 0.069, 0], COCOA, { seg: 8 })
    }
  },
]

models.tree = (g, k, part) => {
  plate(g, k, 0.532, RED)
  k.cyl(g, [0.129, 0.129, 0.198], [0, 0.081, 0], COCOA, { seg: 13 })
  const lamps = [k.group(g), k.group(g)]
  for (let i = 0; i < 3; i++) {
    const r = 0.441 - i * 0.078
    const y = 0.217 + i * 0.181
    k.cyl(g, [r, 0.028, 0.35], [0, y, 0], ['#098878', '#08AB79', LEAF][i], { seg: 16 })
    k.cyl(g, [r * 0.56, 0.03, 0.186], [0, y + 0.177, 0], MILK, { seg: 16 })
    for (let j = 0; j < 6; j++) {
      const a = j * TAU / 6 + i * 0.4
      k.sphere(lamps[(j + i) % 2], 0.049, [(r - 0.06) * sin(a), y + 0.061, (r - 0.06) * cos(a)], LEMON,
        { emissive: '#FFCB48', outline: false, seg: 7, cast: false })
    }
  }
  for (const s of [-1, 1]) part(0, g, [s * 0.33, 0.152, 0.236], 0.74)
  const top = part(1, g, [0, 0.978, 0])
  part(2, g, [0, 0.319, 0.323])
  part(2, g, [0, 0.494, 0.249], 0.777)
  return (t, mask, f, p) => {
    top.rotation.y = f < 0 ? sin(p * TAU) * 0.64 : sin(f * 4) * 0.64
    lamps[0].visible = f < 0 ? p > 0.5 : sin(f * 6) > -0.64
    lamps[1].visible = f >= 0 && sin(f * 6) < 0.64
  }
}

shapes.music = [
  (g, k) => {
    for (let i = -3; i <= 3; i++) {
      k.box(g, [0.092, 0.046, 0.253], [i * 0.098, 0, 0], MILK, { r: 0.012 })
      if (i !== -1 && i !== 3) k.box(g, [0.047, 0.042, 0.161], [i * 0.098 + 0.049, 0.04, -0.042], NAVY, { r: 0.009 })
    }
  },
  (g, k) => {
    k.cyl(g, [0.034, 0.034, 0.21], [0.092, 0, 0], GOLD, { rot: [0, 0, HALF], center: true, seg: 11 })
    for (const y of [-0.071, 0.071]) k.torus(g, 0.066, 0.027, [0.22, y, 0], GOLD)
  },
  (g, k) => {
    for (const s of [-1, 1]) {
      const a = 0.27 * s
      k.sphere(g, 0.092, [s * 0.106, 0.069, 0], RED, { scale: [1, 0.77, 1.97], rot: a, seg: 14 })
      k.sphere(g, 0.062, [s * 0.098, 0.12, -0.039], PINK, { scale: [1, 0.5, 1.62], rot: a, seg: 10 })
      for (const j of [-1, 1]) k.sphere(g, 0.04, [s * 0.119 + j * 0.029, 0.138, 0.065], MILK, { seg: 8, scale: [1, 0.79, 0.7] })
    }
  },
]

models.music = (g, k, part) => {
  k.box(g, [0.931, 0.249, 0.811], [0, 0, 0], '#AC79DC', { r: 0.076 })
  k.box(g, [0.951, 0.044, 0.831], [0, 0.203, 0], GOLD)
  k.box(g, [0.898, 0.671, 0.109], [0, 0.205, -0.349], PINK, { r: 0.05 })
  k.sphere(g, 0.28, [0, 0.56, -0.295], SKY, { scale: [1.25, 1, 0.152], seg: 18 })
  star(g, k, 0.089, [0, 0.8, -0.212], LEMON)
  k.cyl(g, [0.263, 0.228, 0.091], [0, 0.244, -0.062], NAVY, { seg: 22 })
  const disc = k.group(g, [0, 0.331, -0.062])
  k.cyl(disc, [0.24, 0.24, 0.031], [0, 0, 0], MILK, { seg: 23 })
  const keys = part(0, g, [0, 0.247, 0.277])
  const winder = part(1, g, [0.456, 0.136, 0], 0.793)
  const shoes = part(2, disc, [0, 0.03, 0])
  return (t, mask, f, p) => {
    const beat = f < 0 ? 0 : Math.pow(Math.abs(sin(f * 5)), 1.4)
    winder.rotation.x = f < 0 ? TAU * p : -f * 3
    disc.rotation.y = f < 0 ? p * TAU : 2.51 * f + 0.176 * beat
    keys.position.y = 0.247 - beat * 0.022
    shoes.position.y = 0.03 + beat * 0.154
    shoes.rotation.z = beat * 0.19
  }
}

function lens(g, k) {
  k.torus(g, 0.112, 0.022, [0, 0, 0], GOLD)
  k.sphere(g, 0.11, [0, 0, 0], BLUE, { scale: [1, 1, 0.39], seg: 15 })
  sparkle(g, k, [-0.035, 0.033, 0.04], 0.031)
}

shapes.rocket = [
  (g, k) => {
    k.extrude(g, [[0, 0.029], [0.136, -0.069], [0.197, -0.069], [0.162, 0.149], [0.02, 0.244]], 0.093, [0, 0, -0.046], RED)
    k.box(g, [0.082, 0.052, 0.119], [0.165, -0.082, 0], GOLD)
  },
  lens,
  (g, k) => {
    k.cyl(g, [0.093, 0.093, 0.266], [0, 0, 0], TEAL, { seg: 15 })
    k.sphere(g, 0.092, [0, 0.265, 0], LEMON, { seg: 11 })
    k.cyl(g, [0.075, 0.064, 0.06], [0, -0.059, 0], NAVY, { seg: 12 })
    k.cyl(g, [0.095, 0.095, 0.04], [0, 0.061, 0], MILK, { seg: 15 })
  },
]

models.rocket = (g, k, part) => {
  plate(g, k, 0.459, NAVY)
  const ship = k.group(g)
  k.lathe(ship, [[0, 0], [0.144, 0], [0.219, 0.194], [0.22, 0.371], [0.166, 0.545], [0, 0.545]], [0, 0, 0], MILK,
    { seg: 25, double: false })
  k.lathe(ship, [[0, 0], [0.174, 0], [0.146, 0.091], [0.089, 0.182], [0, 0.264]], [0, 0.535, 0], RED, { seg: 25, double: false })
  k.cyl(ship, [0.113, 0.073, 0.081], [0, -0.081, 0], NAVY, { seg: 14 })
  for (const s of [-1, 1]) {
    part(0, ship, [s * 0.157, 0, 0], 1, s > 0 ? 0 : Math.PI)
    part(2, ship, [s * 0.228, 0.01, -0.119], 0.936)
  }
  part(1, ship, [0, 0.352, 0.198])
  const flame = k.group(ship, [0, -0.058, 0])
  fire(flame, k, GOLD)
  flame.rotation.x = Math.PI
  return (t, mask, f, p) => {
    const lift = f < 0 ? 0 : 1 - Math.exp(-f * f * 3.9)
    const rise = f < 0 || !g.userData.launch ? 0 : 1.32 * (1 - Math.exp(-2.3 * f * f))
    ship.position.y = 0.164 + rise + lift * (0.163 + sin(f * 4.8) * 0.022)
    ship.rotation.z = f < 0 ? p * sin(t * 32) * 0.026 : lift * sin(f * 3.2) * 0.119
    flame.visible = f >= 0
    flame.scale.set(1.33, lift * (0.619 + 0.095 * sin(f * 30)), 1.33)
  }
}

shapes.garden = [
  (g, k) => {
    k.sphere(g, 0.093, [0, 0.041, 0], '#C0833C', { scale: [1.02, 0.64, 0.86], seg: 11 })
    for (const s of [-1, 1]) {
      k.sphere(g, 0.078, [s * 0.063, 0.139, 0], LEAF, { scale: [1.19, 0.57, 0.45], rot: [0, 0, s * 0.56], seg: 10 })
    }
  },
  (g, k) => {
    k.cyl(g, [0.136, 0.124, 0.191], [0, 0, 0], TEAL, { seg: 15 })
    k.torus(g, 0.091, 0.024, [-0.116, 0.137, 0], TEAL)
    k.cyl(g, [0.052, 0.031, 0.254], [0.181, 0.141, 0], TEAL, { center: true, rot: [0, 0, -0.744], seg: 11 })
    k.cyl(g, [0.063, 0.079, 0.053], [0.266, 0.235, 0], GOLD, { center: true, rot: [0, 0, -0.744], seg: 11 })
    star(g, k, 0.048, [0, 0.093, 0.103], LEMON)
  },
  (g, k) => {
    k.sphere(g, 0.124, [0, 0.122, 0], RED, { scale: [0.87, 1.121, 0.92], seg: 14 })
    for (const s of [-1, 1]) {
      k.sphere(g, 0.074, [s * 0.072, 0.105, 0], PINK, { scale: [1, 1.53, 1], rot: [0, 0, -s * 0.385], seg: 9 })
    }
    k.cyl(g, [0.049, 0.105, 0.062], [0, -0.013, 0], LEAF, { seg: 11 })
  },
]

models.garden = (g, k, part) => {
  plate(g, k, 0.591, TEAL)
  const pot = k.group(g, [0.112, 0.081, 0])
  k.cyl(pot, [0.249, 0.317, 0.29], [0, 0, 0], RED, { seg: 20 })
  k.cyl(pot, [0.342, 0.342, 0.078], [0, 0.24, 0], GOLD, { seg: 20 })
  k.cyl(pot, [0.304, 0.304, 0.013], [0, 0.317, 0], COCOA, { seg: 20 })
  part(0, pot, [0.142, 0.328, 0.108], 0.827)
  const water = part(1, g, [-0.366, 0.082, 0.068], 0.74)
  const stem = k.group(pot, [-0.047, 0.327, -0.026])
  k.cyl(stem, [0.029, 0.022, 0.435], [0, 0, 0], LEAF, { seg: 8 })
  const bud = part(2, stem, [0, 0.405, 0])
  const bloom = k.group(stem, [0, 0.447, 0])
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7
    k.sphere(bloom, 0.111, [-0.172 * sin(a), 0.172 * cos(a), 0], i % 2 ? RED : PINK,
      { scale: [0.92, 1.28, 0.55], rot: [0, 0, a], seg: 11 })
  }
  k.sphere(bloom, 0.134, [0, 0, 0.042], LEMON, { seg: 13 })
  for (const s of [-1, 1]) {
    k.sphere(bloom, 0.023, [s * 0.054, 0.025, 0.165], NAVY, { seg: 8 })
    k.sphere(stem, 0.103, [s * 0.122, 0.173, 0], LEAF, { scale: [1.58, 0.713, 0.51], rot: [-0.5, 0, s * 0.41], seg: 10 })
  }
  const drops = [0, 1, 2].map(() => {
    const drop = k.group(g)
    k.sphere(drop, 0.028, [0, 0, 0], BLUE, { scale: [1, 1.45, 1], seg: 8 })
    return drop
  })
  return (t, mask, f, p) => {
    const pour = f < 0 ? p : Math.max(0, 1 - Math.max(0, f - 0.68) * 2.6)
    const grow = Math.min(1, Math.max(0, (f - 0.322) * 1.68))
    water.position.set(-0.366 - 0.044 * pour, 0.082 + 0.633 * pour, 0.068)
    water.rotation.z = -1.62 * pour
    for (let i = 0; i < drops.length; i++) {
      const u = (Math.max(0, f) * 3.6 + i / 3) % 1
      drops[i].visible = f >= 0 && f < 0.679 && !!(mask & 2)
      drops[i].position.set(-0.241 + u * 0.142, 0.507 - u * u * 0.095, 0.078)
    }
    stem.visible = !!(mask & 4)
    stem.scale.y = 0.585 + grow * 0.415
    stem.rotation.z = sin(t * 3.31) * 0.144 * grow
    bud.visible = !!(mask & 4) && grow < 0.63
    bud.scale.setScalar(1 - 0.78 * grow)
    bloom.visible = grow > 0
    bloom.scale.setScalar(grow * (1 + 0.226 * sin(Math.PI * grow)))
    bloom.rotation.x = -0.382
  }
}

shapes.snowman = [
  (g, k) => {
    k.torus(g, 0.183, 0.061, [0, 0, 0], RED, { rot: [HALF, 0, 0] })
    k.box(g, [0.113, 0.236, 0.05], [0.132, -0.189, 0.208], RED, { rot: [-0.405, 0.441, 0.136] })
    k.box(g, [0.109, 0.039, 0.055], [0.141, -0.163, 0.239], MILK, { rot: [-0.405, 0.441, 0.136], outline: false })
  },
  (g, k) => {
    k.cyl(g, [0.064, 0.01, 0.199], [0.096, 0, 0], '#FF812D', { rot: [0, 0, -HALF], center: true, seg: 12 })
    for (const s of [-1, 1]) k.sphere(g, 0.044, [-0.051, s * 0.031, 0], LEAF, { scale: [1.44, 0.6, 0.8], rot: [0, 0, -s * 0.45], seg: 8 })
  },
  (g, k) => {
    k.cyl(g, [0.239, 0.239, 0.041], [0, 0, 0], NAVY, { seg: 20 })
    k.cyl(g, [0.149, 0.164, 0.149], [0, 0.041, 0], NAVY, { seg: 18 })
    k.cyl(g, [0.156, 0.161, 0.051], [0, 0.046, 0], TEAL, { seg: 18 })
    k.sphere(g, 0.042, [0.062, 0.068, 0.145], GOLD, { seg: 8 })
  },
]

models.snowman = (g, k, part) => {
  plate(g, k, 0.495, BLUE)
  const body = k.group(g, [0, 0.348, 0])
  k.sphere(body, 0.284, [0, 0, 0], '#FFFFFF', { scale: [1, 0.95, 1], seg: 18 })
  k.sphere(body, 0.233, [0, 0.377, 0], '#FFFFFF', { seg: 18 })
  for (const y of [-0.084, 0.042]) k.sphere(body, 0.038, [0, y, 0.268], TEAL, { seg: 8 })
  const arms = []
  for (const s of [-1, 1]) {
    const arm = k.group(body, [0.215 * s, 0.093, 0])
    k.box(arm, [0.333, 0.046, 0.055], [s * 0.15, 0, 0], COCOA)
    k.cyl(arm, [0.023, 0.014, 0.117], [s * 0.217, 0.056, 0], COCOA, { rot: [0, 0, s * 0.2], center: true, seg: 8 })
    arms.push(arm)
    k.sphere(body, 0.034, [s * 0.083, 0.417, 0.213], NAVY, { seg: 9 })
    sparkle(body, k, [s * 0.083 - 0.008, 0.427, 0.241], 0.012)
    k.sphere(body, 0.046, [s * 0.128, 0.341, 0.19], PINK, { scale: [1, 0.52, 0.48], seg: 9 })
  }
  part(0, body, [0, 0.199, 0])
  part(1, body, [0, 0.372, 0.225], 1, -1.142)
  const hat = part(2, body, [0, 0.55, 0])
  return (t, mask, f, p) => {
    const beat = f < 0 ? 0 : Math.sin(f * 5.38)
    body.rotation.z = 0.204 * beat
    body.rotation.y = 0.074 + beat * 0.335
    arms[0].rotation.z = -0.42 - 0.603 * beat
    arms[1].rotation.z = 0.42 - 0.603 * beat
    hat.rotation.z = f < 0 ? -0.354 * (1 - p) : -beat * 0.239
    hat.position.y = 0.543 + 0.051 * beat * beat
  }
}

shapes.light = [
  (g, k) => {
    k.cyl(g, [0.053, 0.068, 0.075], [0, 0, 0], NAVY, { seg: 11 })
    k.sphere(g, 0.103, [0, 0.13, 0], LEMON, { seg: 14 })
    sparkle(g, k, [-0.036, 0.172, 0.085], 0.024)
  },
  (g, k) => {
    k.torus(g, 0.118, 0.026, [0, 0, 0], TEAL)
    k.sphere(g, 0.11, [0, 0, 0], SKY, { scale: [1, 1, 0.384], seg: 15 })
    sparkle(g, k, [-0.035, 0.033, 0.04], 0.031)
  },
  (g, k) => {
    k.cone(g, 0.262, 0.121, [0, 0, 0], RED, { seg: 19 })
    k.cyl(g, [0.279, 0.279, 0.031], [0, 0, 0], NAVY, { seg: 19 })
    k.sphere(g, 0.041, [0, 0.142, 0], GOLD, { seg: 9 })
  },
]

models.light = (g, k, part) => {
  plate(g, k, 0.486, TEAL)
  k.cyl(g, [0.422, 0.341, 0.078], [0, 0.081, 0], SKY, { seg: 18 })
  for (let i = 0; i < 4; i++) {
    const r = 0.262 - i * 0.024
    k.cyl(g, [r, r - 0.024, 0.119], [0, 0.159 + 0.119 * i, 0], i % 2 ? MILK : RED, { seg: 16 })
  }
  k.box(g, [0.12, 0.169, 0.053], [0, 0.159, 0.237], NAVY)
  k.cyl(g, [0.254, 0.261, 0.061], [0, 0.634, 0], NAVY, { seg: 20 })
  for (const s of [-1, 1]) k.cyl(g, [0.024, 0.024, 0.268], [s * 0.183, 0.695, -0.077], NAVY, { seg: 8 })
  part(0, g, [0, 0.694, 0])
  const search = k.group(g, [0, 0.827, 0])
  part(1, search, [0, 0, 0.145], 0.864)
  part(2, g, [0, 0.961, 0])
  const beam = k.group(search)
  k.sphere(beam, 0.111, [0, 0, 0.175], MILK, { emissive: '#FFEE8C', scale: [1, 1, 0.329], seg: 12, outline: false })
  k.cyl(beam, [0.094, 0.202, 0.409], [0, 0, 0.387], LEMON,
    { center: true, rot: [HALF, 0, 0], seg: 15, opacity: 0.31, cast: false, outline: false, emissive: '#FFDF69' })
  return (t, mask, f, p) => {
    search.rotation.y = f < 0 ? p * TAU : TAU * f / 2.9
    beam.visible = f >= 0
  }
}

shapes.balloon = [
  (g, k) => {
    k.cyl(g, [0.126, 0.164, 0.156], [0, 0, 0], '#CF782F', { seg: 11 })
    k.cyl(g, [0.176, 0.176, 0.037], [0, 0.128, 0], GOLD, { seg: 11 })
    for (const s of [-1, 1]) k.sphere(g, 0.054, [s * 0.119, 0.074, 0.09], MILK, { scale: [0.7, 1.2, 0.7], seg: 9 })
  },
  (g, k) => {
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        k.cyl(g, [0.014, 0.014, 0.267], [0.118 * x, 0.124, 0.077 * z], COCOA, { center: true, rot: [z * 0.16, 0, -x * 0.17], seg: 7 })
      }
    }
    k.torus(g, 0.166, 0.019, [0, 0.239, 0], RED, { rot: [HALF, 0, 0] })
  },
  (g, k) => {
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10
      k.sphere(g, 0.176, [0.147 * sin(a), 0.294, 0.147 * cos(a)], i % 2 === 0 ? RED : MILK,
        { scale: [0.795, 1.71, 1.103], rot: [0.32, a, 0], seg: 14, outline: false })
    }
    k.cyl(g, [0.146, 0.208, 0.11], [0, 0.022, 0], TEAL, { seg: 17 })
    k.sphere(g, 0.054, [0, 0.568, 0], GOLD, { seg: 9 })
  },
]

models.balloon = (g, k, part) => {
  plate(g, k, 0.479, SKY)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      k.sphere(g, i === 1 ? 0.117 : 0.08, [s * (0.228 + i * 0.087), 0.132, -0.107 * s], '#FFFFFF', { seg: 10 })
    }
  }
  const balloon = k.group(g)
  part(0, balloon, [0, 0, 0])
  const rope = part(1, balloon, [0, 0, 0])
  const canopy = part(2, balloon, [0, 0, 0])
  return (t, mask, f, p) => {
    const lift = f < 0 ? 0 : 1 - Math.exp(-Math.max(f, 0) * 1.96)
    const rise = f < 0 ? p : 1
    const height = g.userData.launch ? 0.95 : 0.116
    balloon.position.set(lift * 0.139 * sin(f * 2.135), 0.081 + lift * (height + 0.029 * sin(f * 3.19)), 0)
    balloon.rotation.z = lift * 0.148 * sin(f * 2.135 + 1.23)
    balloon.rotation.y = lift * f * 0.694
    rope.position.y = mask & 1 ? 0.136 : 0
    rope.scale.y = 0.502 + rise * 0.215
    canopy.position.y = rope.position.y + (mask & 2 ? 0.209 * rope.scale.y : 0)
    canopy.scale.set(0.787 + rise * 0.389, 0.601 + rise * 0.417, 0.787 + rise * 0.389)
  }
}

function horse(g, k) {
  k.sphere(g, 0.092, [0, 0.139, 0], MILK, { scale: [1.72, 0.91, 0.816], seg: 11 })
  for (const s of [-1, 1]) {
    k.box(g, [0.046, 0.109, 0.079], [s * 0.1, 0, 0], MILK, { rot: [0, 0, s * 0.34] })
    k.box(g, [0.055, 0.041, 0.088], [s * 0.117, -0.014, 0], COCOA)
  }
  k.sphere(g, 0.071, [-0.169, 0.127, 0], GOLD, { scale: [0.65, 1.398, 0.583], rot: [0, 0, -0.433], seg: 8 })
  k.sphere(g, 0.087, [0.128, 0.207, 0], MILK, { scale: [0.803, 1.45, 0.71], rot: [0, 0, -0.403], seg: 10 })
  k.sphere(g, 0.082, [0.18, 0.278, 0], MILK, { scale: [1.188, 0.742, 0.844], seg: 11 })
  k.cone(g, 0.038, 0.089, [0.131, 0.302, 0], PINK, { seg: 8 })
  for (const z of [-0.064, 0.064]) k.sphere(g, 0.016, [0.171, 0.293, z], NAVY, { seg: 7 })
  k.box(g, [0.152, 0.065, 0.174], [-0.024, 0.168, 0], TEAL)
}

shapes.carousel = [
  horse,
  (g, k) => {
    k.cyl(g, [0.018, 0.018, 0.269], [0, -0.014, 0], GOLD, { seg: 7 })
    k.extrude(g, [[0.01, 0.073], [0.217, 0.073], [0.158, 0.15], [0.217, 0.227], [0.01, 0.227]], 0.023, [0, 0, 0], TEAL)
    k.box(g, [0.134, 0.043, 0.027], [0.077, 0.128, 0.019], LEMON, { r: 0.006, outline: false })
  },
  (g, k) => {
    k.cyl(g, [0.14, 0.164, 0.076], [0, 0, 0], GOLD, { seg: 15 })
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5
      const x = 0.118 * sin(a)
      const z = 0.118 * cos(a)
      k.cone(g, 0.076, 0.138, [x, 0.045, z], LEMON, { seg: 8 })
      k.sphere(g, 0.037, [x, 0.171, z], RED, { seg: 8 })
    }
  },
]

models.carousel = (g, k, part) => {
  plate(g, k, 0.561, RED)
  const spin = k.group(g)
  k.cyl(spin, [0.479, 0.478, 0.069], [0, 0.081, 0], TEAL, { seg: 25 })
  k.cyl(spin, [0.096, 0.074, 0.613], [0, 0.149, 0], PINK, { seg: 13 })
  const horses = []
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3
    const x = 0.334 * sin(a)
    const z = 0.334 * cos(a)
    k.cyl(spin, [0.019, 0.019, 0.57], [x, 0.149, z], GOLD, { seg: 7 })
    horses.push(part(0, spin, [x, 0.185, z], 0.904, a))
    const flag = part(1, spin, [x, 0.81, z], 0.79, a)
    flag.rotation.z = -0.13
  }
  k.cyl(spin, [0.512, 0.512, 0.063], [0, 0.683, 0], GOLD, { seg: 24 })
  k.cyl(spin, [0.506, 0.133, 0.18], [0, 0.746, 0], RED, { seg: 24 })
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10
    k.sphere(spin, 0.08, [sin(a) * 0.464, 0.709, cos(a) * 0.464], i % 2 ? MILK : PINK, { seg: 8, scale: [1.7, 0.87, 0.64], rot: a })
  }
  part(2, spin, [0, 0.919, 0])
  return (t, mask, f, p) => {
    const speed = f < 0 ? 0 : 1 - Math.exp(-f * 3)
    spin.rotation.y = f < 0 ? -sin(p * Math.PI) * 0.737 : 2.211 * f * speed
    for (let i = 0; i < horses.length; i++) {
      const beat = f * 5.156 + i * TAU / horses.length
      horses[i].position.y = 0.196 + speed * (1 + sin(beat)) * 0.057
      horses[i].rotation.z = 0.148 * speed * cos(beat)
    }
  }
}
