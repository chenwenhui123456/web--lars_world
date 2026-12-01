export const categories = [
  { id: 'music', title: '音乐作品', mark: '♫' },
  { id: 'screen', title: '影视作品', mark: '▶' },
  { id: 'variety', title: '综艺节目', mark: '✳' },
]

const labels = {
  music: ['序曲', '间奏', '回声', '和声', '尾奏'],
  screen: ['开场', '长镜头', '对手戏', '转场', '片尾'],
  variety: ['首期', '舞台', '幕后', '特辑', '收官'],
}

export const works = categories.flatMap(({ id, title, mark }) =>
  labels[id].map((name, index) => ({
    id: `${id}-${index + 1}`, category: id, title: `${name} · 演示`, mark,
    description: `用于验证${title}展览的占位资料。`, number: index + 1,
  })),
)
