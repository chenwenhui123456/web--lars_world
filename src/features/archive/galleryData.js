import dorm from '../../assets/variety/stills/variety-074-01.webp'
import runOne from '../../assets/variety/stills/variety-036-01.webp'
import runTwo from '../../assets/variety/stills/variety-036-02.webp'
import geography from '../../assets/variety/stills/variety-049-01.webp'
import dormCover from '../../assets/gallery/covers/dorm.webp'
import geographyCover from '../../assets/gallery/covers/geography.webp'
import accelerationCover from '../../assets/gallery/covers/acceleration.webp'
import studioCatalog from './studioAlbums.json'

const studioAsset = path => import.meta.env.BASE_URL + 'assets/studio/' + path

const premiere = '芒果TV正片上线'

const programmeCatalog = [
  {
    id: 'portraits', title: '我们的宿舍', status: 'published', note: '飞行嘉宾官宣海报', color: '#eba4ab', ink: '#271219',
    date: '2025-06-24', dateLabel: premiere, dateSource: 'https://www.weibo.com/8004185272/5179551707041212',
    category: '节目官宣', cover: dorm, coverThumb: dormCover,
    images: [
      { id: 'dorm', src: dorm, width: 377, height: 690, title: '我们的宿舍 · 飞行嘉宾官宣', source: 'https://www.sina.cn/news/detail/5179567431224530.html', status: 'official-announcement' },
    ],
  },
  {
    id: 'campaign', title: '跳进地理书的旅行', status: 'published', note: '第三季 · 嘉宾阵容图', color: '#f5cb44', ink: '#211807',
    date: '2024-08-18', dateLabel: premiere, dateSource: 'https://www.mgtv.com/b/675255/21528698.html',
    category: '节目宣发', cover: geography, coverThumb: geographyCover,
    images: [
      { id: 'travel', src: geography, width: 846, height: 476, title: '跳进地理书的旅行第三季 · 阵容图', source: 'https://yule.360.com/content/3813478', status: 'credited-official-art' },
    ],
  },
  {
    id: 'acceleration', title: '全员加速中', status: 'published', note: '对战季 · 海报侧拍', color: '#f28cbd', ink: '#24121e',
    date: '2024-02-16', dateLabel: premiere, dateSource: 'https://www.mgtv.com/b/622044/20538008',
    category: '节目侧拍', cover: runOne, coverThumb: accelerationCover,
    images: [
      { id: 'run-one', src: runOne, width: 500, height: 284, title: '全员加速中·对战季 · 海报侧拍', source: 'https://www.mgtv.com/b/611813/20642104.html', status: 'official-photo-shoot' },
      { id: 'run-two', src: runTwo, width: 500, height: 284, title: '全员加速中·对战季 · 海报侧拍', source: 'https://www.mgtv.com/b/611813/20748378.html', status: 'official-photo-shoot' },
    ],
  },
]

export const programmeAlbums = programmeCatalog
  .map(({ color, note, images, ...album }) => ({
    ...album,
    date: album.date ?? null,
    year: album.date?.slice(0, 4) ?? null,
    themeColor: color,
    description: note,
    pages: images,
    imageSources: images.map(({ id, source, credit, status }) => ({ id, source, credit, status })),
  }))

const studioAlbums = studioCatalog.map(album => ({
  ...album,
  date: album.publishedAt.slice(0, 10),
  year: album.publishedAt.slice(0, 4),
  dateLabel: '工作室发布',
  category: '工作室写真',
  ink: '#142a51',
  status: 'published',
  description: album.publishedAt.slice(0, 10) + ' · 黄子弘凡工作室',
  cover: studioAsset(album.cover),
  coverThumb: studioAsset(album.coverThumb),
  pages: album.pages.map(({ file, ...page }) => ({ ...page, src: studioAsset(file), status: 'studio-photography' })),
}))

export const albums = [...studioAlbums, ...programmeAlbums]
  .sort((a, b) => (b.publishedAt ?? b.date).localeCompare(a.publishedAt ?? a.date))

export function galleryPath(album) {
  return '/gallery?' + new URLSearchParams({ album: album.id })
}
