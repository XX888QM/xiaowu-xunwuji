import { C, INK, rect, circle, ellipse, path, shine, shade, face, line } from './kit.mjs'

// 客厅摆设：相框、花瓶、书本、盆栽、报纸、游戏手柄、音箱、灯泡、手镜、地球仪
const TERRA = '#F08A5D'
const GLASS = '#BFE6FF'

export const ITEMS = [
  {
    id: 'photo', name: '相框',
    svg: [
      rect(64, 58, 192, 204, 24, C.wood),
      line(80, 72, 118, 72, 4, C.woodDark), line(200, 248, 238, 248, 4, C.woodDark),
      rect(84, 78, 152, 164, 10, C.cream),
      rect(96, 90, 128, 140, 6, C.sky),
      path('M106 118 Q108 104 122 108 Q130 98 140 108 Q152 108 150 120 Z', C.white, 'stroke-width="4"'),
      circle(198, 118, 14, C.amber),
      path('M96 184 Q128 148 166 180 Q194 158 224 178 L224 230 L96 230 Z', C.moss),
      face(160, 202, 0.75),
      shine('M72 84 Q72 64 92 64 L138 64 Q100 70 80 98 Q72 106 72 84 Z', 0.55),
      shade('M250 160 L250 240 Q250 256 234 256 L150 256 Q232 248 250 160 Z', 0.16),
      circle(82, 76, 5, C.butter), circle(238, 76, 5, C.butter), circle(82, 244, 5, C.butter), circle(238, 244, 5, C.butter),
    ].join(''),
  },
  {
    id: 'vase', name: '花瓶',
    svg: [
      // 花枝
      ...['M150 132 Q140 104 116 86', 'M160 132 L162 76', 'M170 132 Q182 108 204 92'].map((d) =>
        `<path d="${d}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.moss}" stroke-width="5" stroke-linecap="round"/>`),
      path('M162 112 Q140 96 136 112 Q150 122 162 112 Z', C.moss),
      // 郁金香（左）
      path('M100 88 Q98 62 106 54 L114 66 L122 52 L130 66 L136 56 Q144 70 132 92 Q118 104 100 88 Z', C.coral),
      // 雏菊（中）
      ...[0, 60, 120, 180, 240, 300].map((a) => {
        const r = (a * Math.PI) / 180
        return ellipse(162 + Math.cos(r) * 16, 70 + Math.sin(r) * 16, 11, 11, C.white)
      }),
      circle(162, 70, 11, C.amber),
      // 小黄花（右）
      path('M204 92 Q190 72 206 66 Q214 54 224 66 Q240 70 228 86 Q222 100 204 92 Z', C.butter),
      circle(214, 79, 6, C.orange),
      // 瓶身
      path('M136 136 L184 136 Q182 156 198 166 Q244 192 232 236 Q222 264 160 264 Q98 264 88 236 Q76 192 122 166 Q138 156 136 136 Z', C.teal),
      rect(124, 124, 72, 18, 9, C.mint),
      path('M86 214 Q160 236 234 214', 'none'),
      path('M88 220 Q160 242 232 220 Q228 238 222 244 Q160 262 98 244 Q92 236 88 220 Z', C.butter),
      shine('M110 180 Q122 166 136 162 Q114 184 108 210 Q102 196 110 180 Z', 0.6),
      shade('M226 198 Q238 224 222 246 Q200 260 168 262 Q214 240 226 198 Z', 0.15),
      face(160, 196, 0.85),
    ].join(''),
  },
  {
    id: 'book', name: '书本',
    svg: [
      rect(96, 66, 148, 196, 14, C.rose),
      rect(88, 62, 148, 192, 8, C.paper),
      line(232, 80, 232, 240, 3, C.gray), line(224, 250, 104, 250, 3, C.gray),
      rect(72, 56, 150, 196, 14, C.coral),
      rect(72, 56, 30, 196, 14, C.rose),
      line(88, 76, 88, 232, 4, '#D9566E'),
      rect(120, 82, 82, 34, 8, C.cream),
      line(134, 94, 188, 94, 4, C.grayDark), line(142, 105, 180, 105, 4, C.gray),
      path('M184 244 L184 278 L192 270 L200 278 L200 244 Z', C.amber),
      shine('M108 64 L150 64 Q118 72 112 96 Z', 0.55),
      shade('M210 140 L210 236 Q210 244 202 244 L124 244 Q196 228 210 140 Z', 0.14),
      face(160, 170, 0.9),
    ].join(''),
  },
  {
    id: 'plant', name: '盆栽',
    svg: [
      // 叶子（后）
      path('M160 180 Q96 192 62 152 Q118 126 160 180 Z', '#3FB571'),
      path('M160 180 Q224 192 258 152 Q202 126 160 180 Z', '#3FB571'),
      path('M160 176 Q102 152 92 92 Q146 100 160 176 Z', C.moss),
      path('M160 176 Q218 152 228 92 Q174 100 160 176 Z', C.moss),
      path('M160 176 Q122 120 160 50 Q198 120 160 176 Z', '#5FD68E'),
      path('M160 166 L160 84', 'none', 'stroke-width="4"'),
      path('M156 170 Q130 140 110 112', 'none', 'stroke-width="3.5" opacity="0.5"'),
      path('M164 170 Q190 140 210 112', 'none', 'stroke-width="3.5" opacity="0.5"'),
      path('M150 178 Q112 164 86 154', 'none', 'stroke-width="3.5" opacity="0.5"'),
      path('M170 178 Q208 164 234 154', 'none', 'stroke-width="3.5" opacity="0.5"'),
      shine('M150 132 Q146 96 160 66 Q154 100 158 140 Z', 0.5),
      // 花盆
      path('M104 186 L216 186 L202 254 Q200 264 190 264 L130 264 Q120 264 118 254 Z', TERRA),
      rect(92, 168, 136, 30, 12, '#FF9F72'),
      shine('M102 174 L150 174 Q120 178 104 190 Z', 0.55),
      shade('M196 202 L188 256 Q186 260 180 260 L150 260 Q190 246 196 202 Z', 0.16),
      face(160, 222, 0.8),
    ].join(''),
  },
  {
    id: 'newspaper', name: '报纸',
    svg: `<g transform="rotate(-8 160 160)">${[
      rect(82, 70, 172, 186, 10, C.gray),
      rect(66, 60, 172, 188, 10, C.paper),
      rect(82, 76, 140, 28, 6, C.navy),
      line(96, 90, 150, 90, 6, C.white), line(164, 90, 206, 90, 6, C.white),
      rect(82, 116, 66, 56, 6, C.sky),
      path('M82 160 L104 140 L122 156 L134 146 L148 160 L148 172 L82 172 Z', C.moss, 'stroke-width="4"'),
      circle(132, 130, 6, C.amber, 'stroke-width="3"'),
      line(162, 122, 222, 122, 5, C.grayDark), line(162, 138, 222, 138, 5, C.gray),
      line(162, 152, 222, 152, 5, C.gray), line(162, 166, 210, 166, 5, C.gray),
      line(82, 190, 222, 190, 5, C.grayDark),
      line(82, 206, 146, 206, 5, C.gray), line(82, 220, 146, 220, 5, C.gray), line(82, 234, 130, 234, 5, C.gray),
      line(162, 206, 222, 206, 5, C.gray), line(162, 220, 222, 220, 5, C.gray), line(162, 234, 206, 234, 5, C.gray),
      shade('M152 64 L152 244 L232 244 Q238 244 236 238 L236 70 Q236 64 230 64 Z', 0.07),
      shine('M74 70 Q76 64 86 64 L120 64 Q90 70 74 90 Z', 0.7),
    ].join('')}</g>`,
  },
  {
    id: 'gamepad', name: '游戏手柄',
    svg: [
      path('M94 104 Q160 92 226 104 Q262 110 268 166 Q274 228 244 232 Q224 236 206 200 L114 200 Q96 236 76 232 Q46 228 52 166 Q58 110 94 104 Z', C.purple),
      shine('M70 132 Q80 110 110 108 Q86 122 80 150 Q70 150 70 132 Z', 0.5),
      shade('M246 150 Q262 200 248 226 Q232 230 214 200 Q240 196 246 150 Z', 0.16),
      // 十字键
      path('M88 124 L104 124 L104 138 L118 138 L118 154 L104 154 L104 168 L88 168 L88 154 L74 154 L74 138 L88 138 Z', C.navy),
      // 四色键
      circle(222, 132, 11, C.coral), circle(245, 155, 11, C.moss), circle(222, 178, 11, C.sky), circle(199, 155, 11, C.amber),
      // 选择 / 开始
      rect(136, 124, 18, 10, 5, C.lilac), rect(162, 124, 18, 10, 5, C.lilac),
      // 摇杆
      circle(132, 184, 16, C.navy), circle(132, 184, 7, C.grayDark, 'stroke-width="4"'),
      circle(182, 184, 16, C.navy), circle(182, 184, 7, C.grayDark, 'stroke-width="4"'),
      ellipse(158, 154, 8, 6, C.butter, 'stroke-width="4"'),
    ].join(''),
  },
  {
    id: 'speaker', name: '音箱',
    svg: [
      rect(88, 56, 132, 206, 22, C.navy),
      rect(104, 252, 22, 14, 5, C.brown), rect(182, 252, 22, 14, 5, C.brown),
      shine('M98 72 Q100 64 112 64 L150 64 Q112 72 98 104 Z', 0.4),
      circle(154, 108, 26, C.silver),
      circle(154, 108, 12, C.grayDark),
      circle(154, 194, 48, C.silver),
      circle(154, 194, 34, C.grayDark),
      circle(154, 194, 14, C.silver),
      shine('M134 176 Q142 168 152 166 Q140 176 138 188 Z', 0.6),
      circle(200, 74, 5, C.mint, 'stroke-width="3"'),
      // 音符
      path('M238 92 L238 60 L262 54 L262 86', 'none', 'stroke-width="5"'),
      ellipse(232, 94, 9, 7, C.amber, 'stroke-width="5"'),
      ellipse(256, 88, 9, 7, C.amber, 'stroke-width="5"'),
      path('M246 144 L246 118', 'none', 'stroke-width="5"'),
      ellipse(240, 146, 9, 7, C.coral, 'stroke-width="5"'),
    ].join(''),
  },
  {
    id: 'bulb', name: '灯泡',
    svg: [
      line(92, 74, 78, 62, 7, C.amber), line(228, 74, 242, 62, 7, C.amber),
      line(76, 128, 58, 128, 7, C.amber), line(244, 128, 262, 128, 7, C.amber),
      line(160, 46, 160, 36, 7, C.amber),
      path('M160 54 C218 54 240 102 228 140 Q220 164 198 184 Q190 192 190 202 L130 202 Q130 192 122 184 Q100 164 92 140 C80 102 102 54 160 54 Z', C.butter),
      path('M146 202 L146 176 L154 168 L160 176 L166 168 L174 176 L174 202', 'none', `stroke="${C.orange}" stroke-width="5"`),
      shine('M110 112 Q114 76 148 66 Q124 86 120 120 Q110 126 110 112 Z', 0.75),
      shade('M220 132 Q214 166 192 184 Q186 190 186 196 L174 196 Q186 160 220 132 Z', 0.12),
      rect(126, 200, 68, 18, 8, C.silver),
      rect(130, 216, 60, 16, 7, C.silver),
      rect(134, 230, 52, 16, 7, C.silver),
      path('M146 244 L174 244 L170 258 Q160 264 150 258 Z', C.grayDark),
      face(160, 118, 0.85),
    ].join(''),
  },
  {
    id: 'mirror', name: '手镜',
    svg: [
      rect(145, 180, 30, 72, 14, C.coral),
      line(160, 198, 160, 240, 4, '#D9566E'),
      circle(160, 258, 12, C.butter),
      ellipse(160, 184, 20, 10, C.butter),
      ellipse(160, 116, 64, 72, C.coral),
      ...Array.from({ length: 14 }, (_, i) => {
        const a = (i * (360 / 14) * Math.PI) / 180
        return `<circle cx="${160 + Math.cos(a) * 57}" cy="${116 + Math.sin(a) * 65}" r="3.5" fill="${C.butter}"/>`
      }),
      ellipse(160, 116, 48, 56, GLASS),
      shine('M124 96 L148 68 L158 74 L130 108 Z', 0.95),
      shine('M134 116 L168 76 L174 82 L140 122 Z', 0.85),
      shade('M200 120 Q196 160 160 170 Q200 172 208 124 Z', 0.12),
      face(164, 128, 0.9),
    ].join(''),
  },
  {
    id: 'globe', name: '地球仪',
    svg: [
      ellipse(156, 254, 60, 13, C.woodDark),
      rect(148, 222, 16, 30, 6, C.wood),
      path('M156 52 A88 88 0 0 1 156 228', 'none', `stroke-width="20"`),
      `<path d="M156 52 A88 88 0 0 1 156 228" fill="none" stroke="${C.amber}" stroke-width="8"/>`,
      circle(150, 140, 72, C.blue),
      path('M96 104 Q104 84 126 80 Q142 92 134 108 Q122 112 124 126 Q110 132 98 124 Q90 114 96 104 Z', C.moss, 'stroke-width="4"'),
      path('M172 76 Q196 80 208 100 Q196 108 184 102 Q172 96 172 76 Z', C.moss, 'stroke-width="4"'),
      path('M178 180 Q196 168 208 178 Q206 196 190 202 Q176 196 178 180 Z', C.moss, 'stroke-width="4"'),
      path('M100 168 Q112 166 114 178 Q104 182 100 168 Z', C.moss, 'stroke-width="4"'),
      shine('M98 96 Q114 74 142 70 Q112 86 104 116 Q94 112 98 96 Z', 0.55),
      shade('M210 120 Q222 178 176 206 Q138 222 104 196 Q170 212 210 120 Z', 0.16),
      circle(156, 52, 7, C.amber), circle(156, 228, 7, C.amber),
      face(150, 146, 0.8),
    ].join(''),
  },
]
