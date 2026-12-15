const ink = '#40322D'
const paper = '#FFF9ED'
const amber = '#FF9355'
const moss = '#47BF93'
const coral = '#F56562'
const sky = '#A5E2F4'
const wood = '#ECA964'
const butter = '#FFDD65'

const inkRgb = [64, 50, 45]
const paperRgb = [255, 249, 237]

const family = '"Yuanti SC", "PingFang SC", "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", sans-serif'

function sans(size, weight) {
  return (weight || 700) + ' ' + size + 'px ' + family
}

function serif(size, weight) {
  return (weight || 700) + ' ' + size + 'px ' + family
}

function rgba(rgb, alpha) {
  return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + alpha + ')'
}

function mix(a, b, t) {
  const u = Math.max(0, Math.min(1, t))
  const c = [
    Math.round(a[0] + (b[0] - a[0]) * u),
    Math.round(a[1] + (b[1] - a[1]) * u),
    Math.round(a[2] + (b[2] - a[2]) * u),
  ]
  return 'rgb(' + c[0] + ', ' + c[1] + ', ' + c[2] + ')'
}

module.exports = {
  ink,
  paper,
  amber,
  moss,
  coral,
  sky,
  wood,
  butter,
  inkRgb,
  paperRgb,
  inkSoft: '#6C5546',
  paperSoft: '#6C5546',
  teal: '#22675E',
  mint: '#C2EFDE',
  edge: '#DBB989',
  line: '#654B3B',
  white: '#FFFFFF',
  sans,
  serif,
  rgba,
  mix,
}
