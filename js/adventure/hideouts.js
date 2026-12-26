const NAMES = {
  fridge: '冰箱', drawer: '抽屉', wardrobe: '衣柜', cushion: '靠垫', blanket: '毯子', pot: '花盆', chest: '宝箱',
}

const GOLD = '#FFBD45'
const MILK = '#FFF5D8'
const SIDES = [-1, 1]

function ease(t) {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}

function cabinet(root, k, c, fridge) {
  const body = fridge ? '#8BDDD8' : c.wood
  const trim = fridge ? '#DFFFF4' : c.trim
  const top = fridge ? 1.628 : 1.535
  const base = 0.753
  let hanger
  k.box(root, [1.16, base - 0.06, 0.75], [0, 0.06, -0.055], body, { r: 0.07 })
  k.box(root, [1.11, base - 0.155, 0.09], [0, 0.107, 0.35], trim, { r: 0.04 })
  k.box(root, [0.45, 0.065, 0.07], [0, base - 0.195, 0.407], GOLD)
  k.box(root, [1.08, top - base, 0.07], [0, base, -0.37], c.soft)
  if (fridge) {
    k.box(root, [1.18, 0.252, 0.83], [0, top, -0.01], body, { r: 0.081 })
    k.box(root, [0.94, 0.203, 0.055], [0, 1.648, 0.392], trim)
    for (let i = 0; i < 3; i++) {
      k.box(root, [0.188, 0.039, 0.035], [0, 1.749, 0.43], '#327BA4', { center: true, rot: [0, 0, i * Math.PI / 3], outline: false })
    }
  } else {
    k.box(root, [1.2, 0.14, 0.84], [0, top, 0], c.wood, { r: 0.065 })
    k.sphere(root, 0.22, [0, 1.565, 0], c.trim, { scale: [2.38, 0.96, 1.81], seg: 16 })
    k.box(root, [0.48, 0.12, 0.055], [0, 1.545, 0.42], GOLD)
    k.box(root, [0.98, 0.037, 0.04], [0, 1.26, -0.1], c.wood)
    hanger = k.group(root, [0, 1.28, -0.1])
    k.torus(hanger, 0.056, 0.018, [0, -0.03, 0], GOLD)
    k.box(hanger, [0.543, 0.035, 0.035], [0, -0.235, 0], c.accent)
    for (const s of SIDES) {
      k.box(hanger, [0.328, 0.038, 0.04], [s * 0.134, -0.149, 0], c.accent, { rot: [0, 0, -s * 0.49], center: true })
    }
  }
  const doors = SIDES.map(s => {
    for (const z of [-0.31, 0.24]) k.cyl(root, [0.054, 0.072, 0.095], [s * 0.46, 0, z], c.ink, { seg: 10 })
    k.box(root, [0.1, top - base + 0.035, 0.73], [s * 0.529, base - 0.029, -0.06], body, { r: 0.04 })
    const outer = k.group(root, [s * 0.544, 0, 0.358])
    if (fridge) {
      k.box(outer, [0.537, 0.778, 0.102], [-s * 0.273, 0.832, 0], trim, { r: 0.048 })
      k.box(outer, [0.067, 0.39, 0.075], [-s * 0.434, 1.015, 0.071], '#2B999A')
      if (s < 0) {
        k.box(outer, [0.237, 0.236, 0.025], [0.197, 1.224, 0.061], MILK, { rot: [0, 0, 0.18] })
        k.sphere(outer, 0.055, [0.17, 1.439, 0.084], '#FF6C68', { seg: 12 })
      }
      return p => { outer.rotation.y = s * 1.77 * p }
    }
    const inner = k.group(outer, [-s * 0.272, 0, 0])
    for (const part of [outer, inner]) {
      k.box(part, [0.265, 0.684, 0.08], [-s * 0.136, 0.832, 0], c.wood)
      k.box(part, [0.174, 0.553, 0.027], [-s * 0.136, 0.897, 0.043], c.soft)
    }
    k.sphere(inner, 0.054, [-s * 0.143, 1.166, 0.062], GOLD, { seg: 12 })
    return p => {
      outer.rotation.y = s * 1.411 * p
      inner.rotation.y = -2 * outer.rotation.y
    }
  })
  const shelf = k.group(root, [0, base, 0])
  k.box(shelf, [0.871, 0.068, 0.616], [0, 0, 0], trim)
  return {
    hit: [0, 1.102, 0.397], anchor: k.group(shelf, [0, 0.068, 0]),
    open(p) {
      doors.forEach(turn => turn(p))
      if (hanger) hanger.rotation.z = 0.201 * Math.sin(p * 4 * Math.PI)
      shelf.position.z = (fridge ? 0.25 : 0.389) * ease((p - 0.52) / 0.48)
    },
  }
}

function drawer(root, k, c) {
  k.box(root, [1.438, 0.335, 0.674], [0, 0, -0.048], c.wood, { r: 0.055 })
  k.box(root, [1.39, 0.56, 0.06], [0, 0.325, -0.356], c.wood)
  k.box(root, [1.52, 0.09, 0.69], [0, 0.87, -0.045], c.trim)
  const slide = k.group(root)
  k.box(slide, [1.256, 0.02, 0.612], [0, 0.339, 0], c.soft)
  const face = k.group(slide, [0, 0.335, 0.332])
  k.box(face, [1.376, 0.52, 0.044], [0, 0, 0], c.accent)
  k.box(face, [0.44, 0.083, 0.05], [0, 0.238, 0.037], GOLD)
  const lift = k.group(slide, [0, 0.359, 0.035])
  k.box(lift, [0.747, 0.206, 0.536], [0, 0, 0], c.trim)
  k.box(slide, [0.17, 0.008, 0.213], [0.473, 0.359, -0.104], MILK, { rot: 0.076 })
  k.cyl(slide, [0.037, 0.037, 0.009], [0.473, 0.367, -0.075], c.ink, { seg: 10, outline: false })
  for (const i of [-1, 0, 1]) {
    k.cyl(slide, [0.017, 0.017, 0.009], [0.473 + i * 0.043, 0.367, i ? -0.13 : -0.151], c.ink, { seg: 8, outline: false })
  }
  const anchor = k.group(slide, [0, 0, 0.035])
  for (const s of SIDES) {
    k.box(root, [0.082, 0.54, 0.67], [s * 0.674, 0.333, -0.05], c.wood)
    k.box(root, [0.644, 0.209, 0.037], [s * 0.343, 0.065, 0.291], c.soft)
    k.sphere(root, 0.049, [s * 0.343, 0.17, 0.326], GOLD, { seg: 12 })
    k.box(slide, [0.05, 0.268, 0.61], [s * 0.602, 0.359, 0], c.wood)
  }
  return {
    hit: [0, 0.606, 0.394], anchor,
    open(p) {
      slide.position.z = 0.536 * ease(p / 0.77)
      face.position.y = 0.335 - 0.32 * ease((p - 0.23) / 0.65)
      lift.scale.y = 0.1 + 0.9 * ease((p - 0.77) / 0.23)
      anchor.position.y = lift.position.y + 0.206 * lift.scale.y
    },
  }
}

function seat(root, k, c, cushion) {
  for (const x of [-0.4, 0.4]) {
    for (const z of [-0.28, 0.28]) k.cyl(root, [0.06, 0.083, 0.15], [x, 0, z], c.wood, { seg: 10 })
  }
  k.box(root, [1.11, 0.18, 0.8], [0, 0.11, 0], c.wood, { r: 0.073 })
  const height = cushion ? 0.39 : 0.55
  k.box(root, [1.16, height - 0.235, 0.88], [0, 0.235, 0], c.soft, { r: 0.077 })
  const anchor = k.group(root, [0, height, 0.134])
  const hit = [0, 0.621, 0.048]
  if (cushion) {
    const pillow = k.group(root, [0, 0.39, -0.319])
    k.box(pillow, [0.99, 0.333, 0.729], [0, 0, 0.355], c.accent, { r: 0.161 })
    k.box(pillow, [1.014, 0.052, 0.738], [0, 0.132, 0.355], MILK)
    k.sphere(pillow, 0.067, [0, 0.329, 0.377], c.ink, { scale: [1, 0.36, 0.69], seg: 12 })
    for (const s of SIDES) {
      k.sphere(pillow, 0.112, [s * 0.337, 0.236, 0.058], c.accent, { seg: 12 })
      k.sphere(pillow, 0.047, [s * 0.177, 0.332, 0.295], c.ink, { scale: [0.8, 0.39, 1.2], seg: 10 })
      k.sphere(pillow, 0.067, [s * 0.262, 0.332, 0.432], '#FFB1A7', { scale: [1, 0.26, 0.5], seg: 10, outline: false })
    }
    return {
      hit, anchor,
      open(p) {
        pillow.rotation.x = -1.43 * p
        pillow.position.z = -0.319 + 0.098 * p
      },
    }
  }
  const folds = []
  for (let i = 0; i < 8; i++) {
    const fold = k.group(root)
    k.box(fold, [1.065, 0.154, 0.133], [0, 0, 0], i % 3 ? c.accent : MILK, { center: true, r: 0.06 })
    if (i === 7) {
      for (let j = -3; j <= 3; j++) k.box(fold, [0.075, 0.069, 0.11], [j * 0.129, -0.042, 0.075], MILK)
    }
    folds.push(fold)
  }
  return {
    anchor, hit,
    open(p) {
      const edge = 0.36 - p * 0.705
      folds.forEach((fold, i) => {
        const z = (i - 3.5) * 0.097
        const angle = Math.max(0, z - edge) / 0.159
        fold.position.set(0, height + 0.077 + 0.159 * (1 - Math.cos(angle)), Math.min(z, edge) + 0.159 * Math.sin(angle))
        fold.rotation.x = -angle
      })
    },
  }
}

function pot(root, k, c) {
  k.plane(root, [0.823, 0.78], [0, 0, 0], c.soft, { round: true })
  const plant = k.group(root, [0, 0.012, 0])
  k.cyl(plant, [0.286, 0.307, 0.065], [0, 0, 0], MILK, { seg: 20 })
  k.cyl(plant, [0.207, 0.276, 0.34], [0, 0.05, 0], c.accent, { seg: 20 })
  k.cyl(plant, [0.304, 0.304, 0.082], [0, 0.324, 0], c.trim, { seg: 20 })
  k.cyl(plant, [0.255, 0.255, 0.015], [0, 0.403, 0], '#784830', { seg: 20, outline: false })
  const stem = k.group(plant, [0, 0.41, 0])
  k.cyl(stem, [0.034, 0.03, 0.365], [0, 0, 0], '#2B9C64', { seg: 10 })
  for (const s of SIDES) {
    k.sphere(stem, 0.213, [s * 0.173, 0.16, 0], s < 0 ? '#7CD672' : '#49B578', { scale: [0.415, 1.06, 0.63], rot: [0, 0, -s * 1.01], seg: 12 })
  }
  const bloom = k.group(stem, [0, 0.366, 0])
  bloom.rotation.x = -0.421
  for (let j = 0; j < 6; j++) {
    const angle = j * Math.PI / 3
    k.sphere(bloom, 0.082, [0.13 * Math.cos(angle), 0.13 * Math.sin(angle), 0], MILK, { seg: 10 })
  }
  k.sphere(bloom, 0.097, [0, 0, 0.053], GOLD, { seg: 12 })
  const anchor = k.group(root)
  return {
    hit: [0, 0.467, 0.103], anchor,
    open(p) {
      plant.position.set(-0.36 * p, 0.012, -0.091 * p)
      plant.rotation.y = -0.197 * p
      stem.rotation.z = 0.16 * Math.sin(2 * Math.PI * p)
      anchor.position.set(0.276 * p, 0.012, 0.142)
    },
  }
}

function chest(root, k, c) {
  k.box(root, [1.025, 0.113, 0.762], [0, 0, 0], c.wood, { r: 0.046 })
  const lid = k.group(root, [0.52, 0.461, 0])
  k.box(lid, [1.038, 0.22, 0.755], [-0.52, 0.015, 0], c.accent, { r: 0.104 })
  k.box(lid, [1.04, 0.077, 0.763], [-0.52, 0, 0], GOLD)
  k.box(lid, [0.78, 0.024, 0.563], [-0.52, -0.015, 0], c.soft)
  for (const s of SIDES) {
    k.box(root, [0.091, 0.37, 0.702], [s * 0.465, 0.084, 0], c.wood)
    k.box(root, [1.018, 0.375, 0.075], [0, 0.084, s * 0.339], c.accent)
    k.box(root, [0.086, 0.38, 0.036], [s * 0.352, 0.078, 0.371], GOLD)
    k.box(lid, [0.087, 0.247, 0.725], [s * 0.352 - 0.52, 0.008, 0], GOLD, { r: 0.041 })
  }
  k.box(root, [0.204, 0.175, 0.055], [0, 0.28, 0.389], GOLD)
  k.sphere(root, 0.04, [0, 0.373, 0.417], c.ink, { scale: [1, 1.23, 0.308], seg: 10 })
  const tray = k.group(root)
  k.box(tray, [0.798, 0.065, 0.572], [0, 0, 0], c.soft)
  return {
    hit: [0, 0.459, 0.387], anchor: k.group(tray, [0, 0.065, 0]),
    open(p) {
      lid.rotation.z = -1.59 * p
      tray.position.y = 0.114 + 0.282 * ease((p - 0.38) / 0.62)
    },
  }
}

function hideout(parent, kit, type, palette) {
  if (!Object.prototype.hasOwnProperty.call(NAMES, type)) throw new RangeError('未知藏处')
  const root = kit.group(parent)
  let part
  if (type === 'fridge' || type === 'wardrobe') part = cabinet(root, kit, palette, type === 'fridge')
  else if (type === 'drawer') part = drawer(root, kit, palette)
  else if (type === 'pot') part = pot(root, kit, palette)
  else if (type === 'chest') part = chest(root, kit, palette)
  else part = seat(root, kit, palette, type === 'cushion')
  const open = p => part.open(ease(p))
  open(0)
  return { root, open, anchor: part.anchor, hit: part.hit }
}

module.exports = { hideout, NAMES }
