const OUTFITS = ['小侦探', '草莓厨师', '水手', '森林向导', '星夜巫师', '金冠队长']
const CREAM = '#FFEDCC'
const WHITE = '#FFFDF4'
const COCOA = '#623433'
const INK = '#301931'
const CORAL = '#FF6355'
const GOLD = '#FFBC24'
const JADE = '#0BB29F'
const COATS = [JADE, '#FF8298', '#2C6CCF', '#589B49', '#665BC4', '#DD4958']
const FUR = { dog: CREAM, penguin: '#36486D', chick: '#FFDE50', bear: '#C78248', rabbit: WHITE, cat: '#FA9C41' }
const SIDES = [-1, 1]
const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 0.021 : 0.042
  return [-r * Math.sin(i * Math.PI / 5), r * Math.cos(i * Math.PI / 5)]
})

function actor(parent, kit, kind, outfit = 0) {
  const group = kit.group
  const fur = FUR[kind]
  const dog = kind === 'dog'
  const penguin = kind === 'penguin'
  const bird = penguin || kind === 'chick'
  const cat = kind === 'cat'
  const rabbit = kind === 'rabbit'
  const coat = dog ? COATS[outfit] : fur
  const ear = dog ? '#C56E36' : fur
  const scarf = dog && (outfit === 1 || outfit === 3) ? JADE : outfit >= 4 ? GOLD : CORAL
  const root = group(parent)
  const jump = group(root)
  const body = group(jump, [0, 0.29, 0])
  const head = group(body, [0, 0.365, 0])
  const eyes = group(head, [0, 0.017, 0])
  const brows = group(head)
  const mouth = group(head, [0, -0.104, 0.287])
  const tail = group(body, [0, -0.086, -0.13])
  const pairs = []

  function ball(g, color, pos, scale, rot = 0, seg = 8, outline = false) {
    kit.sphere(g, 1, pos, color, { scale, rot: typeof rot === 'number' ? [0, 0, rot] : rot, seg, outline, cast: false })
  }

  kit.cyl(root, [0.27, 0.27, 0.002], [0, 0.002, 0], '#56283A', {
    seg: 18, outline: false, cast: false, scale: [1, 1, 0.74], opacity: 0.17,
  })
  ball(body, coat, [0, 0, 0], [0.234, 0.246, 0.205], 0, 14, true)
  if (!dog) ball(body, WHITE, [0, -0.022, 0.115], [0.177, 0.175, 0.115], 0, 16)
  if (dog || cat || penguin || rabbit) {
    ball(body, scarf, [0, 0.13, 0], [0.249, 0.068, 0.224], 0, 16, true)
    ball(body, scarf, [-0.067, 0.044, 0.199], [0.046, 0.091, 0.035], -0.4)
    ball(body, GOLD, [0, 0.088, 0.221], [0.046, 0.046, 0.022], 0, 12)
  }
  if (dog || cat) {
    ball(tail, ear, [0, 0.075, -0.163], [0.064, 0.067, 0.206], [0.5, 0, 0], 12, true)
    ball(tail, WHITE, [0, 0.16, -0.309], [0.059, 0.061, 0.085], [0.61, 0, 0])
  } else if (!bird) ball(body, fur, [0, -0.083, -0.214], [0.084, 0.084, 0.084])
  ball(head, fur, [0, 0, 0], [0.328, 0.272, 0.275], 0, 18, true)
  if (penguin) ball(head, WHITE, [0, -0.075, 0.074], [0.284, 0.189, 0.208], 0, 16)
  if (bird) {
    ball(head, '#FF9825', [0, -0.057, 0.281], [0.081, 0.036, 0.069], 0, 12)
    ball(mouth, '#E46923', [0, 0.008, -0.009], [0.064, 0.031, 0.056])
    ball(head, fur, [-0.026, 0.265, 0], [0.039, 0.079, 0.044], 0.62)
    ball(head, fur, [0.046, 0.253, 0], [0.032, 0.066, 0.041], -0.68)
  } else {
    ball(head, WHITE, [0, -0.081, 0.218], [0.143, 0.095, 0.074], 0, 16)
    ball(head, cat || rabbit ? '#ED7069' : COCOA, [0, -0.047, 0.291], [0.045, 0.03, 0.025], 0, 12)
    ball(head, WHITE, [-0.013, -0.037, 0.313], [0.01, 0.005, 0.005])
    ball(mouth, COCOA, [0, 0, 0], [0.051, 0.036, 0.014])
    ball(mouth, CORAL, [0, -0.015, 0.012], [0.032, 0.019, 0.012])
    for (const s of SIDES) ball(mouth, COCOA, [s * 0.038, 0.012, 0.003], [0.034, 0.007, 0.008], s * 0.39)
  }
  for (const s of SIDES) {
    const leg = group(jump, [s * 0.112, 0, 0.034])
    const arm = group(body, [s * 0.193, 0.059, 0.016])
    const pinna = group(head, [s * (dog ? 0.26 : 0.174), dog ? 0.119 : 0.17, -0.022])
    pairs.push({ s, leg, arm, pinna })
    ball(leg, bird ? '#FF9825' : fur, [0, 0.068, 0.027], [0.099, 0.068, 0.139], [0, s * 0.23, 0], 12, true)
    ball(arm, coat, [0, -0.09, 0], bird ? [0.049, 0.155, 0.085] : [0.07, 0.13, 0.069], 0, 12, true)
    if (!bird) ball(arm, dog ? CREAM : WHITE, [0, -0.181, 0.012], [0.069, 0.075, 0.074], 0, 10, true)
    if (dog) {
      ball(pinna, ear, [s * 0.048, -0.124, 0], [0.113, 0.217, 0.117], 0, 14, true)
    } else if (rabbit) {
      ball(pinna, WHITE, [0, 0.121, 0], [0.08, 0.192, 0.059], 0, 14, true)
      ball(pinna, '#FFA6AD', [0, 0.144, 0.033], [0.045, 0.136, 0.036])
    } else if (cat) {
      kit.cone(pinna, 0.122, 0.207, [0, -0.025, 0], fur, { seg: 10, cast: false })
      kit.cone(pinna, 0.068, 0.126, [0, 0.014, 0.046], '#FF9883', { seg: 10, cast: false, outline: false })
      for (const k of [-1, 1]) ball(head, COCOA, [s * 0.268, -0.067 + k * 0.02, 0.16], [0.084, 0.007, 0.008], k * s * 0.18)
    } else if (!bird) {
      ball(pinna, fur, [s * 0.045, 0.039, 0], [0.106, 0.105, 0.072], 0, 14, true)
      ball(pinna, COCOA, [s * 0.053, 0.041, 0.039], [0.067, 0.065, 0.049])
    }
    if (penguin) ball(head, WHITE, [s * 0.094, 0.029, 0.132], [0.153, 0.158, 0.159], 0, 16)
    const z = penguin ? 0.287 : 0.247
    const x = s * 0.124
    ball(eyes, INK, [x, 0, z], [0.041, 0.049, 0.032], 0, 12)
    ball(eyes, WHITE, [x - 0.011, 0.014, z + 0.028], [0.012, 0.012, 0.008])
    ball(brows, INK, [x, 0.089, z - 0.012], [0.051, 0.012, 0.015], [0, s * 0.28, -s * 0.37])
    ball(head, '#FF8885', [s * 0.199, -0.062, penguin ? 0.221 : 0.209], [0.053, 0.027, 0.021], [0, s * 0.62, 0])
  }
  if (dog) {
    const hat = group(head, [0, 0.178, 0])
    hat.rotation.z = 0.087
    if (outfit === 0) {
      ball(hat, JADE, [0, 0.01, 0], [0.305, 0.161, 0.269], 0, 16, true)
      ball(hat, '#31D8C1', [0, 0, 0.135], [0.293, 0.033, 0.216], 0, 16, true)
      ball(hat, GOLD, [0, 0.168, 0], [0.038, 0.024, 0.038])
      ball(hat, '#017276', [0, 0.082, 0.243], [0.055, 0.057, 0.024], [-0.56, 0, 0])
      kit.extrude(hat, STAR, 0.013, [0, 0.095, 0.264], GOLD, { bevel: false, cast: false, outline: false, rot: [-0.56, 0, 0] })
      kit.torus(head, 0.104, 0.017, [0.124, 0.017, 0.29], GOLD, { cast: false })
      ball(head, '#BC6511', [0.231, -0.097, 0.205], [0.022, 0.124, 0.022], [1.086, 0, 0.36], 10, true)
    } else if (outfit === 1) {
      kit.cyl(hat, [0.22, 0.244, 0.127], [0, -0.027, 0], WHITE, { seg: 18, cast: false })
      for (const i of [-1, 0, 1]) ball(hat, WHITE, [i * 0.144, 0.112, 0], [0.137, i ? 0.097 : 0.137, 0.222], 0, 14, true)
      ball(hat, CORAL, [0.074, 0.106, 0.222], [0.061, 0.069, 0.051], 0.28, 12)
      ball(hat, JADE, [0.105, 0.172, 0.231], [0.047, 0.021, 0.028], 0.33)
    } else if (outfit === 2) {
      ball(hat, WHITE, [0, 0.036, 0], [0.289, 0.141, 0.271], 0, 16, true)
      kit.cyl(hat, [0.273, 0.297, 0.076], [0, -0.014, 0], coat, { seg: 20, cast: false })
      ball(hat, CORAL, [0, 0.178, 0], [0.047, 0.042, 0.047])
      kit.extrude(hat, STAR, 0.012, [0, 0.021, 0.297], GOLD, { bevel: false, cast: false })
    } else if (outfit === 3) {
      ball(hat, '#E6A445', [0, 0.024, 0], [0.26, 0.153, 0.249], 0, 16, true)
      ball(hat, '#FFD486', [0, -0.015, 0], [0.376, 0.032, 0.324], 0, 18, true)
      kit.cyl(hat, [0.264, 0.26, 0.048], [0, 0.013, 0], COCOA, { seg: 20, cast: false })
      for (const s of SIDES) ball(hat, s > 0 ? '#A5D43B' : coat, [0.146 + s * 0.037, 0.094, 0.202], [0.039, 0.088, 0.034], -s * 0.55)
    } else if (outfit === 4) {
      ball(hat, coat, [0, -0.015, 0], [0.349, 0.041, 0.298], 0, 18, true)
      kit.cone(hat, 0.243, 0.344, [0, -0.026, 0], coat, { seg: 18, cast: false, rot: [0, 0, 0.21] })
      ball(hat, GOLD, [-0.036, 0.31, 0], [0.044, 0.044, 0.044])
      kit.extrude(hat, STAR, 0.025, [0, 0.106, 0.157], GOLD, { bevel: false, cast: false, rot: [-0.59, 0, 0] })
    } else {
      kit.cyl(hat, [0.187, 0.206, 0.096], [0, -0.008, 0], GOLD, { seg: 18, cast: false })
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4
        const x = Math.sin(a) * 0.144
        const z = Math.cos(a) * 0.144
        kit.cone(hat, 0.094, 0.132, [x, 0.066, z], GOLD, { seg: 8, cast: false })
        ball(hat, WHITE, [x, 0.2, z], [0.025, 0.025, 0.025])
      }
      ball(hat, '#E83156', [0, 0.069, 0.213], [0.044, 0.053, 0.03])
    }
  }

  function pose(t, action = 'idle', phase = action === 'run' ? 1 : 0) {
    const u = Math.min(1, Math.max(0, phase))
    const run = action === 'run' ? u : 0
    const sad = action === 'sad'
    const cheer = action === 'cheer'
    const sleep = action === 'sleep'
    const pulse = u === 1 ? 0 : Math.sin(Math.PI * u)
    const pet = action === 'pet' ? pulse : 0
    const eat = action === 'eat' ? pulse : 0
    const fetch = action === 'fetch' ? pulse : 0
    const breath = Math.sin(t * (sleep ? 2.4 : 3.4))
    const stride = Math.sin(t * 14) * run
    const foot = Math.cos(t * 14) * run
    const lift = cheer ? Math.sin(t * 8 - 1.1) : 0
    const jumpPhase = Math.max(0, (fetch - 0.45) / 0.55)
    const leap = Math.max(0, lift) * 0.168 + jumpPhase * 0.216
    const bend = (Math.max(0, -lift) + Math.sin(Math.PI * Math.min(1, fetch / 0.45))) * 0.034
    jump.position.y = leap
    body.position.y = 0.29 + breath * 0.009 + Math.abs(foot) * 0.029 - bend - (sleep ? 0.034 : 0) - pet * 0.022
    body.rotation.x = (sad ? 0.089 : run * 0.17) + eat * 0.24 - fetch * 0.14
    body.rotation.y = stride * 0.15
    head.position.y = sleep ? 0.275 : 0.365
    head.rotation.x = (sleep ? 0.19 : sad ? 0.098 : -0.278) + breath * 0.023 + eat * (0.61 + 0.09 * Math.cos(phase * 23)) - pet * 0.21 - fetch * 0.33 - leap * 0.5
    head.rotation.y = (sleep ? -0.34 : Math.sin(t * 1.56) * 0.096) + pet * Math.sin(phase * 12) * 0.26
    head.rotation.z = (sleep ? -0.22 : sad ? -0.092 : Math.sin(t * 2) * 0.046) + pet * 0.19 - 0.065 * stride
    eyes.scale.y = sleep ? 0.11 : Math.min(1, Math.max(0.11, 1.75 - pet * 3), Math.abs(t % 3.3 - 1.65) * 11 + 0.08)
    brows.visible = sad
    mouth.position.y = bird ? -0.092 - leap * 0.102 : -0.104
    mouth.scale.y = sad || sleep ? 0.22 : 0.8 + 0.28 * pet + leap * 2.1 + eat * 0.5 * Math.cos(phase * 23)
    const wag = cheer ? 1 : run + pet
    tail.rotation.y = sleep || sad ? 0.37 + Math.sin(t * 6) * 0.08 : 0.77 + 0.48 * ((1 - wag) * Math.sin(t * 6) + wag * Math.sin(t * 16))
    for (const { s, leg, arm, pinna } of pairs) {
      const swing = s * stride
      leg.position.y = Math.max(0, s * foot) * 0.086
      leg.position.z = 0.034 + swing * 0.11
      arm.rotation.z = s * (sleep || sad ? 0.13 : cheer ? 1.7 + lift * 0.58 : 0.39 + breath * 0.052 + fetch * 0.39)
      arm.rotation.x = swing * 0.96 - 0.19 - eat * 0.93 - fetch * 1.17 - (s > 0 ? pet * 1.05 : 0)
      pinna.rotation.z = s * (dog ? 0.11 + leap * 2.2 + Math.sin(t * 14 - 0.63) * 0.14 * run : -0.31 + Math.sin(t * 4 + s) * 0.054)
      pinna.rotation.x = rabbit ? -0.17 + leap : dog ? 0.15 + pet * 0.48 : 0
    }
  }

  pose(0)
  return { root, pose, mouth: group(head, [0, -0.103, 0.354]) }
}

module.exports = { actor, OUTFITS }
