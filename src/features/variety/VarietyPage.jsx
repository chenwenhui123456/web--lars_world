import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { posters } from './varietyData'
import { VarietyStills } from './VarietyStills'
import { mountRibbon } from './varietyScene'
import './variety.css'

let lastVisit

export default function VarietyPage() {
  const host = useRef(null)
  const dialog = useRef(null)
  const copy = useRef(null)
  const posterSlot = useRef(null)
  const controls = useRef(null)
  const phase = useRef('browse')
  const [showStills, setShowStills] = useState(false)
  const [poster, setPoster] = useState(null)
  const [unavailable, setUnavailable] = useState(false)
  const [focused, setFocused] = useState(null)
  const { key } = useLocation()

  useEffect(() => {
    const requestedIndex = posters.findIndex(item=>item.id===new URLSearchParams(window.location.search).get('work'))
    const scene = mountRibbon(host.current, {
      position: requestedIndex >= 0 ? requestedIndex : lastVisit?.key === key ? lastVisit.position : 0,
      onFocus: setFocused,
      onSelect(item, transition) {
        controls.current = transition
        phase.current = 'opening'
        setPoster(item)
      },
      onUnavailable: () => setUnavailable(true),
    })
    return () => {
      if (scene) {
        lastVisit = { key, position: scene.position }
        scene.dispose()
      }
    }
  }, [key])

  useLayoutEffect(() => {
    if (!poster) return
    const modal = dialog.current
    modal.showModal()
    controls.current.open(
      () => posterSlot.current.getBoundingClientRect(),
      copy.current.querySelectorAll('[data-reveal]'),
      () => { phase.current = 'detail'; setShowStills(true) },
    )
    return () => { if (modal.open) modal.close() }
  }, [poster])

  function close() {
    if (phase.current === 'closing' || !controls.current) return
    phase.current = 'closing'
    setShowStills(false)
    const focusWasVisible = dialog.current.matches(':has(:focus-visible)')
    controls.current.close(copy.current.querySelectorAll('[data-reveal]'), () => {
      dialog.current.close()
      if (focusWasVisible) host.current.focus({ preventScroll: true, focusVisible: true })
      controls.current = null
      phase.current = 'browse'
      setPoster(null)
    })
  }

  return <main className="variety-page work-category" aria-labelledby="variety-title">
    <div className="variety-stage" ref={host} tabIndex={0}
      aria-label="空间画廊。拖动、滚动或使用方向键浏览。Home 和 End 跳到首尾，按回车打开当前作品。" />
    <header className="variety-heading">
      <Link to="/works"><span aria-hidden="true">←</span>作品档案</Link>
      <h1 id="variety-title">综艺作品</h1>
    </header>
    <p className="variety-note" aria-live="polite">{unavailable ? '当前浏览器无法显示 3D 画廊'
      : !focused ? '拖动或滚动浏览'
        : focused.index === focused.count ? `敬请期待 · 已收录 ${focused.count} 部`
          : `${focused.index + 1} / ${focused.count} · ${focused.title}`}</p>
    {poster && <dialog ref={dialog} className="variety-detail" aria-labelledby="variety-detail-title"
      style={{
        '--variety-detail-bg': poster.theme.background,
        '--variety-detail-text': poster.theme.text,
        '--variety-detail-accent': poster.theme.accent,
      }}
      onCancel={event => { event.preventDefault(); close() }}>
      <div className="variety-detail-layout">
        <div className="variety-poster-slot" ref={posterSlot}>
          {poster.stills.length > 0 && <VarietyStills stills={poster.stills} active={showStills} />}
        </div>
        <section className="variety-detail-copy" ref={copy}>
          <button className="variety-close" type="button" onClick={close} autoFocus>关闭 <span aria-hidden="true">×</span></button>
          {poster.season && <p className="variety-demo" data-reveal>{poster.season}</p>}
          <h2 id="variety-detail-title" data-reveal>{poster.title}</h2>
          {(poster.year || poster.role || poster.episodes) && <dl data-reveal>
            {poster.year && <div><dt>年份</dt><dd>{poster.year}</dd></div>}
            {poster.role && <div><dt>参与身份</dt><dd>{poster.role}</dd></div>}
            {poster.episodes && <div><dt>出演期数</dt><dd>{poster.episodes}</dd></div>}
          </dl>}
          {poster.description && <p className="variety-description" data-reveal>{poster.description}</p>}
          {poster.officialUrl && <a className="variety-watch" data-reveal href={poster.officialUrl} target="_blank" rel="noreferrer">前往观看 ↗</a>}
        </section>
      </div>
    </dialog>}
  </main>
}
