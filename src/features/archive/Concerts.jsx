import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { gsap, useGSAP } from '../../animation/gsap'
import { ArchivePage, reducedMotion, useDeepScroll } from './ArchivePage'
import { concertTours } from './concertData'
import { BookmarkButton } from './LocalProfile'
import { ConcertExplorer } from './ConcertExplorer'
import { ConcertAdmission } from './ConcertAdmission'
import './spaces.css'
import { ConcertExhibition } from './ConcertExhibition'
import { BackNavigation } from './BackNavigation'
import books from './concertBookPhotos.json'
import timelinePhotos from './concertTimelinePhotos.json'
import cityPhotos from './concertPhotos.json'

const positions = new Map()
const tourPath = id => `/concerts/${id}`
const showPath = (tour, show) => `${tourPath(tour.id)}/${show.id}`

function useConcertNavigation() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const tween = useRef(null)
  useEffect(() => {
    const position = positions.get(pathname)
    const frame = requestAnimationFrame(() => window.scrollTo(0, position ?? 0))
    return () => {
      cancelAnimationFrame(frame)
      tween.current?.revert()
      tween.current = null
    }
  }, [pathname])

  return (event, path) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    positions.set(pathname, scrollY)
    event.preventDefault()
    if (reducedMotion() || event.detail === 0) return navigate(path)
    if (tween.current) return
    tween.current = gsap.to(event.currentTarget, {
      y: -3, duration: .16, ease: 'power2.in', onComplete: () => navigate(path),
    })
  }
}

export function Concerts() {
  const { tourId, showId } = useParams()
  const { state, search } = useLocation()
  const follow = useConcertNavigation()
  const tour = concertTours.find(item => item.id === tourId)
  const show = tour?.shows.find(item => item.id === showId)
  const missing = Boolean(tourId && (!tour || (showId && !show)))
  if (!tourId) return <ConcertExplorer tours={concertTours} tourPath={tourPath} showPath={showPath} />
  if (tour && !showId) return <ConcertExplorer tours={concertTours} tour={tour} tourPath={tourPath} showPath={showPath} />
  if (show && new URLSearchParams(search).get('stage') === 'entry') {
    const cityBook = books[show.city + '|' + show.date]
    const selected = !tour.parentTourId ? timelinePhotos[show.date] : null
    const ticket = {
      ...tour, id: show.id, city: show.city, date: show.date, venue: show.venue,
      image: cityBook?.ticketImage ?? selected?.src ?? show.assets?.photos?.[0]?.src ?? show.assets?.poster ?? tour.image,
      ticket: { ...tour.ticket, dates: show.date, place: `${show.city} · ${show.venue}`,
        imageAlt: show.assets?.photos?.[0]?.alt ?? (show.assets?.poster ? '场次宣传海报' : tour.ticket.imageAlt) },
    }
    return <div className="concert-show-entry">
      <BackNavigation to={tourPath(tour.id)}>返回场次时间线</BackNavigation>
      <ConcertAdmission key={show.id} tours={[ticket]} tourPath={() => showPath(tour, show)} />
    </div>
  }
  if (show) return <ConcertExhibition key={show.id} tour={tour} show={show} />
  return <ArchivePage kind="concerts" label={show ? `${show.date} · ${show.venue}` : '现场档案'}
    title={missing ? '场次尚未收录' : show ? `${show.city}站` : tour?.title ?? '演唱会'}>
    {missing ? <Link className="la-button" to="/concerts">查看已收录巡演</Link> : tour
      ? <ConcertRecord key={showId ?? tourId} tour={tour} show={show} follow={follow} admitted={!show && state?.admitted} />
      : null}
  </ArchivePage>
}

function ConcertRecord({ tour, show, follow, admitted }) {
  const [city, setCity] = useState('')
  const stage = useRef(null)
  const parent = show ? tourPath(tour.id) : '/concerts'
  const image = show ? show.assets?.photos?.[0]?.src ?? show.assets?.poster : tour.stage?.image ?? tour.image
  useDeepScroll(stage)
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.fromTo(stage.current.querySelector('.concert-image'), { z: -230, y: 18, opacity: .65 },
      { z: 0, y: 0, opacity: 1, duration: .68, ease: 'power3.out', clearProps: 'transform,opacity' })
  }, { scope: stage })
  return <>
    {admitted && <div className="admission-overlay admission-arrival" data-ticket-cover={tour.id} aria-hidden="true">
      <img src={tour.image} alt="" />
    </div>}
    <div className="archive-actions">
      <Link className="la-button" data-concert-travel to={parent} onClick={event => follow(event, parent)}>
        ← {show ? '返回巡演' : '全部巡演'}
      </Link>
      <BookmarkButton path={show ? showPath(tour, show) : tourPath(tour.id)}
        title={show ? `${tour.title} · ${show.city} ${show.date}` : tour.title} category="演唱会" />
    </div>
    <figure className="concert-space" ref={stage} style={{ '--concert-color': tour.color }}>
      <div className="concert-depth">
        {image
          ? <img className={`concert-image${show?.assets?.poster || (!show && !tour.stage) ? ' concert-poster' : ''}`} src={image}
            alt={show?.assets?.poster || !tour.stage ? '演出宣传海报' : '北京站巡演共用舞台参考'} />
          : <div className="concert-image concert-absent"><strong>{show?.venue}</strong><span>本场现场照片待收录</span></div>}
        <div className="concert-apron" aria-hidden="true" />
      </div>
      <figcaption>
        <span>{show ? `${show.city} · ${show.date}${show.time ? ' · ' + show.time : ''}` : tour.subtitle}</span>
        <strong>{show ? show.venue : tour.title}</strong>
        <a className="la-button" href="#concert-record">查看档案 ↓</a>
      </figcaption>
    </figure>
    {!show && <section className="la-record">
      <h2>巡演介绍</h2>
      <p className="la-intro">{tour.introduction}</p>
      {tour.imageNote && <p className="la-caption">{tour.imageNote}</p>}
    </section>}
    <section id="concert-record" className="la-record">
      <h2>{show ? '场次档案' : '城市与场次'}</h2>
      {show ? <>
        <dl className="la-facts"><dt>巡演</dt><dd>{tour.title}</dd><dt>日期</dt><dd>{show.date} · {show.time}</dd>
          <dt>场馆</dt><dd>{show.venue}</dd><dt>资料状态</dt><dd>{show.status === 'officially_listed' ? '官方活动页有记录' : '二级汇编收录，待逐场官方核验'}</dd></dl>
        {show.photos?.length ? <div className="concert-record-photos">
          {show.photos.map(photo => <figure key={photo.src}><img src={photo.src} alt={photo.alt} loading="lazy" /></figure>)}
        </div> : <section><p className="la-caption">以下为城市级照片，拍摄日期待核对。</p>
          <div className="concert-record-photos">{(tour.parentTourId ? [] : cityPhotos[show.city]?.photos ?? []).map(photo =>
            <figure key={photo.id}><img src={photo.src} alt={show.city + '城市级照片，日期待核对'} loading="lazy" /></figure>)}</div></section>}
        <div className="archive-actions">
          {show.video && <a className="la-button" href={show.video} target="_blank" rel="noreferrer">观看现场报道 ↗</a>}
          <a className="la-source" href={show.source} target="_blank" rel="noreferrer">场次来源 ↗</a>
        </div>
        {show.groupPhoto && <figure className="concert-group-photo">
          <img src={show.groupPhoto.src} alt={show.groupPhoto.alt} loading="lazy" />
          <figcaption>{show.groupPhoto.alt}</figcaption>
        </figure>}
      </> : <>
        <label>城市 <select value={city} onChange={event => setCity(event.target.value)}>
          <option value="">全部城市</option>{[...new Set(tour.shows.map(item => item.city))].map(name => <option key={name}>{name}</option>)}
        </select></label>
        <ul className="la-tickets">{tour.shows.filter(item => !city || item.city === city)
          .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')).map(item => <li key={item.id}>
          <Link to={showPath(tour, item)} data-concert-travel onClick={event => follow(event, showPath(tour, item))}>
            <strong>{item.city}</strong><time dateTime={item.date}>{item.date} · {item.time}</time><span>{item.venue}</span><span aria-hidden="true">↗</span>
          </Link>
        </li>)}</ul>
      </>}
    </section>
  </>
}

