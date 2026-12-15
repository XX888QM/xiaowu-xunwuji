// 清单的小故事：每关开场那张卡片上的一句话（按种子固定挑一句，同一关每次都一样）。
// names = 这关要找的东西的名字（不重复，按清单顺序）；kind = 'boss' | 'rest' | 'normal'（plan.flavor）。
const ONE = [
  '奶奶的{a}又不见了，帮她找找',
  '出门前才发现：{a}呢？',
  '小猫把{a}叼得满屋都是',
  '{a}是谁乱放的？一个个找回来',
  '搬家第一天，{a}还没归位',
]
// {ab} = 要找的几样东西连起来说：两样“帽子和剪刀”，三样“帽子、剪刀和牙膏”，再多“帽子、剪刀这些东西”
const TWO = [
  '明天要出门，先把{ab}收好',
  '客人快到了，{ab}还散在外面',
  '大扫除！先把{ab}归位',
  '妈妈留了张纸条：记得收{ab}',
  '周末整理日，从{ab}开始',
  '弟弟玩过的{ab}，丢得到处都是',
  '晒完被子回来，{ab}怎么都不在原处',
]
const BOSS = [
  '大关：屋里乱成一团，全靠你了',
  '大关：全家总动员大扫除',
  '大关：亲戚们明天来做客，赶紧收拾',
]
const REST = [
  '轻松一下：随手收几样就好',
  '今天不忙，慢慢收拾',
]

function storyFor(seed, names, kind) {
  const list = kind === 'boss' ? BOSS : kind === 'rest' ? REST : (names.length >= 2 ? TWO : ONE)
  const line = list[(seed >>> 0) % list.length]
  const n = names.length
  const ab = n <= 1 ? (names[0] || '东西') : n === 2 ? names[0] + '和' + names[1] : n === 3 ? names[0] + '、' + names[1] + '和' + names[2] : names[0] + '、' + names[1] + '这些东西'
  return line.replace('{ab}', ab).replace('{a}', names[0] || '东西')
}

module.exports = { storyFor, ONE, TWO, BOSS, REST }
