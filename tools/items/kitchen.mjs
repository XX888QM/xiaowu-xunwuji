import { C, INK, rect, circle, ellipse, path, shine, shade, face, line } from './kit.mjs'

// 厨房餐具组：先大块底色 → 阴影/高光 → 细节 → 脸
const g = (t, body) => `<g transform="${t}">${body}</g>`
// 粗管子（把手/提梁）：先画墨线粗管，再画彩色细管
const tube = (d, color, w = 12) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 12}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

const rimDots = (cx, cy, rx, ry, n, r, fill) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return `<circle cx="${(cx + Math.cos(a) * rx).toFixed(1)}" cy="${(cy + Math.sin(a) * ry).toFixed(1)}" r="${r}" fill="${fill}"/>`
  }).join('')

export const ITEMS = [
  {
    id: 'plate', name: '盘子',
    svg: [
      ellipse(160, 166, 110, 100, C.white),
      rimDots(160, 166, 95, 86, 14, 6.5, C.coral),
      ellipse(160, 166, 76, 68, '#EAF6FF'),
      `<ellipse cx="160" cy="166" rx="62" ry="55" fill="none" stroke="#BFE3FA" stroke-width="5"/>`,
      shine('M98 146 Q108 112 150 104 Q118 120 110 152 Z', 0.9),
      shade('M94 214 Q160 254 228 206 Q218 242 160 250 Q110 246 94 214 Z', 0.14),
      shade('M104 196 Q160 236 216 196 Q206 222 160 228 Q120 226 104 196 Z', 0.08),
      face(160, 162, 0.95),
    ].join(''),
  },
  {
    id: 'bowl', name: '碗',
    svg: [
      rect(122, 226, 76, 26, 8, C.navy),
      // 米饭
      path('M66 136 Q70 92 104 80 Q118 58 146 64 Q164 50 184 62 Q212 58 222 82 Q252 96 254 136 Q160 156 66 136 Z', C.white),
      path('M110 96 q6 -4 10 0 M150 82 q6 -4 10 0 M190 92 q6 -4 10 0 M130 116 q6 -4 10 0 M174 112 q6 -4 10 0', 'none', 'stroke-width="4"'),
      // 碗身
      path('M54 132 Q160 160 266 132 Q264 236 160 240 Q56 236 54 132 Z', C.sky),
      `<path d="M62 168 Q160 192 258 168 L254 186 Q160 210 66 186 Z" fill="${C.white}" opacity="0.9"/>`,
      '<circle cx="92" cy="178" r="4" fill="#4EA8F0"/><circle cx="228" cy="178" r="4" fill="#4EA8F0"/>',
      shade('M190 226 Q246 214 260 150 Q262 222 200 236 Z', 0.16),
      shine('M70 150 Q76 186 96 206 Q74 200 66 156 Z', 0.7),
      face(160, 196, 0.8),
    ].join(''),
  },
  {
    id: 'fork', name: '叉子',
    svg: g('rotate(30 160 160)', [
      // 叉齿
      rect(107, 34, 20, 92, 10, C.silver),
      rect(133, 34, 20, 92, 10, C.silver),
      rect(159, 34, 20, 92, 10, C.silver),
      rect(185, 34, 20, 92, 10, C.silver),
      path('M104 106 L208 106 Q210 166 156 170 Q102 166 104 106 Z', C.silver),
      shine('M112 114 Q114 150 140 162 Q118 158 112 130 Z', 0.85),
      shine('M111 44 L117 44 L117 100 L111 100 Z', 0.7),
      rect(144, 160, 24, 36, 8, C.silver),
      // 手柄
      path('M138 190 L174 190 Q194 240 184 274 Q156 290 130 274 Q120 240 138 190 Z', C.coral),
      shine('M140 204 Q132 236 136 262 L145 262 Q141 234 148 204 Z', 0.55),
      shade('M178 208 Q190 244 182 268 Q172 278 164 278 Q182 246 172 206 Z', 0.16),
      `<path d="M157 240 c-7 -9 -17 -2 -11 6 l11 11 l11 -11 c6 -8 -4 -15 -11 -6 Z" fill="${C.white}"/>`,
    ].join('')),
  },
  {
    id: 'chopsticks', name: '筷子',
    svg: [
      // 筷架
      path('M92 226 Q94 196 126 200 Q166 210 200 200 Q234 196 236 226 Q238 258 202 254 Q166 244 126 254 Q90 258 92 226 Z', C.pink),
      shine('M106 212 Q118 204 132 208 Q116 214 110 224 Z', 0.8),
      shade('M150 246 Q184 238 220 250 Q190 260 160 250 Z', 0.12),
      face(188, 222, 0.68),
      // 两根筷子（搭在筷架上）
      g('rotate(30 160 160)', [
        path('M124 40 L148 40 L143 274 L130 274 Z', C.wood),
        rect(122, 34, 28, 72, 9, C.coral),
        line(126, 90, 146, 90, 6, C.amber),
        shine('M128 114 L133 114 L133 256 L131 256 Z', 0.6),
      ].join('')),
      g('rotate(25 160 160)', [
        path('M166 40 L190 40 L184 274 L172 274 Z', C.wood),
        rect(164, 34, 28, 72, 9, C.coral),
        line(168, 90, 188, 90, 6, C.amber),
        shine('M170 114 L175 114 L175 256 L173 256 Z', 0.6),
      ].join('')),
    ].join(''),
  },
  {
    id: 'pot', name: '汤锅',
    svg: [
      // 蒸汽
      tube('M100 74 q-10 -12 0 -22', C.white, 6),
      tube('M220 74 q10 -12 0 -22', C.white, 6),
      // 两侧把手
      rect(48, 150, 40, 24, 12, C.navy),
      rect(232, 150, 40, 24, 12, C.navy),
      // 锅身
      path('M74 132 L246 132 L242 226 Q240 252 212 254 L108 254 Q80 252 78 226 Z', C.coral),
      `<rect x="78" y="146" width="164" height="14" fill="${C.white}" opacity="0.85"/>`,
      shade('M206 160 L242 160 L240 226 Q238 250 212 252 L196 252 Q224 238 226 214 Z', 0.16),
      shine('M90 168 L104 168 L104 226 Q104 238 112 244 Q92 242 90 224 Z', 0.6),
      // 锅盖
      path('M66 134 Q70 92 160 86 Q250 92 254 134 Z', C.amber),
      rect(62, 126, 196, 16, 8, C.amber),
      shine('M92 116 Q112 98 150 94 Q118 106 104 122 Z', 0.7),
      rect(140, 70, 40, 20, 10, C.navy),
      circle(160, 66, 8, C.navy),
      face(160, 196, 0.9),
    ].join(''),
  },
  {
    id: 'pan', name: '平底锅',
    svg: [
      // 手柄
      g('rotate(14 222 146)', [
        rect(214, 132, 62, 30, 15, C.wood),
        circle(262, 147, 5, C.cream),
        shine('M226 139 L254 139 L254 144 L226 144 Z', 0.55),
        rect(206, 136, 22, 22, 6, '#6D7480'),
      ].join('')),
      // 锅壁 + 锅沿 + 锅底
      path('M48 142 Q52 230 136 234 Q220 230 224 142 Z', C.coral),
      shade('M184 160 L222 150 Q218 226 140 232 Q200 212 184 160 Z', 0.18),
      shine('M60 160 Q66 200 92 218 Q66 214 58 168 Z', 0.55),
      ellipse(136, 142, 88, 58, '#5A6170'),
      ellipse(136, 148, 74, 45, C.silver),
      shine('M80 134 Q98 112 140 108 Q106 122 94 144 Z', 0.85),
      face(136, 146, 0.9),
    ].join(''),
  },
  {
    id: 'kettle', name: '水壶',
    svg: [
      // 提梁
      tube('M108 120 Q108 58 160 58 Q212 58 212 120', C.navy, 14),
      // 壶嘴
      path('M96 196 Q70 156 58 112 L80 104 Q96 150 120 174 Z', C.teal),
      ellipse(69, 108, 14, 7, C.teal, 'transform="rotate(-20 69 108)"'),
      // 壶身
      path('M66 244 Q60 160 112 124 L208 124 Q260 160 254 244 Q254 256 240 256 L80 256 Q66 256 66 244 Z', C.teal),
      shade('M212 136 Q252 168 248 238 Q246 250 236 252 L210 252 Q236 220 226 160 Z', 0.16),
      shine('M92 168 Q100 144 116 134 Q104 156 100 182 Z', 0.7),
      `<path d="M74 226 L246 226" stroke="${C.white}" stroke-width="8" opacity="0.8"/>`,
      // 壶盖
      ellipse(160, 124, 50, 12, C.mint),
      circle(160, 104, 9, C.navy),
      rect(154, 108, 12, 10, 4, C.navy),
      face(160, 182, 0.95),
    ].join(''),
  },
  {
    id: 'bread', name: '面包',
    svg: [
      // 吐司外皮
      path('M78 258 L80 134 Q58 124 62 96 Q70 58 118 62 Q160 44 202 62 Q250 58 258 96 Q262 124 240 134 L242 258 Q242 266 232 266 L88 266 Q78 266 78 258 Z', '#DE9A50'),
      // 吐司芯
      `<path d="M96 248 L98 128 Q78 120 80 100 Q86 76 122 80 Q160 64 198 80 Q234 76 240 100 Q242 120 222 128 L224 248 Z" fill="#FFE6B0"/>`,
      shade('M196 92 Q234 84 232 108 Q228 124 210 130 L212 248 L190 248 Q200 190 196 120 Z', 0.07),
      // 小孔
      '<ellipse cx="116" cy="222" rx="5" ry="3" fill="#E9C27E"/><ellipse cx="200" cy="230" rx="4" ry="3" fill="#E9C27E"/><ellipse cx="128" cy="110" rx="4" ry="3" fill="#E9C27E"/><ellipse cx="206" cy="112" rx="5" ry="3" fill="#E9C27E"/>',
      // 黄油块
      g('rotate(-10 196 92)', [
        rect(172, 80, 48, 30, 7, C.butter),
        shine('M178 86 L198 86 L198 92 L178 92 Z', 0.8),
        shade('M174 104 L218 104 L218 108 L174 108 Z', 0.18),
      ].join('')),
      shine('M70 98 Q78 72 108 70 Q86 82 80 104 Z', 0.55),
      face(160, 174, 1.0),
    ].join(''),
  },
  {
    id: 'egg', name: '鸡蛋',
    svg: [
      // 蛋杯底座
      ellipse(160, 254, 52, 13, C.coral),
      rect(142, 222, 36, 32, 8, C.coral),
      // 鸡蛋
      path('M160 50 C210 50 232 128 232 166 C232 206 200 228 160 228 C120 228 88 206 88 166 C88 128 110 50 160 50 Z', '#FCE6C8'),
      shine('M118 92 Q132 66 154 62 Q134 78 126 106 Z', 0.85),
      shade('M206 110 Q226 150 222 180 Q214 196 200 200 Q214 160 196 112 Z', 0.12),
      '<circle cx="190" cy="92" r="4" fill="#E6BE90"/><circle cx="204" cy="112" r="3" fill="#E6BE90"/><circle cx="118" cy="128" r="3" fill="#E6BE90"/><circle cx="182" cy="76" r="2.5" fill="#E6BE90"/>',
      // 蛋杯
      path('M84 168 Q90 230 160 234 Q230 230 236 168 Z', C.coral),
      '<circle cx="120" cy="200" r="7" fill="#fff" opacity="0.85"/><circle cx="160" cy="208" r="7" fill="#fff" opacity="0.85"/><circle cx="200" cy="200" r="7" fill="#fff" opacity="0.85"/>',
      shine('M98 178 Q104 206 122 220 Q100 214 94 182 Z', 0.55),
      face(160, 132, 0.9),
    ].join(''),
  },
  {
    id: 'milk', name: '牛奶盒',
    svg: [
      // 侧面
      path('M190 124 L240 106 L240 244 L190 264 Z', '#CFE9FB'),
      // 屋顶侧面 + 正面三角
      path('M190 124 L140 78 L190 60 L240 106 Z', C.blue),
      path('M90 124 L140 78 L190 124 Z', C.white),
      // 封口
      path('M136 80 L136 66 L188 48 L188 62 Z', C.blue),
      // 正面
      rect(88, 124, 104, 140, 4, C.white),
      `<path d="M91 214 Q114 200 140 214 Q166 228 189 214 L189 261 L91 261 Z" fill="${C.sky}"/>`,
      shade('M196 128 L238 112 L238 242 L196 260 Z', 0.1),
      // 奶滴标志
      `<path d="M168 136 Q180 152 180 158 a12 12 0 0 1 -24 0 Q156 152 168 136 Z" fill="${C.sky}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
      '<circle cx="104" cy="240" r="5" fill="#fff" opacity="0.8"/><circle cx="172" cy="246" r="4" fill="#fff" opacity="0.8"/>',
      face(132, 178, 0.78),
    ].join(''),
  },
  {
    id: 'cutboard', name: '砧板',
    svg: g('rotate(-8 160 160)', [
      // 板子 + 把手
      path('M72 108 Q72 96 84 96 L134 96 L136 70 Q138 52 160 52 Q182 52 184 70 L186 96 L236 96 Q248 96 248 108 L248 252 Q248 266 234 266 L86 266 Q72 266 72 252 Z', C.wood),
      circle(160, 72, 9, C.paper),
      shade('M226 104 L240 104 L240 252 Q240 258 232 258 L94 258 Q86 258 84 252 L226 252 Z', 0.14),
      shine('M84 110 L96 110 L96 236 L84 236 Z', 0.45),
      // 木纹
      `<path d="M110 120 Q132 128 128 150 M200 210 Q218 222 214 244 M96 230 Q120 236 140 232 M196 118 Q220 124 228 140" fill="none" stroke="${C.woodDark}" stroke-width="4" stroke-linecap="round"/>`,
      // 黄瓜片
      circle(204, 150, 22, C.moss),
      `<circle cx="204" cy="150" r="14" fill="${C.mint}"/>`,
      '<circle cx="199" cy="146" r="2.5" fill="#4CC77F"/><circle cx="209" cy="152" r="2.5" fill="#4CC77F"/><circle cx="202" cy="157" r="2.5" fill="#4CC77F"/>',
      circle(214, 200, 20, C.orange),
      `<circle cx="214" cy="200" r="10" fill="${C.amber}"/>`,
      circle(178, 230, 18, C.moss),
      `<circle cx="178" cy="230" r="11" fill="${C.mint}"/>`,
      face(128, 184, 0.85),
    ].join('')),
  },
]
