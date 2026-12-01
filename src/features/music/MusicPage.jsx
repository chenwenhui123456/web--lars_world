import { useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { createMusicScene } from './musicScene'
import { createMusicMotion } from './musicMotion'
import { releases } from './musicData'
import MusicPlayer from './MusicPlayer'
import './music.css'

export default function MusicPage() {
  const location = useLocation()
  const [params] = useSearchParams()
  const releaseIndex = releases.findIndex(item => item.id === params.get('release'))
  const initialIndex = releaseIndex >= 0 ? releaseIndex : releases.findIndex(item => item.id === 'except-happiness')
  const trackIndex = releases[initialIndex].tracks.findIndex(item => item.id === params.get('track'))
  return <MusicRoom key={location.key} initialIndex={initialIndex} trackIndex={trackIndex} />
}

function MusicRoom({ initialIndex, trackIndex }) {
  const stage = useRef(null)
  const motion = useRef(null)
  const directTrack = useRef(trackIndex >= 0)
  const [focused, setFocused] = useState(initialIndex)
  const [mode, setMode] = useState('browse')
  const [flat, setFlat] = useState(false)

  useEffect(() => {
    let view
    try {
      view = createMusicScene(stage.current, releases)
    } catch {
      setFlat(true)
      if (directTrack.current) setMode('deck')
      return
    }
    const controller = createMusicMotion(stage.current, view, setFocused, setMode, initialIndex)
    motion.current = controller
    if (directTrack.current) controller.open(initialIndex)
    return () => {
      controller.dispose()
      motion.current = null
      view.dispose()
    }
  }, [initialIndex])

  useEffect(() => {
    if (mode === 'open' && directTrack.current) {
      directTrack.current = false
      motion.current?.loadDisc()
    }
    if (mode === 'deck' && document.activeElement === document.body) {
      document.querySelector('.music-play')?.focus({ preventScroll: true })
    }
  }, [mode])

  function shift(delta) {
    if (flat) setFocused(index => Math.max(0, Math.min(releases.length - 1, index + delta)))
    else motion.current?.shift(delta)
  }

  function keys(event) {
    if (mode !== 'browse' || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    shift(['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1)
  }

  const release = releases[focused]
  const initialTrack = focused === initialIndex ? Math.max(trackIndex, 0) : 0
  return (
    <main className="music-room" aria-label="音乐作品" onKeyDown={keys}>
      <div className="music-stage" ref={stage} data-mode={mode} aria-hidden="true">
        {flat && <img className="music-flat-cover" src={release.cover} alt="" />}
      </div>
      <div className="music-caption" hidden={mode === 'deck'}>
        <p className="music-meta">{release.type} · {release.releasedOn}{release.artwork && ` · ${release.artwork}`}</p>
        <p className="music-release" aria-live="polite">{release.title}</p>
        {mode === 'browse' && <>
          <button type="button" aria-label="上一张专辑" onClick={() => shift(-1)}>←</button>
          {release.tracks.length > 0 && <button type="button" onClick={() => flat ? setMode('deck') : motion.current?.open()}>打开 CD</button>}
          {release.source && <a href={release.source} target="_blank" rel="noreferrer">发行资料 ↗</a>}
          <button type="button" aria-label="下一张专辑" onClick={() => shift(1)}>→</button>
        </>}
        {mode === 'open' && <>
          {release.tracks.length > 0 && <button type="button" onClick={() => motion.current?.loadDisc()}>取出唱片</button>}
          <button type="button" onClick={() => motion.current?.back()}>关闭 CD 盒</button>
        </>}
      </div>
      {mode === 'deck' && <MusicPlayer key={release.id} release={release} motion={motion} initialTrack={initialTrack}
        onExit={() => flat ? setMode('browse') : motion.current?.back()} />}
    </main>
  )
}
