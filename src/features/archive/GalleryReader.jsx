import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { galleryPages, pageAspect, paperColor, printGalleryPages, statusLabels } from './galleryPages'
import { reducedMotion } from './ArchivePage'
import GalleryLeafThrough from './GalleryLeafThrough'

const spreadQuery = '(min-width: 768px)'
const spreadMedia = window.matchMedia(spreadQuery)

function watchLayout(onChange) {
  spreadMedia.addEventListener('change', onChange)
  return () => spreadMedia.removeEventListener('change', onChange)
}

function isSpread() {
  return spreadMedia.matches
}

function pageLabel({ visiblePages, pageCount }) {
  return `${visiblePages.map(index => index + 1).join('–')} / ${pageCount}`
}

function announcePage(detail) {
  return `页码 ${pageLabel(detail)}`
}

export default function GalleryReader(props) {
  const spread = useSyncExternalStore(watchLayout, isSpread)
  return <GalleryReaderView key={String(spread)} {...props} spread={spread} />
}

function GalleryReaderView({ album, closing, revealed, onPrepared, spread }) {
  const reader = useRef(null)
  const lastPrint = useRef(null)
  const opened = useRef(false)
  const metadata = useMemo(() => galleryPages(album, spread), [album, spread])
  const [printed, setPrinted] = useState(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [position, setPosition] = useState({ visiblePages: [0], pageCount: metadata.length })
  const from = revealed ? Math.max(0, position.visiblePages[0] - 4) : 0
  // Keep two adjacent turns on either side, including both halves of a landscape.
  const trailingPage = revealed ? position.visiblePages.at(-1) : 0
  const to = Math.min(metadata.length - 1, Math.max(spread ? 6 : 4, trailingPage + 4))

  useEffect(() => {
    if (closing) return
    const request = new AbortController()
    const { signal } = request
    printGalleryPages(metadata, album, { from, to, previous: lastPrint.current, signal }).then(
      result => {
        if (signal.aborted) return
        lastPrint.current = result
        setPrinted(result)
      },
      () => { if (!signal.aborted) setError('图集加载失败，请关闭后重试。') },
    )
    return () => request.abort()
  }, [metadata, album, from, to, closing])

  useEffect(() => {
    if (!ready || !revealed || closing || opened.current) return
    const reduced = reducedMotion()
    const openCover = () => {
      opened.current = true
      reader.current?.goTo(1, { animate: !reduced })
    }
    if (reduced) return openCover()
    let secondFrame
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(openCover)
    })
    return () => {
      cancelAnimationFrame(firstFrame)
      cancelAnimationFrame(secondFrame)
    }
  }, [ready, revealed, closing])

  const turn = useCallback(direction => {
    const book = reader.current
    if (!revealed || closing || !book || book.turning) return
    if (direction < 0 && book.page > 0) book.prev()
    if (direction > 0 && book.visiblePages.at(-1) < book.pageCount - 1) book.next()
  }, [revealed, closing])

  useEffect(() => {
    if (!revealed || closing) return
    function onKey(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      if (!event.repeat) turn(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [revealed, closing, turn])

  const visible = position.visiblePages.map(index => metadata[index]).filter(Boolean)
  const photoPages = visible.filter(page => page.src && !page.kind)
  const photoLayout = photoPages.some(page => page.half) ? 'landscape-spread'
    : photoPages.length === 2 ? 'portrait-pair' : photoPages.length === 1 ? 'single' : undefined
  const sourced = [...new Map(visible.filter(page => page.source).map(page => [page.source, page])).values()]
  const pages = printed?.textures
  const stack = position.visiblePages[0] / Math.max(1, position.pageCount - 1)
  const binding = position.visiblePages[0] === 0 ? 'front'
    : position.visiblePages[0] === position.pageCount - 1 ? 'back' : 'open'
  return <>
    <div className="la-reader-stage" data-binding={binding} data-visible-pages={position.visiblePages.join(",")}
      data-photo-layout={photoLayout}
      style={{ '--binding': album.themeColor, '--stack-progress': stack }}
      onPointerDownCapture={event => {
        if (revealed && !closing && !reader.current?.turning) return
        event.preventDefault()
        event.stopPropagation()
      }}>
      {ready && <div className="la-reader-binding" aria-hidden="true">
        <span className="la-reader-binding-left" />
        <span className="la-reader-binding-right" />
        <span className="la-reader-gutter" />
      </div>}
      {pages && <GalleryLeafThrough instanceRef={reader} className="la-reader-engine" pages={pages}
        label={album.title} layout={spread ? 'spread' : 'single'}
        pageAspect={pageAspect} bleed loop={false} preload={2} maxPixelRatio={spread ? 1.75 : 1.5}
        paper={{
          backColor: paperColor, inkGloss: .14, roughness: .74, metalness: .03, grainStrength: .14,
          showThrough: .02, wrinkles: .33, bulge: .43,
          sheetGap: Math.min(.007, .035 / Math.max(pages.length / 2 - 1, 1)), depthBias: false,
        }}
        lighting={{
          ambient: { sky: '#fff9f0', ground: '#c6b5a6', intensity: 2.05 },
          sun: { color: '#fff6e5', intensity: 1.65, position: [-2.4, 3.1, 5] },
          floorShadow: .22, shadowMapSize: 1024,
        }}
        motion={{ reducedMotion: 'auto', speed: spread ? 1.13 : 1.45, maxTilt: spread ? 20 : 23 }}
        interaction={{ keyboard: false, hold: false }}
        formatPageLabel={announcePage}
        onReady={() => {
          setReady(true)
          onPrepared(true)
        }}
        onPageChange={setPosition}
        onError={() => setError('部分纸面暂时无法显示。')} />}
      {!ready && error && <div className="la-reader-loading" role="status">{error}</div>}
    </div>
    <div className="la-reader-footer">
      <button className="la-button" type="button" disabled={!revealed || closing || position.visiblePages[0] === 0}
        onClick={() => turn(-1)}>← 上一页</button>
      <span aria-label={`页码 ${pageLabel(position)}`}>{pageLabel(position)}</span>
      <button className="la-button" type="button"
        disabled={!revealed || closing || position.visiblePages.at(-1) >= position.pageCount - 1}
        onClick={() => turn(1)}>下一页 →</button>
    </div>
    <div className="la-book-sources">
      {ready && error && <span role="status">{error}</span>}
      {ready && visible.some(page => printed?.unavailable.has(page.id)) && <span role="status">部分图片暂不可用</span>}
      {ready && sourced.map(page => <a className="la-source" href={page.source} target="_blank" rel="noreferrer" key={page.id}>
          {page.title}（{statusLabels[page.status]}） ↗
        </a>)}
    </div>
  </>
}

