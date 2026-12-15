import { C, INK, rect, circle, ellipse, path, shine, shade, face } from './kit.mjs'

// 重画：台灯、水桶、篮子（旧图小尺寸认不出）。轮廓优先，细节宁少勿乱。
const g = (t, body) => `<g transform="${t}">${body}</g>`
const thin = (d, fill = 'none', w = 4) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
// 粗杆子：先画一道宽墨线当描边，再在上面画彩色芯
const bar = (d, w, color, extra = '') => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 12}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`

const LAMP = '#FF6B6B', LAMP_D = '#D9474F', GLOW = '#FFF3A6'
// 草绿（偏黄一点），和青绿色的水壶、书包拉开
const BK = '#5CCB5C', BK_D = '#3AA445', BK_IN = '#D2F5C6', WATER = '#6CCBFF'
const WOOD_L = '#F6D193', RED = '#E5484D'

export const ITEMS = [
  {
    id: 'lamp', name: '台灯',
    svg: [
      `<defs><linearGradient id="rbBeam" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stop-color="${C.butter}" stop-opacity="0.85"/>
        <stop offset="1" stop-color="${C.butter}" stop-opacity="0.15"/>
      </linearGradient></defs>`,
      // 灯光（最底层，往下渐淡）+ 桌面光斑
      `<path d="M136 178 L242 118 Q264 168 262 254 L176 254 Z" fill="url(#rbBeam)"/>`,
      `<ellipse cx="220" cy="254" rx="42" ry="9" fill="${C.butter}" opacity="0.9"/>`,
      // 圆底座
      ellipse(104, 252, 52, 14, LAMP_D),
      path('M68 250 Q70 222 104 220 Q138 222 140 250 Q104 260 68 250 Z', LAMP),
      shine('M78 242 Q82 230 98 226 Q86 234 84 246 Z', 0.6),
      // 两节折臂 + 关节
      bar('M104 228 L68 152 L148 82', 13, C.silver),
      circle(104, 228, 10, C.navy),
      circle(68, 152, 12, C.amber),
      // 斜着的锥形灯罩（开口朝右下）
      g('translate(148 82) rotate(-30)', [
        rect(-17, -20, 34, 26, 10, LAMP_D),
        path('M-24 0 L24 0 L66 76 Q0 94 -66 76 Z', LAMP),
        shade('M18 6 L24 4 L62 70 Q48 76 40 76 Z', 0.15),
        ellipse(0, 78, 64, 14, GLOW),
        shine('M-22 8 L-10 8 L-46 66 L-56 64 Z', 0.55),
        face(4, 42, 0.7),
      ].join('')),
      circle(148, 82, 10, C.amber),
    ].join(''),
  },
  {
    id: 'bucket', name: '水桶',
    svg: [
      // 提手（在桶后面）+ 中间握把
      bar('M62 122 C58 34 262 34 258 122', 6, C.silver),
      rect(134, 46, 52, 20, 10, C.amber),
      // 桶身（上宽下窄）
      path('M66 118 L96 246 Q160 266 224 246 L254 118 Z', BK),
      shade('M246 132 L220 240 Q200 254 176 256 Q212 236 230 132 Z', 0.14),
      shine('M80 142 L96 142 L112 236 Q102 234 100 228 Z', 0.5),
      thin('M86 192 Q160 212 234 192'),
      // 桶口：外沿 + 内壁 + 水（桶口画得偏俯视，水面露得多）
      ellipse(160, 118, 94, 32, BK_D),
      ellipse(160, 120, 80, 22, BK_IN),
      thin('M81 118 Q100 110 120 118 Q140 126 160 118 Q180 110 200 118 Q220 126 239 118 A79 22 0 0 1 81 118 Z', WATER),
      `<path d="M100 128 Q116 123 130 128 M180 132 Q192 128 204 132" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
      // 两个耳朵
      circle(62, 122, 11, C.amber),
      circle(258, 122, 11, C.amber),
      face(160, 214, 0.8),
    ].join(''),
  },
  {
    id: 'basket', name: '篮子',
    svg: [
      `<defs>
        <pattern id="rbWeave" width="52" height="44" patternUnits="userSpaceOnUse" x="56" y="156">
          <rect width="52" height="44" fill="${C.woodDark}"/>
          <rect x="2" y="5" width="22" height="12" rx="6" fill="${WOOD_L}"/>
          <rect x="33" y="2" width="12" height="18" rx="6" fill="${C.wood}"/>
          <rect x="28" y="27" width="22" height="12" rx="6" fill="${WOOD_L}"/>
          <rect x="7" y="24" width="12" height="18" rx="6" fill="${C.wood}"/>
        </pattern>
        <pattern id="rbGingham" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#fff"/>
          <rect width="12" height="24" fill="${RED}" opacity="0.65"/>
          <rect width="24" height="12" fill="${RED}" opacity="0.65"/>
        </pattern>
      </defs>`,
      // 编织提手（跨过篮口）
      bar('M82 150 C76 36 244 36 238 150', 14, C.wood),
      `<path d="M82 150 C76 36 244 36 238 150" fill="none" stroke="${C.woodDark}" stroke-width="14" stroke-dasharray="7 9"/>`,
      // 从篮口冒出来的格子布
      path('M88 146 Q96 124 124 128 Q144 112 170 124 Q198 114 222 132 Q230 138 232 146 Z', 'url(#rbGingham)'),
      // 篮身（编织纹）
      path('M58 150 L82 240 Q88 260 110 260 L210 260 Q232 260 238 240 L262 150 Z', 'url(#rbWeave)'),
      shade('M250 160 L230 244 Q224 256 208 258 L196 258 Q222 236 236 160 Z', 0.16),
      // 篮沿（粗麻绳）
      rect(50, 134, 220, 30, 15, C.wood),
      ...[78, 106, 134, 162, 190, 218, 246].map((x) => thin(`M${x - 8} 160 L${x + 8} 138`, 'none', 3.5)),
      // 搭在篮沿外面的布角
      path('M196 160 L250 160 Q244 188 228 206 Q208 186 196 160 Z', 'url(#rbGingham)'),
      shine('M60 140 Q64 136 72 136 L110 136 Q80 142 66 152 Z', 0.6),
      face(144, 208, 0.82),
    ].join(''),
  },
]
