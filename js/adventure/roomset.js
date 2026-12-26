const { buildFloor } = require('../world/house')

const PALETTES = [
  { wood: '#EAAF76', trim: '#FFF6DE', accent: '#E85271', soft: '#FFCED6', ink: '#833950', sky: '#FFC9C8', ground: '#FFEBCA', wall: '#FFDFAD', floor: '#FAE5C5' },
  { wood: '#C38756', trim: '#FFF2C5', accent: '#167E7C', soft: '#ADE3CC', ink: '#154450', sky: '#FBC77A', ground: '#FCE4BA', wall: '#FFD89C', floor: '#EBB371' },
  { wood: '#DAA561', trim: '#FFFBEB', accent: '#2689C3', soft: '#A2E8ED', ink: '#1B416D', sky: '#62CFF4', ground: '#E5FBED', wall: '#CDEFEA', floor: '#F3D097' },
  { wood: '#BD8142', trim: '#FFF2CA', accent: '#278A60', soft: '#BAE4A2', ink: '#285341', sky: '#A0DED0', ground: '#F7EFBC', wall: '#EFDBA3', floor: '#E9B46E' },
  { wood: '#C68659', trim: '#FFFCF0', accent: '#4F79B8', soft: '#C3DEF7', ink: '#354966', sky: '#A4CCFA', ground: '#F1F5FF', wall: '#B7DFE8', floor: '#EBC298' },
  { wood: '#D5A774', trim: '#FFF3CE', accent: '#7752BC', soft: '#DBCBFF', ink: '#433276', sky: '#8685DF', ground: '#F3C4DA', wall: '#B2B9FA', floor: '#C7B7EE' },
]
const PI = Math.PI
const GOLD = '#FFCF58'
const PAPER = '#FFF9E4'
const flat = { cast: false, outline: false, r: 0, recv: false }
const pebble = { seg: 10, cast: false, outline: false }

function shell(g, k, p, room) {
  const tiles = room === 0 || room === 5
  k.box(g, [5.7, 0.23, 4.17], [0, -0.31, 0.065], p.accent, { r: 0.11 })
  k.box(g, [5.68, 0.12, 4.15], [0, -0.16, 0.065], p.trim, { r: 0.05 })
  const floor2 = tiles ? p.trim : ['#E6A761', '#EFC585', '#DEA55C', '#E6B284'][room - 1]
  buildFloor(k.group(g, [0, 0, 0.065]), { floorKind: tiles ? 'tile' : 'wood', floor: p.floor, floor2 }, 5.62, 4.11)
  k.plane(g, [2.76, 2.38], [0, 0, 0.48], p.accent, { round: true, outline: false, thick: 0.007 })
  k.plane(g, [2.63, 2.25], [0, 0.007, 0.48], p.trim, { round: true, outline: false, thick: 0.006 })
  k.plane(g, [2.49, 2.11], [0, 0.013, 0.48], p.soft, { round: true, outline: false, thick: 0.006 })
  k.box(g, [2.3, 1.14, 0.10], [0, 0, -1.97], p.wall, flat)
  k.box(g, [2.3, 0.41, 0.10], [0, 2.94, -1.97], p.wall, flat)
  for (const side of [-1, 1]) {
    k.box(g, [1.7, 3.35, 0.10], [side * 2, 0, -1.97], p.wall, { r: 0.026, outline: false })
    k.box(g, [0.13, 2.26, 1.35], [side * 2.785, 0, -1.245], p.soft)
    k.box(g, [0.15, 0.1, 1.41], [side * 2.775, 2.26, -1.245], p.trim)
    k.box(g, [0.12, 0.36, 2.62], [side * 2.79, 0, 0.74], p.soft)
    k.box(g, [0.14, 0.085, 2.67], [side * 2.78, 0.36, 0.74], p.trim)
    k.box(g, [0.15, 3.28, 0.16], [side * 2.77, 0, -1.93], p.wood)
    k.box(g, [0.095, 1.91, 0.12], [side * 1.17, 1.085, -1.86], p.trim)
  }
  k.box(g, [5.7, 0.13, 0.18], [0, 3.22, -1.92], p.accent)
  k.box(g, [5.55, 0.065, 0.075], [0, 3.15, -1.878], p.trim)
  k.box(g, [2.51, 0.1, 0.22], [0, 1.057, -1.895], p.trim)
  k.box(g, [2.51, 0.1, 0.12], [0, 2.9, -1.86], p.trim)
  if (room === 0 || room === 4) {
    for (let i = -3; i <= 3; i++) {
      const c = room === 4 || i % 2 ? p.trim : p.accent
      k.box(g, [0.281, 0.245 + (room === 4 && i % 2 ? 0.093 : 0), 0.132], [0.275 * i, 2.886, -1.831], c, { center: true, r: 0.064, outline: false })
    }
  } else k.box(g, [2.3, 0.045, 0.045], [0, 2.69, -1.84], p.trim)
}

function view(g, k, room, season) {
  const sky = ['#8BDCF3', '#FDAB75', '#7BDCF8', '#BBEAF3', '#82B4DE', '#514D9C'][room]
  const grass = ['#FF9FB6', '#74C971', '#F19649', '#EAF8FF'][season]
  k.box(g, [2.34, 1.86, 0.02], [0, 1.106, -2.009], sky, flat)
  const dark = k.group(g, [0, 2.955, -1.989])
  k.box(dark, [2.32, 1.838, 0.012], [0, -1.838, 0], '#242254', flat)
  for (let i = 0; i < 11; i++) {
    const x = -0.87 + 0.169 * i
    const y = -0.14 - (i * 5 % 9) * 0.087
    k.sphere(dark, i % 3 ? 0.018 : 0.031, [x, y, 0.016], PAPER, pebble)
  }
  const sun = k.group(g, [0.53, 0, -1.958])
  const moon = k.group(g, [-0.48, 0, -1.958])
  k.sphere(sun, 0.176, [0, 0, 0], GOLD, { ...pebble, seg: 16, scale: [1, 1, 0.075] })
  k.sphere(moon, 0.146, [0, 0, 0], PAPER, { ...pebble, seg: 16, scale: [1, 1, 0.08] })
  k.sphere(moon, 0.121, [0.061, 0.044, 0.018], '#242254', { ...pebble, seg: 16, scale: [1, 1, 0.06] })
  const horizon = (room === 2 || room === 5) ? '#60BBE2' : room === 4 ? '#F0FAFF' : grass
  k.box(g, [2.3, 0.43, 0.018], [0, 1.13, -1.90], horizon, flat)
  const outside = k.group(g, [0, 1.55, -1.914])
  const hill = (x, y, r, c) => k.sphere(outside, r, [x, y, 0], c, { ...pebble, seg: 14, scale: [1, 0.76, 0.033] })
  if (room !== 2) {
    for (let i = -2; i <= 2; i++) {
      const c = room === 5 ? '#A2AAFF' : room === 4 ? '#B3DFEF' : i % 2 ? '#7ABF85' : '#A9DBA1'
      k.sphere(outside, 0.34, [0.4 * i, i % 2 ? -0.17 : -0.237, i % 2 ? 0.045 : 0.063], c, { ...pebble, scale: [1.35, 0.68, 0.042] })
    }
  }
  if (room === 0) {
    for (let i = -1; i <= 1; i++) hill(i * 0.65, i === 0 ? 0.12 : 0, 0.515, ['#ECA0BC', '#D5A3ED', '#91E2BB'][i + 1])
    hill(0, 0.45, 0.175, PAPER)
    hill(-0.15, 0.415, 0.091, PAPER)
    hill(0.15, 0.415, 0.091, PAPER)
  } else if (room === 1) {
    for (let i = -4; i <= 4; i++) {
      const h = 0.24 + ((i + 4) * 7 % 5) * 0.11
      k.box(outside, [0.252, h, 0.035], [i * 0.25, 0, 0], i % 2 ? '#9777A9' : '#AC7191', flat)
      k.box(outside, [0.11, 0.075, 0.012], [i * 0.25, h - 0.15, 0.025], GOLD, flat)
    }
  } else if (room === 2) {
    hill(-0.62, -0.04, 0.34, '#557AB2')
    for (let i = 0; i < 4; i++) k.cyl(outside, [0.128 - i * 0.014, 0.114 - i * 0.014, 0.14], [-0.6, 0.16 + i * 0.14, 0], i % 2 ? PAPER : '#E85354', { ...pebble, scale: [1, 1, 0.24] })
    k.box(outside, [0.23, 0.15, 0.055], [-0.6, 0.72, 0], GOLD)
    k.cone(outside, 0.17, 0.13, [-0.6, 0.87, 0], '#DE3E58', { ...pebble, scale: [1, 1, 0.2] })
    for (let i = -2; i <= 2; i++) k.box(outside, [0.24, 0.033, 0.02], [i * 0.39, -0.16 + (i % 2) * 0.08, 0.057], PAPER, flat)
  } else if (room === 5) {
    hill(-0.63, 0, 0.45, '#8B86DD')
    hill(0.5, 0, 0.67, '#9080DF')
    k.sphere(outside, 0.26, [0.02, 0.67, 0], '#FFA9B8', { ...pebble, seg: 18, scale: [1, 1, 0.16] })
    k.torus(outside, 0.4, 0.038, [0.02, 0.67, 0.047], GOLD, { ...flat, rot: [0, 0, 0.36], scale: [1, 0.28, 0.3] })
  } else {
    for (let i = -2; i <= 2; i++) {
      const h = i === 0 ? 0.99 : Math.abs(i) === 2 ? 0.73 : 0.54
      const tint = room === 4 ? '#6592BA' : '#269976'
      k.cone(outside, 0.37, h + 0.12, [i * 0.41, -0.12, 0], i % 2 ? '#58BDB3' : tint, { ...pebble, scale: [1, 1, 0.063] })
      k.cone(outside, 0.205, h * 0.54, [i * 0.41, h * 0.48, 0.013], room === 4 ? PAPER : grass, { ...pebble, scale: [1, 1, 0.08] })
    }
  }
  return function (night) {
    dark.visible = night > 0
    dark.scale.y = Math.max(0.001, night)
    sun.position.y = 2.425 - 1.15 * Math.min(1, night * 1.6)
    sun.visible = night < 0.625
    moon.position.y = 1.31 + 1.125 * Math.max(0, night * 2 - 1)
    moon.visible = night > 0.5
  }
}

function emblem(g, k, p, room) {
  const badge = k.group(g, [-1.98, 2.56, -1.873])
  const dial = (r, z, color) => k.cyl(badge, [r, r, 0.06], [0, 0, z], color, { center: true, rot: [PI / 2, 0, 0], seg: 26 })
  const hand = (x, y, w, h, a, color) => k.box(badge, [w, h, 0.035], [x, y, 0.119], color, { center: true, rot: [0, 0, a], outline: false })
  if (room === 0) {
    k.torus(badge, 0.27, 0.13, [0, 0, 0], '#BF6945')
    k.torus(badge, 0.27, 0.117, [0, 0.028, 0.06], p.accent)
    for (let i = 0; i < 9; i++) {
      const a = i * 2 * PI / 9
      k.box(badge, [0.085, 0.032, 0.036], [0.27 * Math.cos(a), 0.028 + 0.27 * Math.sin(a), 0.178], [PAPER, '#83E4D0', GOLD][i % 3], { center: true, rot: [0, 0, i * 1.72], outline: false })
    }
  } else if (room === 1) {
    dial(0.45, 0, p.ink)
    dial(0.39, 0.051, p.trim)
    for (let i = 0; i < 12; i++) hand(0.321 * Math.sin(i * PI / 6), 0.321 * Math.cos(i * PI / 6), 0.029, i % 3 ? 0.046 : 0.105, -i * PI / 6, p.ink)
    hand(-0.082, 0.059, 0.23, 0.048, -0.61, p.ink)
    hand(0.106, 0.09, 0.30, 0.039, 0.69, p.ink)
    k.sphere(badge, 0.052, [0, 0, 0.14], '#EB5751', pebble)
  } else if (room === 2) {
    k.torus(badge, 0.31, 0.106, [0, 0, 0.04], '#FF624F')
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * PI / 2
      k.box(badge, [0.23, 0.165, 0.222], [0.307 * Math.cos(a), 0.307 * Math.sin(a), 0.04], PAPER, { center: true, r: 0.046, rot: [0, 0, a] })
    }
  } else if (room === 3 || room === 4) {
    k.box(badge, [0.97, 0.78, 0.12], [0, -0.42, 0.02], '#B85442')
    k.box(badge, [0.68, 0.55, 0.059], [0, -0.4, 0.087], '#5C3131')
    k.box(badge, [1.11, 0.109, 0.215], [0, 0.28, 0.06], p.trim)
    k.box(badge, [1.05, 0.108, 0.205], [0, -0.45, 0.06], p.wood)
    for (const s of [-1, 1]) hand(s * 0.07, -0.286, 0.45, 0.084, s * 0.23, '#9E5136')
    const flame = k.group(badge, [0, -0.29, 0.15])
    k.sphere(flame, 0.161, [0, 0.159, 0], '#FF5128', { seg: 12, scale: [1, 1.37, 0.46], emissive: '#CB2B09', outline: false, cast: false })
    k.sphere(flame, 0.095, [0.027, 0.103, 0.053], GOLD, { seg: 12, scale: [1, 1.49, 0.45], emissive: '#E39328', outline: false, cast: false })
    return flame
  } else {
    dial(0.446, 0, p.ink)
    dial(0.365, 0.056, p.accent)
    for (let i = 0; i < 4; i++) hand(0, 0, 0.073, i % 2 ? 0.44 : 0.61, i * PI / 4, GOLD)
    k.sphere(badge, 0.145, [0, 0, 0.126], p.trim)
  }
}

function garland(g, k, p, season) {
  const pendant = k.group(g, [1.99, 3.15, -1.82])
  const colors = ['#F55982', '#FFAD34', '#D55931', '#EDF8FF']
  k.box(pendant, [0.044, 0.45, 0.044], [0, -0.43, 0], p.ink)
  k.cyl(pendant, [0.425, 0.425, 0.072], [0, -0.63, 0], p.accent, { rot: [PI / 2, 0, 0], center: true, seg: 24 })
  const n = [5, 9, 3, 6][season]
  for (let i = 0; i < n; i++) {
    const a = season === 2 ? i * 0.888 - 0.888 : 2 * PI * i / n
    const x = 0.192 * Math.sin(a)
    const y = -0.63 + 0.192 * Math.cos(a)
    if (season === 3) k.box(pendant, [0.045, 0.323, 0.038], [x, y, 0.06], colors[season], { center: true, rot: [0, 0, -a], outline: false })
    else k.sphere(pendant, 0.139, [x, y - (season === 2 ? 0.089 : 0), 0.071], colors[season], { scale: [season ? 0.62 : 0.89, season === 2 ? 1.38 : 1, 0.33], rot: [0, 0, -a], seg: 9, outline: false })
  }
  if (season === 2) k.box(pendant, [0.038, 0.28, 0.036], [0, -0.879, 0.079], GOLD)
  else k.sphere(pendant, 0.114, [0, -0.63, 0.095], [GOLD, '#874322', GOLD, '#A4E1FA'][season], pebble)
  return pendant
}

function curtains(g, k, p) {
  k.box(g, [2.84, 0.059, 0.073], [0, 2.975, -1.792], p.ink)
  return [-1, 1].map(side => {
    k.sphere(g, 0.085, [side * 1.42, 3.003, -1.79], GOLD, pebble)
    const fabric = k.group(g, [side * 1.016, 2.989, -1.803])
    for (let i = -1; i <= 1; i++) {
      const color = i === 0 ? p.soft : p.accent
      k.cyl(fabric, [0.078, 0.118, 1.008], [i * 0.112, -0.967, i === 0 ? 0.025 : 0], color, { seg: 10, rot: [0, 0, -i * 0.064], cast: false })
      k.cyl(fabric, [0.115, 0.074, 0.59], [i * 0.107, -1.516, i === 0 ? 0.025 : 0], color, { seg: 10, rot: [0, 0, i * 0.087], cast: false })
    }
    k.box(fabric, [0.368, 0.113, 0.226], [0, -1.005, 0.009], GOLD, { r: 0.051, cast: false })
    return fabric
  })
}

function firework(g, k, x, y, color) {
  const burst = k.group(g, [x, y, -1.835])
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5
    k.box(burst, [0.041, 0.142, 0.036], [0.321 * Math.sin(a), 0.321 * Math.cos(a), 0], i % 2 ? color : PAPER, { center: true, rot: [0, 0, -a], r: 0, outline: false, cast: false })
  }
  return function (t) {
    burst.visible = t > 0 && t < 1
    if (!burst.visible) t = 0
    const radius = 1 - (1 - t) ** 3
    burst.scale.set(radius || 1, radius || 1, 1)
    burst.position.y = y + 0.37 * t - 0.58 * t * t
    burst.rotation.z = x * t
  }
}

function roomset(parent, k, room, season = 0) {
  const p = PALETTES[room]
  const g = k.group(parent)
  shell(g, k, p, room)
  const sky = view(g, k, room, season)
  const flame = emblem(g, k, p, room)
  const pendant = garland(g, k, p, season)
  const drapes = curtains(g, k, p)
  const left = firework(g, k, -0.418, 2.215, '#FF607A')
  const right = firework(g, k, 0.417, 2.172, GOLD)
  function pose(t, night = 0, finish = -1) {
    sky(night)
    const open = finish > 0 ? 1 - Math.exp(-4 * finish) : 0
    const sway = Math.sin(t * 1.61)
    pendant.rotation.z = 0.047 * Math.sin(1.6 * t + 0.7)
    drapes[0].rotation.z = 0.029 * sway
    drapes[1].rotation.z = 0.027 * Math.sin(1.61 * t - 0.6)
    drapes[0].position.x = -1.016 - 0.103 * open
    drapes[1].position.x = 1.016 + 0.103 * open
    drapes[0].scale.x = drapes[1].scale.x = 1 - 0.4 * open
    if (flame) {
      flame.scale.y = 0.925 + 0.13 * Math.sin(8 * t) + 0.107 * Math.sin(13 * t)
      flame.rotation.z = 0.144 * Math.sin(9 * t)
    }
    left(finish < 1.45 ? finish * 1.28 : (finish - 1.45) * 1.12)
    right(finish < 2.1 ? (finish - 0.655) * 1.24 : (finish - 2.1) * 1.33)
  }
  pose(0, 0, -1)
  return pose
}

module.exports = { PALETTES, roomset }
