import { C, INK, rect, circle, ellipse, path, shine, shade, face, line } from './kit.mjs'

// 示例：盘子（正面看，白瓷盘 + 蓝边 + 一张笑脸）。写法参考：先画大块，再画高光/阴影，最后画脸。
export const ITEMS = [
  {
    id: 'plate', name: '盘子',
    svg: [
      ellipse(160, 172, 108, 100, C.white),
      ellipse(160, 172, 80, 72, '#EAF6FF'),
      shine('M92 130 Q120 98 168 94 Q130 104 106 140 Z', 0.8),
      shade('M96 212 Q160 250 226 204 Q216 240 160 246 Q112 244 96 212 Z', 0.14),
      face(160, 172, 1.0),
    ].join(''),
  },
]
