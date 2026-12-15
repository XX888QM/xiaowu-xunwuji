// 屋外风景的积木（各栋房子的 scenery 共用）：圆冠树、松树、灌木丛、花坛。
// 世界坐标：房子占 x∈[-8,8]、z∈[-4.8,6.4]（house.js 的 HOUSE），地面 y = GY。
// 镜头在房子前方偏右往下看：房子前面和右边只放矮的东西，高的（树、山）放墙后（z < -9）和左边（x < -12）。
const kit = require('./kit')
const pal = kit.pal
const GY = -0.22

// 圆冠树（两团树冠）和尖顶松树；大小不同的球都用半径 1 的同一个几何体缩放（几何体缓存只有一份）
function tree(root, x, z, s, tone) {
  kit.cyl(root, [0.2 * s, 0.26 * s, 1.5 * s], [x, -0.22, z], '#B9773C', { cast: false, seg: 10 })
  kit.sphere(root, 1, [x, 2.0 * s - 0.22, z], tone || '#4CC77F', { scale: [1.15 * s, 1.2 * s, 1.15 * s], cast: false, seg: 14 })
  kit.sphere(root, 1, [x + 0.7 * s, 1.6 * s - 0.22, z + 0.3], '#7BDDA0', { scale: [0.8 * s, 0.8 * s, 0.8 * s], cast: false, seg: 12 })
}

function pine(root, x, z, s, tone) {
  kit.cyl(root, [0.16 * s, 0.2 * s, 0.9 * s], [x, -0.22, z], '#B9773C', { cast: false, seg: 8 })
  kit.cyl(root, [1.0 * s, 0.0001, 1.7 * s], [x, 0.5 * s - 0.22, z], tone, { cast: false, seg: 12 })
  kit.cyl(root, [0.75 * s, 0.0001, 1.4 * s], [x, 1.4 * s - 0.22, z], tone, { cast: false, seg: 12 })
}

// 一丛灌木：2–4 团大小不一的绿球，零星几朵小花
function shrubs(root, rng, x, z, n) {
  const gy = -0.22
  for (let i = 0; i < n; i++) {
    const r = 0.28 + rng() * 0.24
    const bx = x + (rng() - 0.5) * 1.6
    const bz = z + (rng() - 0.5) * 1.2
    kit.sphere(root, 1, [bx, gy + r * 0.7, bz], i % 2 ? '#5ED08A' : '#4CC77F', { scale: [r * 1.3, r * 0.85, r], cast: false, seg: 12 })
    if (rng() < 0.7) {
      kit.sphere(root, 1, [bx + r * 0.5, gy + r * 1.25, bz + r * 0.6], FLOWERS[i % FLOWERS.length], { scale: [0.1, 0.1, 0.1], cast: false, seg: 6, outline: false })
    }
  }
}

// 花坛：一块微微鼓起的草丘上开一圈小花
function flowerBed(root, rng, x, z, r) {
  const gy = -0.22
  kit.sphere(root, 1, [x, gy - 0.05, z], '#6CCB5E', { scale: [r, 0.32, r * 0.8], cast: false, seg: 14 })
  const n = Math.round(6 + r * 4)
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2
    const d = Math.sqrt(rng()) * r * 0.75
    const fx = x + Math.cos(a) * d
    const fz = z + Math.sin(a) * d * 0.8
    kit.cyl(root, [0.025, 0.025, 0.28], [fx, gy, fz], '#3FA864', { cast: false, seg: 5, outline: false })
    kit.sphere(root, 1, [fx, gy + 0.3, fz], FLOWERS[Math.floor(rng() * FLOWERS.length)], { scale: [0.12, 0.09, 0.12], cast: false, seg: 7 })
  }
}

const FLOWERS = [pal.coral, pal.butter, pal.rose, pal.lilac, pal.white, pal.amber]

module.exports = { GY, FLOWERS, tree, pine, shrubs, flowerBed }
