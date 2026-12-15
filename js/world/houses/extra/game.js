// 分包“houses”的入口（微信加载分包时自动执行）：把这几栋房子登记进主包的房子清单。
// 网页预览和 node 测试里没有分包，houses/index.js 直接 require 这个文件。
require('../index').register([
  require('./beach/index'),
  require('./forest/index'),
  require('./city/index'),
  require('./snow/index'),
  require('./sweet/index'),
])
