import { C, INK, rect, circle, ellipse, path, shine, shade, face, line, stroke } from './kit.mjs'

// 卧室衣物组：袜子、帽子、围巾、衣服、衣架、睡帽、眼罩、手套、毛绒兔、书包
// 粗管线（描边 + 内芯色），画衣架钩、背带、眼罩松紧带用
const tube = (d, color, w = 10) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 12}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
// 闭着的眼睛（弯弯）+ 睫毛
const sleepyEyes = (cx, cy, s = 1, lashes = false) => [-1, 1].map((k) => {
  const x = cx + k * 30 * s
  let out = `<path d="M${x - 12 * s} ${cy} Q${x} ${cy + 11 * s} ${x + 12 * s} ${cy}" fill="none" stroke="${INK}" stroke-width="${4.5 * s}" stroke-linecap="round"/>`
  if (lashes) out += [-8, 0, 8].map((dx) => line(x + dx * s, cy + 6 * s, x + dx * 1.3 * s, cy + 13 * s, 3.5 * s)).join('')
  out += `<ellipse cx="${x + k * 8 * s}" cy="${cy + 18 * s}" rx="${10 * s}" ry="${6 * s}" fill="#FF8FA3" opacity="0.6"/>`
  return out
}).join('')
const star = (cx, cy, r, fill) => {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.48 : r
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`)
  }
  return `<path d="M${pts.join(' L')} Z" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
}

const SOCK = 'M106 92 L188 92 L190 176 Q192 190 208 194 L238 202 Q268 212 263 238 Q258 264 228 260 L146 252 Q102 246 104 202 Z'
const SCARF_L = 'M124 146 Q138 140 150 148 L132 238 Q118 242 102 238 Z'
const SCARF_R = 'M146 148 Q160 140 172 146 L200 242 Q186 246 170 244 Z'
const RING = 'M64 108 A96 46 0 1 0 256 108 A96 46 0 1 0 64 108 Z M98 100 A62 22 0 1 1 222 100 A62 22 0 1 1 98 100 Z'
const SHIRT = 'M112 70 L134 62 Q160 86 186 62 L208 70 L262 106 L238 150 L214 136 L214 250 Q160 260 106 250 L106 136 L82 150 L58 106 Z'
const MITTEN = 'M122 214 Q116 170 118 124 Q118 70 170 70 Q226 70 226 128 Q228 170 222 214 Z'

export const ITEMS = [
  {
    id: 'sock', name: '袜子',
    svg: [
      `<defs><clipPath id="sockClip"><path d="${SOCK}"/></clipPath></defs>`,
      path(SOCK, C.butter),
      `<g clip-path="url(#sockClip)">
        <rect x="90" y="104" width="120" height="12" fill="${C.coral}"/>
        <rect x="90" y="126" width="120" height="12" fill="${C.coral}"/>
        <path d="M96 196 Q120 214 152 210 L150 262 L90 262 Z" fill="${C.coral}"/>
        <path d="M232 196 Q214 228 226 266 L280 266 L280 196 Z" fill="${C.coral}"/>
        <path d="M100 236 Q150 256 270 244 L270 270 L90 270 Z" fill="#3A2A22" opacity="0.14"/>
      </g>`,
      path('M105 203 Q122 214 152 210 L148 252', 'none', 'stroke-width="4"'),
      path('M232 200 Q216 228 228 260', 'none', 'stroke-width="4"'),
      path(SOCK, 'none'),
      rect(98, 58, 100, 40, 14, C.cream),
      ...[116, 134, 152, 170, 188].map((x) => line(x - 2, 68, x - 2, 88, 4, '#E2CFAE')),
      shine('M116 148 Q114 172 124 196 Q112 186 110 160 Z', 0.7),
      shine('M108 64 L150 64 Q130 70 110 74 Z', 0.8),
      face(148, 160, 0.72),
    ].join(''),
  },
  {
    id: 'hat', name: '帽子',
    svg: [
      ellipse(160, 200, 112, 46, '#F4C774'),
      shade('M58 204 Q160 250 262 204 Q250 236 160 240 Q72 236 58 204 Z', 0.16),
      ...[[86, 196, 70, 212], [110, 220, 98, 232], [212, 220, 224, 232], [236, 196, 252, 210]].map(([a, b, c, d]) => line(a, b, c, d, 3.5, '#C98F44')),
      path('M92 196 Q88 84 160 80 Q232 84 228 196 Q160 216 92 196 Z', '#F9D88A'),
      `<path d="M93 162 Q160 182 227 162 L228 194 Q160 214 92 194 Z" fill="${C.blue}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
      // 蝴蝶结
      path('M206 178 Q226 156 242 166 Q246 184 210 186 Z', C.blue),
      path('M206 182 Q222 200 236 212 Q216 214 202 188 Z', C.blue),
      circle(206, 182, 9, C.sky),
      // 小花
      ...[0, 72, 144, 216, 288].map((a) => {
        const r = (a * Math.PI) / 180
        return circle(120 + 10 * Math.cos(r), 178 + 10 * Math.sin(r), 8, C.pink, 'stroke-width="4"')
      }),
      circle(120, 178, 6, C.amber, 'stroke-width="3.5"'),
      ...[[130, 120, 140, 128], [176, 112, 186, 120], [200, 140, 208, 148]].map(([a, b, c, d]) => line(a, b, c, d, 3.5, '#D9A75A')),
      shine('M114 150 Q116 112 150 102 Q124 118 122 152 Z', 0.75),
      face(164, 128, 0.8),
    ].join(''),
  },
  {
    id: 'scarf', name: '围巾',
    svg: [
      `<defs><clipPath id="scarfL"><path d="${SCARF_L}"/></clipPath><clipPath id="scarfR"><path d="${SCARF_R}"/></clipPath>
        <clipPath id="scarfRing"><path d="${RING}" fill-rule="evenodd"/></clipPath></defs>`,
      // 一圈（绕脖子的环），里面那圈是暗色内侧
      ellipse(160, 108, 96, 46, C.coral),
      `<g clip-path="url(#scarfRing)">${[-60, -20, 20, 60].map((dx) => `<path d="M${160 + dx - 7} 50 Q${160 + dx * 1.2 - 7} 108 ${160 + dx - 7} 170 L${160 + dx + 7} 170 Q${160 + dx * 1.2 + 7} 108 ${160 + dx + 7} 50 Z" fill="${C.cream}"/>`).join('')}
        <path d="M60 120 Q160 176 260 120 L260 170 L60 170 Z" fill="#3A2A22" opacity="0.14"/></g>`,
      ellipse(160, 100, 62, 22, '#B8404F'),
      shade('M100 100 Q160 72 220 100 Q200 88 160 86 Q120 88 100 100 Z', 0.25),
      ellipse(160, 108, 96, 46, 'none'),
      shine('M80 96 Q100 70 140 64 Q104 78 90 104 Z', 0.6),
      // 流苏
      ...[106, 116, 126].map((x, i) => line(x, 238, x - 2 - i, 262, 5, INK)),
      ...[106, 116, 126].map((x, i) => line(x, 238, x - 2 - i, 260, 2.5, C.cream)),
      ...[178, 188, 198].map((x, i) => line(x, 242, x + 3 + i, 264, 5, INK)),
      ...[178, 188, 198].map((x, i) => line(x, 242, x + 3 + i, 262, 2.5, C.cream)),
      // 两条尾巴
      path(SCARF_R, C.coral),
      `<g clip-path="url(#scarfR)">${[170, 202, 230].map((y) => `<rect x="140" y="${y}" width="90" height="14" fill="${C.cream}"/>`).join('')}
        <path d="M150 140 L168 140 L194 250 L176 250 Z" fill="#3A2A22" opacity="0.12"/></g>`,
      path(SCARF_R, 'none'),
      path(SCARF_L, C.coral),
      `<g clip-path="url(#scarfL)">${[166, 198, 230].map((y) => `<rect x="96" y="${y}" width="60" height="14" fill="${C.cream}"/>`).join('')}</g>`,
      path(SCARF_L, 'none'),
      // 结
      path('M122 132 Q146 120 172 132 Q178 152 164 162 Q144 168 126 158 Q116 146 122 132 Z', '#F25C70'),
      path('M134 140 Q148 134 162 140', 'none', 'stroke-width="3.5"'),
      shine('M128 138 Q134 130 144 128 Q134 136 132 146 Z', 0.7),
    ].join(''),
  },
  {
    id: 'shirt', name: '衣服',
    svg: [
      path(SHIRT, C.sky),
      shade('M106 220 Q160 236 214 220 L214 250 Q160 260 106 250 Z', 0.15),
      path('M134 62 Q160 92 186 62', 'none'),
      path('M128 66 Q160 104 192 66 L186 62 Q160 86 134 62 Z', C.blue),
      line(84, 120, 104, 136, 4, '#4C9BD6'), line(236, 120, 216, 136, 4, '#4C9BD6'),
      path('M106 132 L106 150', 'none', 'stroke-width="4"'),
      path('M214 132 L214 150', 'none', 'stroke-width="4"'),
      rect(178, 194, 28, 30, 6, C.butter, 'stroke-width="4.5"'),
      line(182, 202, 202, 202, 3, '#E0B840'),
      star(126, 216, 9, C.butter),
      shine('M118 100 Q116 140 120 176 Q108 150 110 100 Z', 0.7),
      face(160, 150, 0.8),
    ].join(''),
  },
  {
    id: 'hanger', name: '衣架',
    svg: [
      tube('M160 122 L160 100 Q160 72 184 72 Q206 72 206 94 Q206 110 192 112', C.silver, 9),
      `<path d="M160 116 Q206 142 260 186 Q276 200 262 214 L58 214 Q44 200 60 186 Q114 142 160 116 Z M160 148 Q184 162 214 186 L106 186 Q136 162 160 148 Z"
        fill="${C.wood}" fill-rule="evenodd" ${stroke}/>`,
      shade('M58 214 L262 214 Q272 208 270 198 L52 198 Q48 208 58 214 Z', 0.18),
      shine('M76 186 Q116 150 156 128 Q124 154 96 184 Z', 0.55),
      line(80, 202, 120, 202, 3.5, C.woodDark), line(150, 205, 210, 205, 3.5, C.woodDark),
      line(212, 168, 238, 188, 3.5, C.woodDark),
      rect(148, 108, 24, 22, 7, C.silver),
      line(152, 116, 168, 116, 3, C.grayDark),
      // 小挂钩缺口装饰
      shine('M196 76 Q204 80 204 90 Q200 82 192 80 Z', 0.9),
    ].join(''),
  },
  {
    id: 'nightcap', name: '睡帽',
    svg: [
      path('M78 214 Q86 128 156 88 Q214 58 248 94 Q262 110 258 140 Q240 116 214 118 Q194 150 240 214 Z', C.navy),
      shade('M200 120 Q190 160 236 214 L210 214 Q178 170 196 122 Z', 0.2),
      shine('M98 196 Q104 140 150 104 Q118 140 112 196 Z', 0.35),
      star(136, 150, 12, C.butter),
      star(196, 98, 9, C.butter),
      star(112, 190, 8, C.butter),
      path('M178 138 A20 20 0 1 0 196 172 A15 15 0 1 1 178 138 Z', C.butter, 'stroke-width="3.5"'),
      circle(254, 148, 24, C.white),
      shade('M240 160 Q256 174 274 158 Q270 172 254 174 Q242 170 240 160 Z', 0.15),
      `<path d="M66 214 Q62 200 76 196 Q118 204 160 204 Q204 204 246 196 Q260 200 256 214 L256 238 Q258 252 244 254 Q200 246 160 248 Q118 246 78 254 Q62 252 66 238 Z" fill="#FFFDF8" ${stroke}/>`,
      ...[[92, 222], [124, 232], [158, 220], [192, 232], [226, 222], [108, 240], [176, 240], [212, 242]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${C.lilac}"/>`),
      shade('M70 236 Q110 246 160 244 Q210 246 254 236 L254 240 Q258 252 244 254 Q200 246 160 248 Q118 246 78 254 Q62 252 66 240 Z', 0.15),
      shine('M246 132 Q256 128 262 136 Q254 134 248 140 Z', 0.9),
    ].join(''),
  },
  {
    id: 'eyemask', name: '眼罩',
    svg: [
      tube('M72 150 Q160 66 248 150', C.pink, 8),
      path('M66 156 Q66 110 114 110 Q142 110 160 124 Q178 110 206 110 Q254 110 254 156 Q254 212 206 210 Q178 208 160 190 Q142 208 114 210 Q66 212 66 156 Z', C.lilac),
      path('M80 156 Q80 124 114 124 Q140 124 160 138 Q180 124 206 124 Q240 124 240 156 Q240 196 206 196 Q180 194 160 176 Q140 194 114 196 Q80 196 80 156 Z', 'none', 'stroke="#fff" stroke-width="3.5" stroke-dasharray="7 7" opacity="0.85"'),
      shade('M70 170 Q86 208 120 206 Q144 204 160 188 Q176 204 200 206 Q234 208 250 170 Q246 196 206 204 Q178 204 160 186 Q142 204 114 204 Q80 202 70 170 Z', 0.15),
      shine('M84 138 Q96 116 124 116 Q100 124 92 146 Z', 0.7),
      // 蝴蝶结
      path('M160 116 Q144 96 132 104 Q128 122 160 120 Z', C.coral),
      path('M160 116 Q176 96 188 104 Q192 122 160 120 Z', C.coral),
      circle(160, 117, 7, C.rose, 'stroke-width="4"'),
      `<g transform="translate(0 6)">${sleepyEyes(160, 152, 1.25, true).replace(/cx="(\d+(\.\d+)?)" cy="(\d+(\.\d+)?)" rx/g, (m, x, _a, y) => `cx="${+x}" cy="${+y}" rx`)}</g>`,
    ].join(''),
  },
  {
    id: 'glove', name: '手套',
    svg: [
      `<g transform="rotate(-8 170 160)">`,
      ellipse(112, 172, 20, 36, C.teal, 'transform="rotate(-28 112 172)"'),
      path(MITTEN, C.teal),
      shade('M200 90 Q224 110 222 150 L222 214 L198 214 Q212 150 200 90 Z', 0.15),
      shine('M134 120 Q136 92 160 82 Q144 100 144 126 Z', 0.6),
      shine('M100 150 Q106 140 114 142 Q106 148 104 160 Z', 0.6),
      path('M172 200 Q160 190 160 182 Q160 174 168 174 Q172 174 172 180 Q172 174 176 174 Q184 174 184 182 Q184 190 172 200 Z', C.coral, 'stroke-width="3.5"'),
      rect(110, 206, 122, 48, 14, C.cream),
      ...[128, 146, 164, 182, 200, 218].map((x) => line(x, 216, x, 244, 4, '#E2CFAE')),
      shine('M118 212 L160 212 Q140 218 120 222 Z', 0.85),
      face(172, 128, 0.8),
      `</g>`,
    ].join(''),
  },
  {
    id: 'bunny', name: '毛绒兔',
    svg: [
      // 耳朵
      ellipse(124, 96, 20, 46, C.pink, 'transform="rotate(-12 124 96)"'),
      ellipse(124, 100, 9, 32, C.coral, 'transform="rotate(-12 124 100)" stroke="none"'),
      path('M178 112 Q182 58 222 56 Q252 58 246 82 Q238 100 200 108 Q190 118 178 112 Z', C.pink),
      path('M190 104 Q196 72 222 68 Q238 70 232 82 Q224 94 196 106 Z', C.coral, 'stroke="none"'),
      // 身体 + 脚
      ellipse(160, 224, 58, 42, C.pink),
      ellipse(160, 230, 32, 26, C.cream, 'stroke-width="4"'),
      ellipse(116, 258, 22, 13, C.pink),
      ellipse(204, 258, 22, 13, C.pink),
      ellipse(116, 258, 9, 6, C.coral, 'stroke="none"'),
      ellipse(204, 258, 9, 6, C.coral, 'stroke="none"'),
      ellipse(104, 214, 14, 20, C.pink, 'transform="rotate(25 104 214)"'),
      ellipse(216, 214, 14, 20, C.pink, 'transform="rotate(-25 216 214)"'),
      // 头
      ellipse(160, 148, 68, 54, C.pink),
      shade('M96 166 Q120 204 160 202 Q200 204 224 166 Q220 196 160 204 Q104 200 96 166 Z', 0.15),
      shine('M110 122 Q124 100 152 98 Q126 108 116 132 Z', 0.7),
      // 缝线
      path('M160 96 L160 108', 'none', 'stroke-width="3" stroke-dasharray="3 5"'),
      // 领结
      path('M160 196 Q138 182 134 196 Q138 212 160 200 Z', C.sky, 'stroke-width="4.5"'),
      path('M160 196 Q182 182 186 196 Q182 212 160 200 Z', C.sky, 'stroke-width="4.5"'),
      circle(160, 198, 6, C.blue, 'stroke-width="4"'),
      face(160, 146, 0.85),
      ellipse(160, 160, 5, 3.5, C.rose),
    ].join(''),
  },
  {
    id: 'bag', name: '书包',
    svg: [
      tube('M136 84 Q136 56 160 56 Q184 56 184 84', C.moss, 8),
      rect(84, 80, 152, 180, 42, C.moss),
      shade('M84 214 L236 214 L236 220 Q236 260 194 260 L126 260 Q84 260 84 220 Z', 0.15),
      path('M84 124 Q84 80 126 80 L194 80 Q236 80 236 124 Q160 138 84 124 Z', '#3DAE6C'),
      shine('M96 140 Q96 102 120 90 Q106 112 106 146 Z', 0.55),
      rect(106, 176, 108, 70, 20, C.butter),
      path('M112 196 Q160 204 208 196', 'none', 'stroke-width="4"'),
      line(176, 194, 176, 212, 4),
      circle(176, 216, 5, C.silver, 'stroke-width="3.5"'),
      shine('M114 186 Q130 180 150 182 Q130 186 118 194 Z', 0.8),
      rect(110, 116, 18, 30, 6, C.orange, 'stroke-width="4.5"'),
      rect(192, 116, 18, 30, 6, C.orange, 'stroke-width="4.5"'),
      face(160, 150, 0.7),
    ].join(''),
  },
]
