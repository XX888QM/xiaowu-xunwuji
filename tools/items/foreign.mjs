import { C, INK, rect, circle, ellipse, path, shine, shade, face, line } from './kit.mjs'

// 外来物（错位模式：不该出现在房子里的东西）：鲨鱼、骆驼、奶牛、狮子、青蛙、蜗牛、海星、雪人
// ponytail: 嘴要自己画的就用 eyes()（kit.face 去掉最后那条嘴）
const eyes = (cx, cy, s) => face(cx, cy, s).replace(/<path[^<]*\/>$/, '')
const smile = (cx, cy, w, sw = 4.5) =>
  `<path d="M${cx - w} ${cy} Q${cx} ${cy + w * 1.1} ${cx + w} ${cy}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"/>`
// 花纹只画在 d 的形状里面（肚皮、斑点），画完再描一遍外框
const clip = (id, d, inner) => `<clipPath id="fg-${id}"><path d="${d}"/></clipPath><g clip-path="url(#fg-${id})">${inner}</g>`
const blob = (d, fill) => `<path d="${d}" fill="${fill}"/>`
// kit 的 rect/circle/path 已写死 stroke-width=6，extra 里再写会被忽略（重复属性取第一个），细线用这两个
const thin = (d, fill = 'none', w = 4) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
const dot = (cx, cy, r, fill = INK) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
const flake = (x, y, r = 9, c = '#8FCDF2') => [0, 60, 120].map((a) => {
  const dx = Math.cos((a * Math.PI) / 180) * r, dy = Math.sin((a * Math.PI) / 180) * r
  return line(x - dx, y - dy, x + dx, y + dy, 4, c)
}).join('')
// 树枝/尾巴这类粗线：先描墨线再盖颜色
const stick = (d, color, w = 8) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
// 圆角多边形：pts = [[x, y, 圆角比例], ...]
function roundPoly(pts) {
  const n = pts.length
  let d = ''
  pts.forEach((v, i) => {
    const p = pts[(i + n - 1) % n], q = pts[(i + 1) % n], t = v[2]
    const a = [v[0] + (p[0] - v[0]) * t, v[1] + (p[1] - v[1]) * t].map((k) => k.toFixed(1))
    const b = [v[0] + (q[0] - v[0]) * t, v[1] + (q[1] - v[1]) * t].map((k) => k.toFixed(1))
    d += `${i ? 'L' : 'M'}${a} Q${v[0].toFixed(1)},${v[1].toFixed(1)} ${b} `
  })
  return d + 'Z'
}

// —— 鲨鱼 ——
const SHARK = '#7DB6E6', SHARK_D = '#5A93CC'
const SHARK_BODY = 'M56 170 Q58 110 142 104 Q212 100 240 168 Q210 230 142 232 Q60 234 56 170 Z'

// —— 骆驼 ——
const CAM = '#E9B46E', CAM_D = '#C98F4A', CAM_L = '#F8DEB4', HOOF = '#8C5A2B'
const CAM_HEAD = 'M52 102 A46 34 0 1 0 144 102 A46 34 0 1 0 52 102 Z'

// —— 奶牛 ——
const SPOT = '#4B3A31'
const COW_BODY = 'M108 198 Q108 160 160 160 Q212 160 212 198 L212 232 Q212 252 192 252 L128 252 Q108 252 108 232 Z'
const COW_HEAD = 'M94 118 A66 54 0 1 0 226 118 A66 54 0 1 0 94 118 Z'

// —— 狮子 ——
const MANE = '#EE8A3A', LION = '#FFCF5E', LION_L = '#FFF0C4'

// —— 青蛙 ——
const FROG = '#6FD067', FROG_D = '#4BAE4C', FROG_L = '#E2F7BE'
const FROG_BODY = 'M78 172 Q80 114 160 114 Q240 114 242 172 Q246 248 160 250 Q74 248 78 172 Z'

// —— 蜗牛 ——
const SHELL = '#B39AF2', SHELL_L = '#DCCEFF', SNAIL = '#FFE49A'
const spiral = (() => {
  const cx = 196, cy = 160, turns = 2.4 * Math.PI, pts = []
  for (let a = 0; a <= turns; a += 0.18) {
    const r = 6 + 52 * (a / turns)
    pts.push(`${(cx + Math.cos(a + 1.2) * r).toFixed(1)} ${(cy + Math.sin(a + 1.2) * r).toFixed(1)}`)
  }
  return 'M' + pts.join(' L')
})()

// —— 海星 ——
const STAR = '#FF7A7A', STAR_DOT = '#FFD0C4'
const STAR_PTS = Array.from({ length: 10 }, (_, i) => {
  const a = ((-90 - 6 + i * 36) * Math.PI) / 180
  const r = i % 2 ? 52 : 104
  return [160 + Math.cos(a) * r, 164 + Math.sin(a) * r, i % 2 ? 0.32 : 0.26]
})
const STAR_D = roundPoly(STAR_PTS)

export const ITEMS = [
  {
    id: 'shark', name: '鲨鱼',
    svg: [
      ellipse(158, 254, 96, 13, '#CDEBFF'),
      path('M222 162 Q244 128 268 104 Q274 150 252 168 Q272 190 264 230 Q240 206 222 178 Z', SHARK_D),
      path('M122 112 Q134 64 170 56 Q160 86 176 110 Z', SHARK_D),
      path(SHARK_BODY, SHARK),
      clip('shark', SHARK_BODY, blob('M40 186 Q110 208 180 200 Q220 194 250 176 L250 260 L40 260 Z', C.white)
        + thin('M40 186 Q110 208 180 200 Q220 194 250 176')
        + shade('M232 160 Q212 214 150 226 L250 240 Z', 0.12)),
      path(SHARK_BODY, 'none'),
      ...[164, 177, 190].map((x) => thin(`M${x} 138 Q${x + 8} 154 ${x} 170`)),
      path('M140 178 Q144 220 186 232 Q180 202 166 178 Z', SHARK_D),
      shine('M72 150 Q84 116 132 110 Q96 124 84 158 Z', 0.55),
      eyes(108, 146, 0.72),
      blob('M86 166 Q108 196 130 166 Q108 172 86 166 Z', '#A8414F'),
      blob('M92 167.6 L96.5 177 L101 168.6 Z M103.5 169 L108 178.5 L112.5 169 Z M115 168.6 L119.5 177 L124 167.6 Z', C.white),
      thin('M86 166 Q108 196 130 166 Q108 172 86 166 Z', 'none', 4.5),
    ].join(''),
  },
  {
    id: 'camel', name: '骆驼',
    svg: [
      stick('M242 156 Q262 170 256 198', CAM_D, 5),
      ellipse(256, 206, 8, 12, HOOF),
      rect(160, 194, 22, 58, 11, CAM_D), rect(230, 190, 22, 58, 11, CAM_D),
      rect(160, 240, 22, 14, 6, HOOF), rect(230, 236, 22, 14, 6, HOOF),
      path('M146 170 Q118 160 114 118 L86 120 Q88 178 136 202 Z', CAM),
      path('M120 186 Q116 148 140 138 Q146 94 172 96 Q192 98 196 128 Q206 92 230 96 Q252 104 250 150 Q260 192 230 210 Q182 226 136 212 Q120 204 120 186 Z', CAM),
      path('M176 128 Q196 140 216 124 L222 172 Q196 184 170 172 Z', C.coral),
      thin('M174 160 Q196 170 220 158', 'none', 5).replace(INK, C.butter),
      ...[[178, 176], [196, 182], [214, 176]].map(([x, y]) => line(x, y, x, y + 10, 4, C.amber)),
      rect(136, 198, 24, 60, 12, CAM), rect(206, 198, 24, 60, 12, CAM),
      rect(136, 244, 24, 16, 7, HOOF), rect(206, 244, 24, 16, 7, HOOF),
      shine('M150 120 Q156 100 172 100 Q158 108 156 128 Z', 0.55),
      shine('M208 112 Q214 98 228 100 Q214 106 212 122 Z', 0.55),
      shade('M246 160 Q252 198 222 210 Q182 222 140 210 Q200 210 246 160 Z', 0.14),
      ellipse(110, 70, 7, 12, CAM_D, 'transform="rotate(-15 110 70)"'),
      ellipse(134, 76, 7, 12, CAM_D, 'transform="rotate(25 134 76)"'),
      path(CAM_HEAD, CAM),
      clip('camh', CAM_HEAD, `<ellipse cx="66" cy="118" rx="32" ry="22" fill="${CAM_L}" stroke="${INK}" stroke-width="4"/>`),
      path(CAM_HEAD, 'none'),
      thin('M86 72 Q90 58 100 64 Q106 54 116 68', 'none', 5),
      thin('M55 110 Q58 105 62 110 M70 109 Q73 104 77 109', 'none', 3.5),
      smile(66, 124, 7, 4),
      eyes(108, 95, 0.66),
    ].join(''),
  },
  {
    id: 'cow', name: '奶牛',
    svg: [
      stick('M208 222 Q244 220 244 184', C.white, 6),
      path('M236 186 Q232 166 246 160 Q258 170 252 188 Z', SPOT),
      rect(118, 222, 32, 40, 12, C.white), rect(170, 222, 32, 40, 12, C.white),
      rect(118, 248, 32, 16, 7, '#6B5446'), rect(170, 248, 32, 16, 7, '#6B5446'),
      path(COW_BODY, C.white),
      clip('cow', COW_BODY, blob('M100 176 Q132 172 138 196 Q134 216 104 214 Z', SPOT)
        + blob('M176 204 Q200 190 222 204 L222 246 Q198 250 186 236 Q170 220 176 204 Z', SPOT)
        + dot(146, 232, 8, SPOT)
        + shade('M212 190 Q206 240 170 252 L216 256 Z', 0.1)),
      path(COW_BODY, 'none'),
      circle(160, 190, 14, C.amber),
      line(150, 188, 170, 188, 4), dot(160, 196, 3.5),
      ellipse(84, 112, 28, 14, C.white, 'transform="rotate(-18 84 112)"'),
      ellipse(236, 112, 28, 14, C.white, 'transform="rotate(18 236 112)"'),
      `<ellipse cx="80" cy="113" rx="15" ry="7" fill="${C.pink}" transform="rotate(-18 80 113)"/>`,
      `<ellipse cx="240" cy="113" rx="15" ry="7" fill="${C.pink}" transform="rotate(18 240 113)"/>`,
      path('M116 78 Q100 70 104 52 Q120 58 128 72 Z', C.butter),
      path('M204 78 Q220 70 216 52 Q200 58 192 72 Z', C.butter),
      path(COW_HEAD, C.white),
      clip('cowh', COW_HEAD, blob('M86 120 Q90 66 140 62 Q148 84 134 94 Q118 98 112 90 Q100 98 98 124 Z', SPOT)
        + blob('M200 60 Q234 70 232 104 Q216 102 210 88 Q196 84 200 60 Z', SPOT)),
      path(COW_HEAD, 'none'),
      ellipse(160, 150, 42, 24, C.pink),
      blob('M128 144 Q134 134 150 132 Q138 138 134 148 Z', 'rgba(255,255,255,0.7)'),
      `<ellipse cx="145" cy="146" rx="5" ry="7" fill="#D9566E"/><ellipse cx="175" cy="146" rx="5" ry="7" fill="#D9566E"/>`,
      smile(160, 158, 8, 4),
      eyes(160, 110, 0.8),
    ].join(''),
  },
  {
    id: 'lion', name: '狮子',
    svg: [
      stick('M206 240 Q252 240 252 204 Q252 186 240 178', LION, 9),
      circle(238, 172, 14, MANE),
      ellipse(112, 234, 30, 26, LION), ellipse(208, 234, 30, 26, LION),
      path('M118 182 Q160 168 202 182 Q224 220 208 250 Q160 264 112 250 Q96 220 118 182 Z', LION),
      `<ellipse cx="160" cy="224" rx="26" ry="28" fill="${LION_L}" stroke="${INK}" stroke-width="4"/>`,
      ellipse(138, 252, 18, 12, LION), ellipse(182, 252, 18, 12, LION),
      line(134, 250, 134, 258, 3.5), line(142, 250, 142, 258, 3.5), line(178, 250, 178, 258, 3.5), line(186, 250, 186, 258, 3.5),
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180
        return circle(160 + Math.cos(a) * 54, 126 + Math.sin(a) * 54, 21, MANE)
      }),
      dot(160, 126, 60, MANE),
      circle(124, 92, 15, LION), circle(196, 92, 15, LION),
      dot(124, 92, 7, '#FF9FB0'), dot(196, 92, 7, '#FF9FB0'),
      circle(160, 130, 48, LION),
      shine('M124 108 Q132 88 154 84 Q136 96 132 116 Z', 0.55),
      `<ellipse cx="160" cy="152" rx="25" ry="16" fill="${LION_L}" stroke="${INK}" stroke-width="4"/>`,
      thin('M151 141 Q160 137 169 141 Q166 148 160 150 Q154 148 151 141 Z', '#B5643F', 4),
      thin('M160 150 L160 155 M151 156 Q155.5 161 160 155 Q164.5 161 169 156', 'none', 3.5),
      ...[[145, 150], [143, 157], [175, 150], [177, 157]].map(([x, y]) => dot(x, y, 2)),
      eyes(160, 122, 0.76),
    ].join(''),
  },
  {
    id: 'frog', name: '青蛙',
    svg: [
      ellipse(88, 224, 34, 26, FROG_D), ellipse(232, 224, 34, 26, FROG_D),
      path('M56 256 Q58 240 72 242 Q84 236 92 248 Q100 262 80 262 Z', FROG_D),
      path('M264 256 Q262 240 248 242 Q236 236 228 248 Q220 262 240 262 Z', FROG_D),
      circle(116, 110, 32, FROG), circle(204, 110, 32, FROG),
      path(FROG_BODY, FROG),
      dot(116, 110, 28.5, FROG), dot(204, 110, 28.5, FROG),
      clip('frog', FROG_BODY, `<ellipse cx="160" cy="228" rx="62" ry="42" fill="${FROG_L}" stroke="${INK}" stroke-width="4"/>`),
      path(FROG_BODY, 'none'),
      `<circle cx="116" cy="110" r="20" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="204" cy="110" r="20" fill="#fff" stroke="${INK}" stroke-width="4"/>`,
      ...[118, 202].map((x) => `<ellipse cx="${x}" cy="113" rx="10" ry="12" fill="${INK}"/>` + dot(x - 3.5, 108, 4, '#fff') + dot(x + 3.5, 117, 2, '#fff')),
      `<ellipse cx="98" cy="166" rx="14" ry="9" fill="#FF7F9A" opacity="0.75"/><ellipse cx="222" cy="166" rx="14" ry="9" fill="#FF7F9A" opacity="0.75"/>`,
      dot(152, 146, 3), dot(168, 146, 3),
      path('M116 162 Q160 200 204 162', 'none'),
      dot(210, 138, 6, FROG_D), dot(224, 150, 4, FROG_D), dot(196, 130, 3.5, FROG_D),
      ellipse(126, 250, 22, 12, FROG), ellipse(194, 250, 22, 12, FROG),
      line(118, 246, 116, 256, 3.5), line(126, 246, 126, 257, 3.5), line(134, 246, 136, 256, 3.5),
      line(186, 246, 184, 256, 3.5), line(194, 246, 194, 257, 3.5), line(202, 246, 204, 256, 3.5),
      shine('M92 158 Q96 130 124 122 Q104 138 102 162 Z', 0.45),
      shine('M96 100 Q100 86 112 84 Q102 92 102 104 Z', 0.0),
    ].join(''),
  },
  {
    id: 'snail', name: '蜗牛',
    svg: [
      `<path d="M206 258 Q236 264 264 254" fill="none" stroke="#BFE6FF" stroke-width="8" stroke-linecap="round"/>`,
      stick('M94 136 L82 92', SNAIL, 5), stick('M120 134 L130 88', SNAIL, 5),
      circle(81, 86, 9, C.coral), circle(131, 82, 9, C.coral),
      path('M62 250 Q60 236 72 232 L78 170 Q80 128 108 128 Q138 128 140 170 L144 214 L232 214 Q264 218 264 242 Q260 256 236 256 L78 256 Q64 256 62 250 Z', SNAIL),
      shine('M86 168 Q88 142 104 138 Q94 150 94 172 Z', 0.6),
      circle(196, 156, 66, SHELL),
      `<path d="${spiral}" fill="none" stroke="${SHELL_L}" stroke-width="16" stroke-linecap="round"/>`,
      `<path d="${spiral}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
      shine('M144 128 Q156 102 186 94 Q160 112 152 140 Z', 0.55),
      shade('M248 178 Q236 214 196 222 Q238 226 256 186 Z', 0.15),
      eyes(108, 176, 0.62),
      smile(108, 189, 7, 4),
    ].join(''),
  },
  {
    id: 'starfish', name: '海星',
    svg: [
      path(STAR_D, STAR),
      clip('star', STAR_D, STAR_PTS.filter((_, i) => i % 2 === 0).map(([x, y]) => {
        const dx = x - 160, dy = y - 164
        return [0.55, 0.78].map((k) => dot(160 + dx * k, 164 + dy * k, k > 0.6 ? 4.5 : 6, STAR_DOT)).join('')
      }).join('')
        + shine('M134 92 Q148 64 162 58 Q152 84 148 110 Z', 0.55)
        + shine('M70 130 Q96 120 118 124 Q94 132 80 144 Z', 0.5)
        + shade('M214 182 Q226 214 232 240 Q220 226 204 196 Z', 0.14)
        + shade('M252 128 Q234 156 214 176 Q230 150 246 124 Z', 0.14)
        + shade('M168 216 Q140 236 112 252 Q134 232 160 212 Z', 0.14)),
      path(STAR_D, 'none'),
      face(160, 162, 0.82),
    ].join(''),
  },
  {
    id: 'snowman', name: '雪人',
    svg: [
      ellipse(160, 256, 88, 13, '#CFEFFF'),
      stick('M114 196 L66 168', HOOF, 6), stick('M80 176 L70 156', HOOF, 5),
      stick('M206 192 L254 158', HOOF, 6), stick('M240 168 L248 148', HOOF, 5),
      circle(160, 204, 58, C.white),
      `<path d="M206 176 Q222 226 180 254 Q212 258 214 214 Z" fill="#9FD3F5" opacity="0.45"/>`,
      ...[186, 210, 234].map((y) => dot(160, y, 7.5)),
      circle(160, 122, 42, C.white),
      `<path d="M194 104 Q206 140 172 160 Q200 162 200 120 Z" fill="#9FD3F5" opacity="0.45"/>`,
      path('M120 150 Q160 170 200 150 L202 166 Q160 188 118 166 Z', C.coral),
      path('M176 166 L192 206 L174 210 L164 172 Z', C.coral),
      line(178, 204, 176, 214, 4, C.coral), line(186, 202, 186, 212, 4, C.coral),
      line(140, 160, 140, 176, 4, '#FFB3C1'), line(178, 178, 186, 198, 4, '#FFB3C1'),
      path('M124 102 Q124 64 160 64 Q196 64 196 102 Z', C.blue),
      rect(116, 94, 88, 18, 9, C.sky),
      circle(160, 62, 10, C.white),
      thin('M158 128 L186 136 L158 142 Z', C.orange, 4),
      ...[[146, 148], [153, 152], [160, 154], [167, 152], [174, 148]].map(([x, y]) => dot(x, y, 2.6)),
      eyes(160, 120, 0.68),
      flake(76, 86), flake(248, 98, 8),
    ].join(''),
  },
]
