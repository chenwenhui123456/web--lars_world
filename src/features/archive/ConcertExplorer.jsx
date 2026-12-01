import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { reducedMotion } from './ArchivePage'
import { createConcertSpace } from './concertSpace'
import './concertExplorer.css'
import timelinePhotos from './concertTimelinePhotos.json'
import { BackNavigation, TourWordmark } from './BackNavigation'
import photoMapping from './concertPhotoMapping.json'

const positions = new Map()
const number = value => String(value).padStart(2, '0')

export function ConcertExplorer({ tours, tour, tourPath, showPath }) {
  const id = tour?.id ?? 'overview'
  const depth = Boolean(tour)
  const items = useMemo(() => tour
    ? [...tour.shows].sort((a, b) => a.date.localeCompare(b.date)).map(show => {
      const matches = Object.values(photoMapping).filter(entry => entry.city === show.city &&
        entry.date.slice(0, 4) === show.date.slice(0, 4))
      const exact = matches.find(entry => entry.date === show.date)
      const poster = exact?.poster ?? (matches.length === 1 ? matches[0].poster : null)
      const chosen = !tour.parentTourId ? timelinePhotos[show.date] : null
      return { ...show, title: show.city, image: chosen?.src ?? poster?.src,
        lightText: chosen?.lightText ?? true,
        titlePosition: chosen?.titlePosition ?? [0, -.37],
        imageNote: chosen ? '精选城市级现场照 · 拍摄日期待核对' : poster ? (exact ? '本地官方海报' : '同年城市通用海报') : '海报待补',
        mood: show.mood ?? '#ead8c4',
        path: showPath(tour, show) + '?stage=entry' }
    })
    : [...tours].reverse().map(item => ({ ...item, path: tourPath(item.id) })), [tour, tours, tourPath, showPath])
  const start = Math.min(positions.get(id) ?? 0, Math.max(0, items.length - 1))
  const [selection, setSelection] = useState({ id, index: start })
  const [fallback, setFallback] = useState(true)
  const index = selection.id === id ? selection.index : start
  const item = items[index]
  const host = useRef(null)
  const space = useRef(null)
  const gesture = useRef(null)
  const navigate = useNavigate()
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [dates, setDates] = useState(false)

  useLayoutEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    function setup() {
      space.current?.dispose()
      space.current = null
      if (!preference.matches) {
        try { space.current = createConcertSpace(host.current) } catch { /* Keep the accessible image view. */ }
      }
      setFallback(!space.current)
    }
    setup()
    preference.addEventListener('change', setup)
    return () => {
      preference.removeEventListener('change', setup)
      space.current?.dispose()
    }
  }, [])

  useLayoutEffect(() => {
    if (!items.length) return
    space.current?.set({ items, depth, start, focus: next => {
      if (positions.get(id) === next && next === start) return
      positions.set(id, next)
      setSelection(previous => previous.id === id && previous.index === next ? previous : { id, index: next })
    } })
  }, [id, items, depth, fallback])

  useLayoutEffect(() => {
    const element = host.current
    function wheel(event) {
      if (photo || dates || event.ctrlKey || !items.length) return
      event.preventDefault()
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 200 : 1
      if (space.current) space.current.move(Math.max(-1, Math.min(1, delta * unit / 260)))
      else if (Math.abs(delta) >= 24) step(Math.sign(delta))
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [items, index, photo, dates])

  function step(delta) {
    if (photo || dates) return
    if (space.current) space.current.step(delta)
    else {
      const next = Math.min(items.length - 1, Math.max(0, index + delta))
      positions.set(id, next)
      setSelection({ id, index: next })
    }
  }

  function open() {
    if (!item) return

    if (!space.current || reducedMotion()) navigate(item.path)
    else space.current.open(() => navigate(item.path))
  }

  function arrow(delta) {
    return {
      onPointerUp: event => {
        if (event.pointerType === 'touch' && event.isPrimary) step(delta)
      },
      onClick: event => {
        if (event.nativeEvent.pointerType !== 'touch') step(delta)
      },
    }
  }

  return <main className="concert-explorer" data-mode={depth ? 'depth' : 'orbit'} data-fallback={fallback}>
    <div className="concert-viewport" ref={host} aria-label="使用滚轮、滑动或方向键浏览" tabIndex={0}
      onKeyDown={event => {
        const delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key]
        if (delta || event.key === 'Enter') {
          event.preventDefault()
          delta ? step(delta) : open()
        }
      }}
      onPointerDown={event => {
        if (photo || dates || !event.isPrimary || event.button !== 0) return
        gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        const drag = gesture.current
        if (!drag) {
          if (event.pointerType === 'mouse') {
            const hit = space.current?.hit(event.clientX, event.clientY)
            space.current?.hover(hit)
            setPreview(hit && hit.node !== index ? items[hit.node] : null)
          }
          return
        }
        if (drag.id !== event.pointerId) return
        const dx = drag.x - event.clientX
        const dy = drag.y - event.clientY
        if (Math.max(Math.abs(dx), Math.abs(dy)) < (drag.moved ? 0 : 9)) return
        const delta = Math.abs(dy) > Math.abs(dx) ? dy : dx
        if (space.current) space.current.move(delta / 220)
        else if (!drag.moved) step(Math.sign(delta))
        Object.assign(drag, { x: event.clientX, y: event.clientY, moved: true })
      }}
      onPointerLeave={() => { space.current?.hover(false); setPreview(null) }}
      onLostPointerCapture={() => { gesture.current = null }}
      onPointerUp={event => {
        const drag = gesture.current
        gesture.current = null
        if (drag && !drag.moved) {
          const hit = space.current?.hit(event.clientX, event.clientY)
          if (depth && hit) { if (hit.node === index) open(); else space.current.focusNode(hit.node) }
          else if (!depth && (fallback || hit)) open()
        }
      }}>
      {fallback && item?.image && <img className="concert-space-fallback" src={item.image} alt="" draggable="false" />}
    </div>
    {preview && <p className="concert-node-preview">{preview.title} · {preview.date}</p>}
    <header className="concert-explorer-heading">
      {depth ? <BackNavigation to="/concerts">演唱会档案</BackNavigation> : <BackNavigation to="/works">作品档案</BackNavigation>}
      <h1>{depth ? <TourWordmark title={tour.title} /> : '演唱会档案'}</h1>
    </header>
    {item ? <section className="concert-explorer-info">
      <p className="concert-position" aria-live="polite">{number(index + 1)} <small>/ {number(items.length)}</small></p>
      <progress value={index + 1} max={items.length} aria-label="浏览进度" />
      {!depth && <h2>{item.title}</h2>}
      <p>{depth ? <><time dateTime={item.date}>{item.date.replaceAll('-', '.')}</time> {item.time && <>· {item.time}</>} <span>{item.venue}</span></>
        : <>{item.subtitle}<br />{item.year}</>}</p>
      {!depth && <p><strong>{new Set(item.shows.map(show => show.city)).size}</strong> 座城市　<strong>{item.shows.length}</strong> 场已收录</p>}
      
      <Link className="concert-explorer-enter" to={item.path} onClick={event => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        open()
      }}>{depth ? '检票入场' : '进入巡演'} <span aria-hidden="true">→</span></Link>
    </section> : <p className="concert-explorer-info">场次待收录</p>}
    {photo && <dialog open className="concert-photo-focus" onKeyDown={event => { if (event.key === 'Escape') setPhoto(null) }}>
      <button autoFocus onClick={() => setPhoto(null)}>关闭照片 ×</button>
      <img src={photo} alt={item.title + '演唱会城市级照片'} />
    </dialog>}
    {dates && <dialog open className="concert-date-choice">
      <button autoFocus onClick={() => setDates(false)}>关闭 ×</button>
      <h2>{item.title} · 选择日期</h2>
      {item.shows.map(show => <Link key={show.id} to={showPath(tour, show) + '?stage=entry'}>{show.date} · {show.venue}</Link>)}
    </dialog>}

    {!depth && <nav className="concert-explorer-arrows" aria-label="巡演浏览">
      <button disabled={index <= 0} aria-label="上一巡演" {...arrow(-1)}>←</button>
      <button disabled={index >= items.length - 1} aria-label="下一巡演" {...arrow(1)}>→</button>
    </nav>}
  </main>
}
