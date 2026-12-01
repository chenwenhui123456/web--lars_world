import { concertTours } from './concertData'
import { programmeAlbums } from './galleryData'

export const publicAnnouncements = [
  { id: 'perfect-world-nanchang', date: '2026-12-12', startTime: '19:30', title: '完美世界 · IN NC 演唱会南昌站', location: '南昌国际体育中心体育场', category: '演唱会', status: 'announced', sourceUrl: 'https://m.weibo.cn/2/detail/5367345073623033' },
  { id: 'harmony-starlight', date: '2026-12-05', title: '2026 鸿蒙星光盛典', location: '深圳湾体育中心春茧体育场', category: '其他活动', status: 'announced', sourceUrl: 'https://www.sina.cn/news/detail/5366307482766623.html' },
  { id: 'music-fate-3-ep04-cut', date: '2026-11-28', title: '《音乐缘计划》第三季 · 第 4 期纯享', location: '爱奇艺', category: '综艺', status: 'published', sourceUrl: 'https://www.iqiyi.com/a_2c9do4zhpp9.html' },
  { id: 'future-live-suzhou', date: '2026-11-21', title: '青橙跳动 · 未来现场苏州站', location: '苏州市体育中心', category: '演唱会', status: 'announced', sourceUrl: 'https://3g.sina.com.cn/news/detail/5353227492524784.html' },
  { id: 'keep-the-beat-release', date: '2026-08-28', title: '电影《数到三》公映暨主题曲 MV 发布', location: '中国大陆院线', category: '其他活动', status: 'published', sourceUrl: 'https://www.bjnews.com.cn/detail/1787902518129644.html', path: '/works/screen?work=keep-the-beat' },
  { id: 'hold-this-moment-release', date: '2025-12-19', title: '《晚一点绿灯》EP 发行', location: 'Apple Music', category: '音乐', status: 'published', sourceUrl: 'https://music.apple.com/tw/album/hold-this-moment-ep/1858772621', path: '/works/music?release=hold-this-moment' },
  { id: 'fun-only-release', date: '2024-10-22', title: '《除了快乐禁止入内》数字专辑发行', location: 'Spotify', category: '音乐', status: 'published', sourceUrl: 'https://open.spotify.com/album/16B52wjoh7CgF6UGXKgR03', path: '/works/music?release=except-happiness' },
]

export const scheduleEvents = [
  ...publicAnnouncements,
  ...concertTours.flatMap(tour => tour.shows.map(show => ({
    id: show.id, title: `${tour.title} · ${show.city}站`, date: show.date,
    startTime: show.time, location: show.venue, category: '演唱会',
    sourceUrl: show.source, status: 'archived', path: `/concerts/${tour.id}/${show.id}`,
  }))),
  ...programmeAlbums.filter(album => album.status === 'published' && album.date && album.dateSource).map(album => ({
    id: `premiere-${album.id}`, title: album.title, date: album.date, location: '芒果TV',
    category: '综艺', sourceUrl: album.dateSource, status: 'archived', path: '/gallery',
  })),
].filter(event => event.date && event.sourceUrl).sort((a, b) => b.date.localeCompare(a.date))
