// 物品贴纸的 SVG 积木：画风 = 深棕描边 + 平涂色 + 一点高光 + 可爱的脸 + 白色贴纸边。
// 每个物品写成 { id, name, svg }，svg 只写“身体”（不含 <svg> 外壳），画在 320×320 的画布里，
// 主体控制在 x、y ∈ [50, 270] 以内（外面还要留白边和描边）。
export const INK = '#3A2A22'
export const C = {
  cream: '#FFF3DC', paper: '#FFF8EE', white: '#FFFFFF',
  coral: '#FF6F82', pink: '#FFB3C1', rose: '#F27A91',
  orange: '#FF9A3D', amber: '#FFC247', butter: '#FFE27A',
  moss: '#4CC77F', mint: '#9BE8C0', teal: '#3FC1B0',
  sky: '#7ED4FF', blue: '#4EA8F0', navy: '#5B6FB5', lilac: '#C9B6FF', purple: '#9C86EC',
  wood: '#E2A862', woodDark: '#B9773C', brown: '#8C5A2B',
  gray: '#D3CCC4', grayDark: '#8C847B', silver: '#C9D3DC',
}

// 带描边的基本图形：fill 填充色，其余参数照 SVG。stroke 默认 6 号墨线。
const S = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`
export const stroke = S
export function rect(x, y, w, h, r, fill, extra = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${S} ${extra}/>`
}
export function circle(cx, cy, r, fill, extra = '') {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${S} ${extra}/>`
}
export function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${S} ${extra}/>`
}
export function path(d, fill = 'none', extra = '') {
  return `<path d="${d}" fill="${fill}" ${S} ${extra}/>`
}
// 不描边的高光/阴影（半透明白或深色）
export function shine(d, opacity = 0.55) {
  return `<path d="${d}" fill="#fff" opacity="${opacity}"/>`
}
export function shade(d, opacity = 0.16) {
  return `<path d="${d}" fill="#3A2A22" opacity="${opacity}"/>`
}
export function line(x1, y1, x2, y2, w = 6, color = INK) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`
}

// 可爱的脸：cx,cy 是两眼中点；s 是缩放（默认 1 ≈ 眼距 52）。
export function face(cx, cy, s = 1, mouth = 'smile') {
  const ex = 26 * s
  const er = 7.5 * s
  const eyes = [-1, 1].map((k) => `
    <ellipse cx="${cx + k * ex}" cy="${cy}" rx="${er}" ry="${er * 1.15}" fill="${INK}"/>
    <circle cx="${cx + k * ex - er * 0.3}" cy="${cy - er * 0.45}" r="${er * 0.38}" fill="#fff"/>
    <circle cx="${cx + k * ex + er * 0.35}" cy="${cy + er * 0.35}" r="${er * 0.18}" fill="#fff"/>
    <ellipse cx="${cx + k * (ex + 15 * s)}" cy="${cy + 12 * s}" rx="${9 * s}" ry="${6 * s}" fill="#FF8FA3" opacity="0.6"/>`).join('')
  const m = mouth === 'o'
    ? `<ellipse cx="${cx}" cy="${cy + 16 * s}" rx="${5 * s}" ry="${6 * s}" fill="${INK}"/>`
    : `<path d="M${cx - 9 * s} ${cy + 11 * s} Q${cx} ${cy + 22 * s} ${cx + 9 * s} ${cy + 11 * s}" fill="none" stroke="${INK}" stroke-width="${4.2 * s}" stroke-linecap="round"/>`
  return eyes + m
}

// 包成完整 SVG（白色贴纸边 + 一点点投影）
export function wrap(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
<defs>
<filter id="st" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
  <feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d"/>
  <feFlood flood-color="#ffffff"/><feComposite in2="d" operator="in" result="w"/>
  <feGaussianBlur in="d" stdDeviation="3" result="b"/>
  <feFlood flood-color="#3A2A22" flood-opacity="0.18"/><feComposite in2="b" operator="in" result="sh"/>
  <feMerge><feMergeNode in="sh"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
</defs>
<g filter="url(#st)">${body}</g>
</svg>`
}
