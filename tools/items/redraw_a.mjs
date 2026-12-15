import { C, INK, rect, circle, path, shine, shade, face, line } from './kit.mjs'

// 重画：钢笔、尺子、手机、手表（旧图在小尺寸下认不出来）。
// kit 的图形写死 6 号线，细线用 thin()/dot()。
const thin = (d, fill = 'none', w = 4) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
const dot = (cx, cy, r, fill = INK) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
const box = (x, y, w, h, r, fill, sw = 3.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`
const g = (t, body) => `<g transform="${t}">${body}</g>`

// 尺子上的“数字”：用细线画成 0~5 的样子（不用 <text>），中心 x,y，高 14。
const digit = (n, x, y) => thin([
  `M${x} ${y - 7} Q${x + 5} ${y - 7} ${x + 5} ${y} Q${x + 5} ${y + 7} ${x} ${y + 7} Q${x - 5} ${y + 7} ${x - 5} ${y} Q${x - 5} ${y - 7} ${x} ${y - 7} Z`,
  `M${x - 3} ${y - 4} L${x + 1} ${y - 7} L${x + 1} ${y + 7}`,
  `M${x - 4.5} ${y - 3} Q${x - 4} ${y - 7} ${x} ${y - 7} Q${x + 4.5} ${y - 7} ${x + 4.5} ${y - 3} Q${x + 4.5} ${y} ${x - 4.5} ${y + 7} L${x + 4.5} ${y + 7}`,
  `M${x - 4} ${y - 7} L${x + 4} ${y - 7} L${x} ${y - 1} Q${x + 5} ${y - 1} ${x + 5} ${y + 3} Q${x + 5} ${y + 7} ${x} ${y + 7} Q${x - 3} ${y + 7} ${x - 4.5} ${y + 5}`,
  `M${x + 2} ${y + 7} L${x + 2} ${y - 7} L${x - 5} ${y + 3} L${x + 5} ${y + 3}`,
  `M${x + 4} ${y - 7} L${x - 3} ${y - 7} L${x - 4} ${y - 1} Q${x} ${y - 2.5} ${x + 3} ${y - 1} Q${x + 5} ${y + 1} ${x + 5} ${y + 3} Q${x + 4.5} ${y + 7} ${x} ${y + 7} Q${x - 3} ${y + 7} ${x - 4.5} ${y + 5}`,
][n], 'none', 3.2)

const PEN = '#5468C4'
const PEN_D = '#3F4F9E'
const NIB = '#E4EAF0'

export const ITEMS = [
  {
    id: 'pen', name: '钢笔',
    // 先横着画（笔尖朝右），再整体转 45°：笔帽在左上，笔尖在右下。
    svg: g('translate(-9 -11) translate(160 160) scale(0.95) translate(-160 -160) rotate(45 160 160)', [
      // 笔帽（套在笔尾）+ 笔夹
      path('M100 130 L52 130 Q24 130 24 158 L24 162 Q24 190 52 190 L100 190 Z', PEN_D),
      shine('M46 138 L94 138 L94 146 L40 148 Q40 140 46 138 Z', 0.35),
      rect(38, 116, 60, 15, 7.5, C.amber),
      circle(98, 123.5, 10, C.amber),
      // 金环
      rect(98, 127, 15, 66, 4, C.amber),
      // 笔杆
      rect(111, 132, 100, 56, 9, PEN),
      shine('M120 140 L202 140 L202 149 L120 150 Z', 0.45),
      shade('M118 172 L206 172 L206 181 L118 181 Z', 0.18),
      rect(207, 133, 13, 54, 4, C.amber),
      // 握位
      path('M218 137 L236 141 L236 179 L218 183 Z', '#33406F'),
      // 金属笔尖：中缝 + 小孔
      path('M232 133 Q266 136 300 160 Q266 184 232 187 Z', NIB),
      shine('M242 142 Q264 145 282 155 Q262 150 242 151 Z', 0.9),
      line(262, 160, 296, 160, 5),
      circle(256, 160, 7.5, '#fff'),
      thin('M241 145 Q249 160 241 175', 'none', 4),
    ].join('')) + [
      // 一滴墨水（不跟着转，保持水滴朝上）
      path('M254 222 Q269 243 269 254 A15 15 0 0 1 239 254 Q239 243 254 222 Z', C.blue),
      shine('M246 252 Q246 243 251 237 Q249 247 251 256 Z', 0.8),
    ].join(''),
  },
  {
    id: 'ruler', name: '尺子',
    // 横着画再转 -40°。刻度长短交替，长刻度下面是 0~5 的小数字。
    svg: g('rotate(-40 160 160)', (() => {
      const ticks = []
      for (let k = 0; k < 12; k++) {
        const x = 58 + k * 18.4
        ticks.push(line(x, 132, x, 132 + (k % 2 ? 14 : 27), 5))
        if (k % 2 === 0) ticks.push(digit(k / 2, x, 172))
      }
      return [
        rect(40, 129, 240, 62, 10, C.mint),
        shade('M43 180 L277 180 L277 182 Q277 188 269 188 L51 188 Q43 188 43 182 Z', 0.14),
        shine('M118 151 L262 151 L260 158 L116 158 Z', 0.6),
        ...ticks,
        circle(264, 173, 6.5, '#fff'),
      ].join('')
    })()),
  },
  {
    id: 'phone', name: '手机',
    svg: [
      // 侧键
      rect(84, 104, 12, 24, 4, C.coral),
      rect(84, 136, 12, 24, 4, C.coral),
      rect(224, 116, 12, 36, 4, C.coral),
      // 机身（深色边框）+ 亮屏
      rect(92, 52, 136, 216, 28, '#4A4E6E'),
      `<rect x="102" y="63" width="116" height="194" rx="18" fill="#D3F0FF"/>`,
      // 顶部听筒（药丸）
      `<rect x="141" y="70" width="38" height="11" rx="5.5" fill="${INK}"/>`,
      // 屏幕上的笑脸
      face(160, 97, 0.52),
      // 3×4 彩色图标
      ...[[C.coral, C.amber, C.moss], [C.blue, C.purple, C.orange], [C.teal, C.pink, C.sky], [C.butter, C.rose, C.lilac]]
        .flatMap((row, r) => row.map((fill, c) => box(114 + c * 34, 120 + r * 29, 24, 24, 7, fill))),
      // 底部小横条
      `<rect x="137" y="240" width="46" height="6" rx="3" fill="${INK}" opacity="0.7"/>`,
      shine('M108 74 Q108 68 116 68 L124 68 L108 96 Z', 0.7),
    ].join(''),
  },
  {
    id: 'watch', name: '手表',
    svg: (() => {
      const ticks = []
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        const big = i % 3 === 0
        ticks.push(dot(160 + Math.sin(a) * 35, 160 - Math.cos(a) * 35, big ? 4.6 : 2.6))
      }
      const hand = (deg, len, w) => {
        const a = (deg * Math.PI) / 180
        return line(160, 160, 160 + Math.sin(a) * len, 160 - Math.cos(a) * len, w)
      }
      return [
        // 上表带 + 表扣
        path('M126 118 L132 60 Q132 50 142 50 L178 50 Q188 50 188 60 L194 118 Z', C.sky),
        rect(116, 56, 88, 32, 12, C.silver),
        `<rect x="128" y="65" width="64" height="14" rx="5" fill="${C.sky}" stroke="${INK}" stroke-width="3.5"/>`,
        line(160, 58, 160, 86, 5),
        rect(126, 94, 68, 12, 4, '#5BB8E8'),
        // 下表带 + 扣眼
        path('M126 202 L132 260 Q132 270 142 270 L178 270 Q188 270 188 260 L194 202 Z', C.sky),
        dot(160, 226, 5), dot(160, 242, 5), dot(160, 258, 5),
        shine('M140 214 L147 214 L147 258 L142 258 Z', 0.55),
        // 表冠
        rect(212, 149, 20, 22, 6, C.silver),
        // 银色表壳 + 表盘
        circle(160, 160, 56, C.silver),
        `<circle cx="160" cy="160" r="44" fill="#FFFDF6" stroke="${INK}" stroke-width="4"/>`,
        shine('M112 142 Q120 112 150 106 Q126 120 120 148 Z', 0.85),
        ...ticks,
        `<ellipse cx="138" cy="178" rx="8" ry="5" fill="#FF8FA3" opacity="0.6"/>`,
        `<ellipse cx="182" cy="178" rx="8" ry="5" fill="#FF8FA3" opacity="0.6"/>`,
        // 10:10 的指针（像在笑）
        hand(-58, 21, 6.5),
        hand(62, 29, 5.5),
        dot(160, 160, 6.5, C.coral),
      ].join('')
    })(),
  },
]
