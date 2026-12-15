import { C, INK, rect, circle, ellipse, path, shine, shade, face, line } from './kit.mjs'

// 浴室 / 书房 / 工具组贴纸。画法：大块底色 → 阴影/高光 → 细节 → 脸。
const S5 = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`
const g = (t, body) => `<g transform="${t}">${body}</g>`
// 计算器小按键（描边 5，按键太小用 6 会糊）
const key = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}" ${S5}/>`

export const ITEMS = [
  {
    id: 'towel', name: '毛巾',
    svg: [
      // 毛巾杆
      rect(60, 66, 200, 20, 10, C.wood),
      circle(62, 76, 13, C.woodDark),
      circle(258, 76, 13, C.woodDark),
      // 搭在杆后面的那一层
      path('M104 84 L252 84 L252 232 L104 232 Z', '#6CCFA8'),
      // 前面一层（搭过杆子）+ 流苏
      [94, 112, 130, 148, 166, 184, 202, 220].map((x) => `<rect x="${x}" y="240" width="8" height="20" rx="4" fill="${C.mint}" stroke="${INK}" stroke-width="4"/>`).join(''),
      path('M80 74 Q80 58 98 58 L222 58 Q240 58 240 74 L240 246 L80 246 Z', C.mint),
      shade('M83 84 L237 84 L237 96 Q160 106 83 96 Z', 0.13),
      shine('M90 110 Q90 100 98 100 L104 100 L104 180 L90 186 Z', 0.6),
      `<rect x="83" y="194" width="154" height="18" fill="${C.coral}"/>`,
      `<rect x="83" y="218" width="154" height="8" fill="${C.white}"/>`,
      line(84, 194, 236, 194, 4), line(84, 212, 236, 212, 4),
      face(160, 140, 0.95),
    ].join(''),
  },
  {
    id: 'soap', name: '肥皂',
    svg: [
      // 厚度 + 顶面
      rect(56, 140, 208, 104, 48, C.rose),
      rect(56, 112, 208, 104, 48, C.pink),
      `<rect x="84" y="132" width="152" height="64" rx="30" fill="none" stroke="#fff" stroke-width="5" opacity="0.7"/>`,
      shine('M78 150 Q80 124 112 118 Q90 132 88 156 Z', 0.7),
      shade('M70 214 Q160 236 250 214 Q248 232 214 238 L106 238 Q72 232 70 214 Z', 0.12),
      // 顶上一团泡沫
      path('M70 130 A16 16 0 0 1 92 110 A19 19 0 0 1 128 104 A15 15 0 0 1 152 120 Q150 130 138 130 L80 132 Q70 132 70 130 Z', C.white),
      // 飘起来的泡泡
      circle(214, 88, 22, '#DDF4FF'),
      circle(246, 64, 12, '#DDF4FF'),
      circle(182, 66, 9, '#DDF4FF'),
      shine('M204 80 Q208 72 216 72 Q210 76 208 84 Z', 0.95),
      `<circle cx="242" cy="60" r="3.5" fill="#fff"/>`,
      face(160, 162, 0.85),
    ].join(''),
  },
  {
    id: 'toothpaste', name: '牙膏',
    svg: g('translate(0 6) rotate(-20 160 160) translate(160 160) scale(0.88) translate(-160 -160)', [
      // 尾部压痕
      rect(88, 50, 144, 26, 6, C.white),
      [112, 136, 160, 184, 208].map((x) => line(x, 56, x, 70, 4)).join(''),
      // 管身
      path('M92 76 L228 76 L220 200 Q214 224 190 228 L130 228 Q106 224 100 200 Z', C.white),
      `<rect x="96" y="88" width="128" height="14" fill="${C.coral}"/>`,
      path('M101 176 Q130 164 160 176 Q190 188 219 176 L218 200 Q212 222 190 226 L130 226 Q108 222 102 200 Z', C.blue),
      `<rect x="106" y="110" width="10" height="56" rx="5" fill="${C.sky}" opacity="0.5"/>`,
      shine('M198 194 Q208 196 206 210 Q200 218 192 220 Q202 208 198 194 Z', 0.6),
      // 盖子
      rect(128, 226, 64, 40, 10, C.teal),
      line(146, 236, 146, 256, 4), line(160, 236, 160, 256, 4), line(174, 236, 174, 256, 4),
      face(160, 134, 0.95),
    ].join('')),
  },
  {
    id: 'shampoo', name: '洗发水',
    svg: [
      // 按压泵头
      rect(152, 76, 16, 30, 4, C.white),
      path('M140 64 L100 64 Q92 64 92 72 L92 82 L106 82 L106 78 L140 78 Z', C.purple),
      rect(132, 56, 74, 26, 10, C.purple),
      rect(132, 100, 56, 24, 8, C.purple),
      // 瓶身
      path('M90 152 Q90 120 124 118 L196 118 Q230 120 230 152 L230 244 Q230 266 206 266 L114 266 Q90 266 90 244 Z', C.lilac),
      shine('M102 148 Q104 130 122 128 Q110 140 110 160 L110 236 L102 236 Z', 0.65),
      shade('M222 160 L222 244 Q222 258 206 258 L196 258 Q214 250 214 230 L214 160 Z', 0.12),
      // 标签
      rect(116, 156, 96, 84, 18, C.cream),
      path('M118 222 Q140 212 164 222 Q188 232 210 222 L210 226 Q210 238 196 238 L132 238 Q118 238 118 226 Z', C.mint, 'stroke-width="0"'),
      face(164, 186, 0.7),
      // 泡泡
      circle(244, 98, 12, '#DDF4FF'),
      circle(258, 124, 7, '#DDF4FF'),
      `<circle cx="240" cy="94" r="3.5" fill="#fff"/>`,
    ].join(''),
  },
  {
    id: 'tissue', name: '纸巾',
    svg: [
      // 盒子顶面 + 出纸口
      path('M78 124 Q82 116 92 116 L228 116 Q238 116 242 124 L258 152 L62 152 Z', '#C6EBFF'),
      ellipse(160, 134, 52, 10, C.navy),
      // 抽出来的纸
      path('M112 136 Q114 100 136 88 Q148 92 152 102 Q154 76 166 70 Q176 84 174 100 Q186 88 198 96 Q210 112 208 136 Z', C.white),
      `<path d="M152 104 Q150 120 146 132" fill="none" stroke="${C.silver}" stroke-width="4" stroke-linecap="round"/>`,
      `<path d="M174 102 Q178 118 180 132" fill="none" stroke="${C.silver}" stroke-width="4" stroke-linecap="round"/>`,
      // 盒子正面
      rect(62, 150, 196, 110, 18, C.sky),
      shade('M68 236 L252 236 L252 246 Q252 254 240 254 L80 254 Q68 254 68 246 Z', 0.14),
      shine('M74 166 Q76 158 86 158 L120 158 Q92 164 84 186 L74 186 Z', 0.65),
      // 小花点缀
      `<circle cx="88" cy="234" r="7" fill="#fff" opacity="0.85"/><circle cx="232" cy="172" r="7" fill="#fff" opacity="0.85"/>`,
      `<circle cx="232" cy="234" r="5" fill="${C.butter}"/>`,
      face(160, 196, 0.9),
    ].join(''),
  },
  {
    id: 'hairdryer', name: '吹风机',
    svg: [
      // 电线
      path('M120 240 C100 262 76 246 62 262', 'none', 'stroke-width="6"'),
      // 手柄
      g('rotate(14 138 150)', [
        rect(116, 140, 44, 108, 20, C.coral),
        rect(130, 176, 16, 30, 7, C.butter),
        shade('M150 156 L150 232 Q150 240 142 242 L154 242 L154 156 Z', 0.15),
      ].join('')),
      // 风筒 + 出风口
      rect(214, 98, 52, 60, 12, C.rose),
      line(244, 104, 244, 152, 4),
      rect(96, 92, 132, 72, 30, C.pink),
      shine('M150 102 Q190 98 214 102 Q186 106 156 110 Z', 0.85),
      // 后面圆形进风口
      circle(104, 128, 52, C.coral),
      circle(104, 128, 32, '#FFD9E1'),
      line(90, 116, 118, 116, 5), line(86, 128, 122, 128, 5), line(90, 140, 118, 140, 5),
      shine('M66 112 Q74 86 100 80 Q80 94 76 118 Z', 0.6),
      face(184, 124, 0.62),
    ].join(''),
  },
  {
    id: 'pencil', name: '铅笔',
    svg: g('rotate(-40 160 160)', [
      // 橡皮
      path('M62 135 L46 135 Q32 135 32 149 L32 171 Q32 185 46 185 L62 185 Z', C.pink),
      // 木头笔尖 + 笔芯
      path('M226 135 L272 152 L272 168 L226 185 Z', C.wood),
      path('M272 152 L294 160 L272 168 Z', '#5A4A42'),
      // 笔杆（三条棱面）
      path('M88 135 L232 135 Q222 147 232 160 Q222 173 232 185 L88 185 Z', C.amber),
      `<path d="M90 138 L228 138 Q224 144 226 151 L90 151 Z" fill="${C.butter}"/>`,
      shade('M90 170 L226 170 Q224 176 228 182 L90 182 Z', 0.14),
      line(92, 152, 222, 152, 4), line(92, 169, 222, 169, 4),
      // 金属箍
      rect(58, 131, 34, 58, 5, C.silver),
      line(70, 138, 70, 182, 4), line(80, 138, 80, 182, 4),
      shine('M38 142 Q40 138 46 138 L54 138 L54 146 L38 150 Z', 0.6),
    ].join('')),
  },
  {
    id: 'clip', name: '回形针',
    svg: g('rotate(28 160 160) translate(160 160) scale(0.9) translate(-160 -160)', (() => {
      const d = 'M140 200 L140 122 A20 20 0 0 1 180 122 L180 222 A34 34 0 0 1 112 222 L112 104 A48 48 0 0 1 208 104 L208 190'
      return [
        `<path d="${d}" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path d="${d}" fill="none" stroke="${C.blue}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path d="${d}" fill="none" stroke="#2E7FCB" stroke-width="5" stroke-linecap="round" transform="translate(2.5 2.5)" opacity="0.45"/>`,
        line(108, 120, 108, 210, 4, '#fff'),
        line(204, 112, 204, 170, 4, '#fff'),
        line(176, 140, 176, 200, 4, '#fff'),
        `<path d="M126 70 Q146 56 170 58" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
        `<path d="M200 232 l5 -13 l5 13 l13 5 l-13 5 l-5 13 l-5 -13 l-13 -5 Z" fill="${C.butter}" ${S5}/>`,
      ].join('')
    })()),
  },
  {
    id: 'calculator', name: '计算器',
    svg: (() => {
      const cols = [92, 128, 164, 200]
      const rows = [148, 176, 204, 232]
      let keys = ''
      rows.forEach((y, r) => cols.forEach((x, c) => {
        const fill = c === 3 ? C.orange : (r === 0 && c === 0 ? C.coral : C.cream)
        keys += key(x, y, 28, 22, fill)
      }))
      const W = 'stroke="#fff" stroke-width="3.5" stroke-linecap="round"'
      const sym = [
        `<line x1="208" y1="159" x2="220" y2="159" ${W}/><line x1="214" y1="153" x2="214" y2="165" ${W}/>`,
        `<line x1="208" y1="187" x2="220" y2="187" ${W}/>`,
        `<line x1="209" y1="210" x2="219" y2="220" ${W}/><line x1="219" y1="210" x2="209" y2="220" ${W}/>`,
        `<line x1="208" y1="240" x2="220" y2="240" ${W}/><line x1="208" y1="246" x2="220" y2="246" ${W}/>`,
      ].join('')
      return [
        rect(70, 50, 180, 218, 28, C.blue),
        shine('M80 80 Q80 60 102 60 L140 60 Q96 66 90 100 Z', 0.55),
        shade('M78 250 L242 250 Q242 260 226 260 L94 260 Q78 260 78 250 Z', 0.16),
        rect(90, 70, 140, 62, 14, '#D8F7E0'),
        shine('M98 80 Q100 76 106 76 L140 76 Q108 80 102 96 L98 96 Z', 0.8),
        keys,
        sym,
        face(160, 96, 0.78),
      ].join('')
    })(),
  },
  {
    id: 'magnifier', name: '放大镜',
    svg: [
      // 手柄（斜 45°）
      g('rotate(45 188 186)', [
        rect(206, 168, 76, 36, 18, C.coral),
        line(230, 176, 230, 196, 4), line(244, 176, 244, 196, 4),
        rect(182, 170, 30, 32, 6, C.silver),
        shine('M214 174 Q230 172 270 174 Q240 178 216 180 Z', 0.6),
      ].join('')),
      // 镜框 + 镜片
      circle(136, 134, 78, C.amber),
      circle(136, 134, 58, '#D6F1FF'),
      `<path d="M92 120 A46 46 0 0 1 128 88" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity="0.9"/>`,
      `<circle cx="96" cy="140" r="5" fill="#fff" opacity="0.9"/>`,
      shade('M92 176 Q136 206 180 176 Q170 194 136 194 Q104 192 92 176 Z', 0.1),
      shine('M84 92 Q100 66 130 62 Q104 72 92 96 Z', 0.55),
      face(136, 136, 0.82),
    ].join(''),
  },
  {
    id: 'hammer', name: '锤子',
    svg: g('rotate(-10 160 166) translate(160 166) scale(0.94) translate(-160 -166)', [
      // 木柄 + 握把
      rect(146, 104, 28, 162, 14, C.wood),
      line(156, 132, 156, 180, 3, C.woodDark),
      rect(138, 196, 44, 72, 18, C.coral),
      line(146, 214, 174, 214, 4), line(146, 230, 174, 230, 4), line(146, 246, 174, 246, 4),
      // 锤头：羊角 + 主体 + 敲击面
      path('M184 78 C220 72 250 88 262 118 C248 114 226 106 184 118 Z', C.silver),
      rect(84, 70, 108, 54, 12, C.silver),
      rect(62, 62, 32, 70, 10, '#A9B6C2'),
      line(146, 80, 146, 114, 4, '#8C9AA8'), line(174, 80, 174, 114, 4, '#8C9AA8'),
      `<circle cx="160" cy="97" r="6" fill="${C.grayDark}"/>`,
      shine('M92 78 L138 78 L138 86 L92 88 Z', 0.75),
      shine('M66 70 Q68 66 74 66 L80 66 L80 100 L68 104 Z', 0.55),
      shade('M90 110 L188 110 L188 118 Q188 120 184 120 L94 120 Q90 120 90 116 Z', 0.15),
      shine('M196 84 Q226 82 246 100 Q222 92 198 92 Z', 0.7),
    ].join('')),
  },
  {
    id: 'tape', name: '胶带',
    svg: [
      // 拉出来的一截胶带（锯齿口）
      path('M148 210 L186 204 L198 262 L190 256 L182 266 L174 258 L166 268 L160 262 Z', '#FFD877'),
      // 胶带卷：侧面厚度 + 正面
      path('M140 56 L176 56 A80 80 0 0 1 176 216 L140 216 Z', C.orange),
      circle(140, 136, 80, C.amber),
      circle(140, 136, 42, C.wood),
      circle(140, 136, 27, '#C98A4A'),
      `<path d="M80 150 A62 62 0 0 1 154 76" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>`,
      shine('M78 110 Q92 72 132 64 Q100 80 88 116 Z', 0.65),
      `<path d="M116 126 A26 26 0 0 1 164 126" fill="none" stroke="#3A2A22" stroke-width="4" opacity="0.35"/>`,
      face(140, 190, 0.72),
    ].join(''),
  },
]
