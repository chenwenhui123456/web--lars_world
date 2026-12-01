import { useEffect, useRef, useState } from 'react'
import { ArchivePage, reducedMotion } from './ArchivePage'
import ArchiveDialog from './ArchiveDialog'
import { screenWorks } from './screenData'
import { gsap, useGSAP } from '../../animation/gsap'
import { BookmarkButton } from './LocalProfile'
import './spaces.css'

export function ScreeningRoom() {
  const [type, setType] = useState('全部')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(null)
  const rail = useRef(null)
  const auditorium = useRef(null)
  const works = screenWorks.filter(item => type === '全部' || item.type === type)

  const selected = works[active] ?? works[0]
  const requestedId = new URLSearchParams(window.location.search).get('work')
  useEffect(() => {
    const index = screenWorks.findIndex(item => item.id === requestedId)
    if (index < 0) return
    setType('全部')
    setActive(index)
    const frame = requestAnimationFrame(() => seek(index, true))
    return () => cancelAnimationFrame(frame)
  }, [requestedId])
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.fromTo(auditorium.current.querySelector('.screen-frame'), { z: -116, opacity: .45 },
      { z: 0, opacity: 1, duration: .46, ease: 'power3.out', clearProps: 'transform,opacity' })
  }, { scope: auditorium, dependencies: [selected.id], revertOnUpdate: true })

  useEffect(() => {
    const track = rail.current
    let wheelSum = 0
    let lastInput = 0
    let lastSeek = 0
    function wheel(event) {
      if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      const direction = Math.sign(event.deltaY)
      const index = [...track.children].findIndex(frame => frame.dataset.active === 'true')
      if (index < 0 || !track.children[index + direction]) return
      event.preventDefault()
      const now = performance.now()
      if (now - lastInput > 170 || Math.sign(wheelSum) !== direction) wheelSum = 0
      lastInput = now
      wheelSum += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1)
      if (now - lastSeek > 240 && Math.abs(wheelSum) >= 48) {
        seek(index + direction)
        lastSeek = now
        wheelSum = 0
      }
    }
    track.addEventListener('wheel', wheel, { passive: false })
    return () => track.removeEventListener('wheel', wheel)
  }, [])

  function changeType(next) {
    setType(next)
    setActive(0)
    rail.current.scrollLeft = 0
  }
  function seek(index, instant = false) {
    const track = rail.current
    const frame = track.children[index]
    if (frame) track.scrollTo({
      left: frame.offsetLeft - (track.clientWidth - frame.offsetWidth) / 2,
      behavior: instant || reducedMotion() ? 'auto' : 'smooth',
    })
  }
  function updateFocus() {
    const track = rail.current
    const center = track.scrollLeft + track.clientWidth / 2
    const distances = [...track.children].map(item => Math.abs(item.offsetLeft + item.offsetWidth / 2 - center))
    setActive(distances.indexOf(Math.min(...distances)))
  }
  return <ArchivePage kind="screen" label="作品档案" title="影视放映室">
    <div className="screen-space" ref={auditorium}>
      <div className="screen-beam" aria-hidden="true" />
      <div className="screen-frame" key={selected.id}>
        {selected.image ? <img src={selected.image} alt="" /> : <span>海报待收录</span>}
        <div className="screen-caption">
          <small>{selected.type} · {selected.year}</small>
          <strong>{selected.title}</strong>
          <button className="la-button" type="button"
            onClick={event => setOpen({ work: selected, origin: event.currentTarget.closest('.screen-frame').getBoundingClientRect() })}>作品详情</button>
        </div>
      </div>
    </div>
    <div className="la-filter" aria-label="作品类型">
      {['全部', ...new Set(screenWorks.map(work => work.type))].map(item =>
        <button className="la-button" type="button" key={item} aria-pressed={type === item} onClick={() => changeType(item)}>{item}</button>)}
    </div>
    <div className="la-reel" ref={rail} onScroll={updateFocus} data-archive-entry>
      {works.map((work, i) => <button key={work.id} type="button" className="la-film" data-active={i === active}
        onClick={event => setOpen({ work, origin: event.currentTarget.getBoundingClientRect() })}>
        {work.image ? <img src={work.image} alt="" /> : <span className="la-film-placeholder">海报待收录</span>}
        <span className="la-film-name"><small>{work.type} · {work.year}</small><strong>{work.title}</strong></span>
      </button>)}
    </div>
    <div className="la-reader-footer">
      <button className="la-button" disabled={active <= 0} onClick={() => seek(active - 1)}>← 上一部</button>
      <span>{active + 1} / {works.length}</span>
      <button className="la-button" disabled={active + 1 >= works.length} onClick={() => seek(active + 1)}>下一部 →</button>
    </div>
    {open && <ArchiveDialog title={open.work.title} origin={open.origin} onDone={() => setOpen(null)} className="la-film-dialog">
      <div className="la-film-detail">
        {open.work.image ? <img src={open.work.image} alt={open.work.title + '官方海报'} /> : <div className="la-film-placeholder">海报待收录</div>}
        <div><p className="la-kicker">{open.work.type} · {open.work.year}</p><h2>{open.work.title}</h2>
          <p>{open.work.participation ?? '饰演 · ' + open.work.role}</p>
          {open.work.status === 'released' && <p>已公映 · <time dateTime={open.work.releasedOn}>{open.work.releasedOn}</time></p>}<p>{open.work.synopsis}</p>
          <BookmarkButton path={`/works/screen?work=${open.work.id}`} title={open.work.title} category="影视作品" />
          {open.work.watch && <a className="la-button" href={open.work.watch} target="_blank" rel="noreferrer">前往芒果 TV ↗</a>}
          <a className="la-source" href={open.work.source} target="_blank" rel="noreferrer">作品资料 ↗</a>
          {open.work.posterSource && <a className="la-source" href={open.work.posterSource} target="_blank" rel="noreferrer">海报来源 ↗</a>}
        </div>
      </div>
    </ArchiveDialog>}
  </ArchivePage>
}

