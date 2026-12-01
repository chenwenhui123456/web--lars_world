import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BackNavigation } from './BackNavigation'
import books from './concertBookPhotos.json'
import './concertExhibition.css'
import { PhotobookRecording } from './PhotobookRecording'
const PaperBook = lazy(() => import('./GalleryLeafThrough'))

export function ConcertExhibition({ tour, show }) {
  const { state } = useLocation()
  const sameCity = Object.values(books).filter(book => book.city === show.city && book.date.slice(0,4) === show.date.slice(0,4))
  const book = !tour.parentTourId && (books[show.city + '|' + show.date] ?? (sameCity.length === 1 ? sameCity[0] : null))
  const reader = useRef(null)
  const stage = useRef(null)
  const [page, setPage] = useState(1)
  const [ready, setReady] = useState(false)
  const [engineReady, setEngineReady] = useState(false)
  const [previewReady, setPreviewReady] = useState(false)
  const [error, setError] = useState(false)
  const spread = Math.max(0, Math.floor((page - 1) / 2))
  useEffect(() => {
    if (!engineReady || !previewReady) return
    let composed, settle
    const first = requestAnimationFrame(() => { composed = requestAnimationFrame(() => { settle = setTimeout(() => setReady(true), 120) }) })
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(composed); clearTimeout(settle) }
  }, [engineReady, previewReady])
  function turn(direction) {
    if (!reader.current || reader.current.turning) return
    const target = page + direction * 2
    if (target < 1 || target >= book.pages.length - 1) return
    reader.current.goTo(target, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches })
  }
  useEffect(() => {
    function onKey(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('button,a,input')) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); turn(event.key === 'ArrowRight' ? 1 : -1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [page, book])
  useLayoutEffect(() => {
    const element = stage.current
    if (!element) return
    function fit() {
      const available = Math.max(100, innerHeight - element.getBoundingClientRect().top - 50)
      element.style.width = Math.min(innerWidth * (innerWidth < 720 ? .86 : .84), 1450, available * 5 / 3) + 'px'
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element.parentElement.querySelector('header'))
    window.addEventListener('resize', fit)
    return () => { observer.disconnect(); window.removeEventListener('resize', fit) }
  }, [book])
  return <main className="concert-photobook">
    <BackNavigation to={'/concerts/' + tour.id + '/' + encodeURIComponent(show.id) + '?stage=entry'}>返回检票页</BackNavigation>
    <header><span className="photobook-brand">LARS WORLD</span>
      <h1>{show.city}站 · <time dateTime={show.date}>{show.date.replaceAll('-', '.')}</time></h1>
    </header>
    {book ? <>
      <div ref={stage} className="photobook-stage" data-ready={ready} onPointerDownCapture={event => {
        const bounds = event.currentTarget.getBoundingClientRect()
        const right = event.clientX > bounds.left + bounds.width / 2
        if (!ready || reader.current?.turning || (!right && page <= 1) || (right && spread >= book.spreads.length - 1)) {
          event.preventDefault(); event.stopPropagation()
        }
      }}>
        {!ready && <div className="photobook-first-spread" aria-hidden="true"><img src={book.firstSpread} alt="" onLoad={() => setPreviewReady(true)} onError={() => { setError(true); setPreviewReady(true) }} /></div>}
        <Suspense fallback={null}><PaperBook instanceRef={reader} className="photobook-engine"
          pages={book.pages} startPage={1} layout="spread" pageAspect={1.2} bleed loop={false}
          preload={8} maxPixelRatio={1.75} label={show.city + '站精选摄影册'}
          paper={{ backColor:'#fff8ee', sheetGap:.00065, depthBias:false, wrinkles:.08, bulge:.14, roughness:.8, metalness:0, inkGloss:.08, grainStrength:.05, showThrough:0 }}
          lighting={{ ambient:{ sky:'#fff9f3', ground:'#d0c2b4', intensity:2.6 }, sun:{color:'#fff9ef',intensity:.75,position:[-2,3,5]},floorShadow:.09,shadowMapSize:1024 }}
          motion={{ speed:1.1, curl:.85, maxTilt:23, hoverLift:.018, jitter:false, reducedMotion:'auto' }}
          interaction={{ keyboard:false, hold:false, click:true, drag:true, hover:true }}
          onPageChange={detail => setPage(detail.visiblePages[0])}
          onReady={() => setEngineReady(true)} onError={() => setError(true)} /></Suspense>
      </div>
      {import.meta.env.DEV && <PhotobookRecording stage={stage} />}
      <div className="photobook-pagination" aria-live="polite" aria-label="摄影册页码">{String(spread+1).padStart(2,'0')} <span>/ {String(book.spreads.length).padStart(2,'0')}</span></div>
      {error && <p role="alert">纸面加载失败，请刷新重试。</p>}
      {state?.admitted && <div className="photobook-arrival" data-ready={ready} aria-hidden="true"><img src={state.admissionImage ?? book.ticketImage} alt="" /></div>}
    </> : <p className="photobook-empty">本场尚无可确认归属的摄影素材，待补充。</p>}
  </main>
}
