import source from './concerts.json'
import beijingReference from '../../assets/archive/beijing-open-world.webp'
import macaoPoster from '../../assets/archive/macao-poster.webp'
import happinessCover from '../../assets/covers/except-happiness.jpg'

export const beijingSource = source.shows.find(show => show.kind === 'special_finale').sourceUrl
export const macaoSource = 'https://www.klook.com/zh-CN/event-detail/101028152-2025-lars-huang-macau-concert/'
export const concertTours = source.tours.map(tour => ({
  ...tour,
  title: tour.name,
  year: tour.years,
  subtitle: tour.parentTourId ? '鸟巢终章 · 原巡演关联特别场' : '巡回演唱会',
  image: tour.parentTourId ? beijingReference : happinessCover,
  imageNote: tour.parentTourId ? '鸟巢共用现场参考，拍摄日期未确认。' : '巡演主题封面。',
  color: tour.parentTourId ? '#9d431c' : '#d5931f',
  introduction: tour.parentTourId ? '本入口为原巡演的鸟巢终章。' : '行程来自二级汇编，逐场官方核验待完善。',
  ticket: { dates: tour.years, place: '巡演档案', imageAlt: tour.parentTourId ? '鸟巢共用现场参考，非本场官图' : '巡演主题封面' },
  shows: source.shows.filter(show => show.tourId === tour.id).sort((a, b) => a.date.localeCompare(b.date)).map(show => ({
    ...show,
    source: show.sourceUrl,
    route: '/concerts/' + tour.id + '/' + encodeURIComponent(show.id),
    mood: '#efddcd',
    assets: {
      poster: show.date === '2025-02-22' ? macaoPoster : null,
      photos: [],
      groupPhoto: null,
      source: show.date === '2025-02-22' ? macaoSource : show.sourceUrl,
    },
    assetStatus: show.date === '2025-02-22' ? 'local_publicity_poster_only' : show.assetStatus,
  })),
}))
export const concertStats = {
  entries: concertTours.length,
  shows: new Set(source.shows.map(show => show.id)).size,
  cities: new Set(source.shows.map(show => show.city)).size,
}
