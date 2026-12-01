import { memo, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion } from './ArchivePage'
import { GalleryBook } from './GalleryBook'

export default memo(function GalleryCarousel({ albums, initialIndex, openId, onOpen }) {
  const track = useRef(null)
  const gesture = useRef(null)
  const ignoreClick = useRef(0)
  const current = useRef(initialIndex)
  const step = useRef(0)
  const [index, setIndex] = useState(initialIndex)

  function select(value) {
    if (value === current.current) return
    current.current = value
    setIndex(value)
  }

  useLayoutEffect(() => {
    const element = track.current
    if (!element) return
    function measure() {
      const [first, second] = element.children
      if (!first) return
      step.current = second ? second.offsetLeft - first.offsetLeft : first.offsetWidth
      element.scrollTo({ left: current.current * step.current, behavior: 'instant' })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function goTo(next, focus = false) {
    const target = Math.max(0, Math.min(albums.length - 1, next))
    const element = track.current
    if (!element) return
    element.scrollTo({ left: target * step.current, behavior: reducedMotion() ? 'instant' : 'smooth' })
    if (focus) element.children[target]?.firstElementChild.focus({ preventScroll: true })
  }

  function finishDrag(event, cancelled = false) {
    const drag = gesture.current
    if (!drag || drag.id !== event.pointerId) return
    gesture.current = null
    if (!drag.moved) return
    const element = track.current
    ignoreClick.current = performance.now() + 300
    delete element.dataset.dragging
    const momentum = cancelled || reducedMotion() || performance.now() - drag.time > 90
      ? 0 : Math.max(-step.current, Math.min(step.current, drag.velocity * 160))
    goTo(Math.round((element.scrollLeft + momentum) / step.current))
  }

  function onKey(event) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: albums.length - 1 }
    if (!Object.hasOwn(targets, event.key)) return
    event.preventDefault()
    goTo(targets[event.key], event.target.matches('.gallery-book-button'))
  }

  if (!albums.length) return <p className="gallery-empty" role="status">暂无符合筛选条件的图集。</p>

  const album = albums[index]
  const date = album.date && <><time dateTime={album.date}>{album.date.replaceAll('-', '.')}</time> {album.dateLabel}</>
  return <section className="gallery-carousel" aria-label="画册长廊" onKeyDown={onKey} data-open={openId || undefined}>
    <div className="gallery-floor" />
    <div className="gallery-track" ref={track} tabIndex={0}
      onScroll={event => {
        if (step.current) select(Math.max(0, Math.min(albums.length - 1, Math.round(event.currentTarget.scrollLeft / step.current))))
      }}
      onPointerDown={event => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return
        ignoreClick.current = 0
        gesture.current = { id: event.pointerId, start: event.clientX, left: track.current.scrollLeft, x: event.clientX, time: performance.now(), velocity: 0 }
      }}
      onPointerMove={event => {
        const drag = gesture.current
        if (!drag || event.pointerId !== drag.id) return
        if (!event.buttons) return finishDrag(event, true)
        const distance = drag.start - event.clientX
        if (!drag.moved && Math.abs(distance) < 7) return
        const element = track.current
        if (!drag.moved) {
          drag.moved = true
          element.dataset.dragging = ''
          element.setPointerCapture(event.pointerId)
        }
        const now = performance.now()
        drag.velocity = .35 * drag.velocity + .65 * (drag.x - event.clientX) / Math.max(8, now - drag.time)
        drag.time = now
        drag.x = event.clientX
        element.scrollLeft = drag.left + distance
      }}
      onPointerUp={finishDrag}
      onPointerCancel={event => finishDrag(event, true)}
      onLostPointerCapture={event => finishDrag(event, true)}
      onClickCapture={event => {
        if (event.detail && performance.now() < ignoreClick.current) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}>
      {albums.map((item, i) => {
        const distance = Math.abs(index - i)
        return <div className="gallery-slot" key={item.id} data-distance={Math.min(distance, 3)}
          data-selected={i === index ? '' : undefined}>
          {distance <= 5 && <button type="button" className="gallery-book-button" data-album-id={item.id} tabIndex={i === index ? 0 : -1}
            aria-label={`打开${item.title}，${item.category}`} aria-current={i === index ? 'true' : undefined}
            aria-haspopup="dialog"
            onClick={({ currentTarget }) => onOpen(item, currentTarget, track.current)}>
            <GalleryBook album={item} load={distance <= 3} />
          </button>}
        </div>
      })}
    </div>
    <button className="gallery-arrow gallery-arrow-prev" type="button" aria-label="上一本画册"
      disabled={index === 0} onClick={() => goTo(index - 1)}><span aria-hidden="true">‹</span></button>
    <button className="gallery-arrow gallery-arrow-next" type="button" aria-label="下一本画册"
      disabled={index === albums.length - 1} onClick={() => goTo(index + 1)}><span aria-hidden="true">›</span></button>
    <div className="gallery-selection">
      <div className="gallery-progress">
        <progress aria-label="长廊浏览进度" value={index + 1} max={albums.length} />
        <span>{String(index + 1).padStart(2, '0')} / {String(albums.length).padStart(2, '0')}</span>
      </div>
      <div className="gallery-album-info" aria-live="polite">
        <strong>{album.title}</strong>
        {date
          ? album.dateSource ? <a href={album.dateSource} target="_blank" rel="noreferrer">{date}</a> : <span>{date}</span>
          : <span>{album.category} · 日期待核</span>}
      </div>
    </div>
  </section>
})

