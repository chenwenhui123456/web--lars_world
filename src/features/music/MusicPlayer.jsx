import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap, useGSAP } from '../../animation/gsap'
import { parseLyrics } from './musicData'

const timeLabel = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
const ambienceStyle = cover => cover ? {
  backgroundImage: `linear-gradient(125deg, #fff1ce54, #ffdec959 55%, #fbb5c768), url("${cover}")`,
} : undefined

const icons = {
  play: 'M8 5v14l11-7z',
  pause: 'M9 5v14m6-14v14',
  previous: 'M5 5v14m14-14L8 12l11 7z',
  next: 'M19 5v14M5 5l11 7-11 7z',
  volume: 'M4 9h4l4-4v14l-4-4H4zm12-1a6 6 0 0 1 0 8m2-10a9 9 0 0 1 0 12',
  tracks: 'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10',
  close: 'M6 6l12 12M18 6 6 18',
}

function Icon({ name }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={icons[name]} />
  </svg>
}

export default function MusicPlayer({ release, motion, initialTrack, onExit }) {
  const audio = useRef(null)
  const shell = useRef(null)
  const panel = useRef(null)
  const ambience = useRef(null)
  const content = useRef(null)
  const lyricList = useRef(null)
  const request = useRef(0)
  const [index, setIndex] = useState(initialTrack)
  const [started, setStarted] = useState(false)
  const [trackList, setTrackList] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [duration, setDuration] = useState(release.tracks[initialTrack].duration)
  const [volume, setVolume] = useState(.75)
  const [error, setError] = useState('')
  const [artwork, setArtwork] = useState({ current: '', previous: '' })
  const track = release.tracks[index]
  const cover = track.cover || release.cover
  const single = release.tracks.length === 1
  const lyrics = useMemo(() => parseLyrics(track.lrc ?? ''), [track])
  const showLyrics = started && !trackList && lyrics.length > 0
  const activeLine = lyrics.findLastIndex(line => line.time <= seconds)

  useEffect(() => {
    const media = audio.current
    const scene = motion.current
    media.volume = .75
    media.src = release.tracks[initialTrack].audio
    scene?.setPlaybackLayout()
    return () => {
      request.current++
      media.pause()
      scene?.setAudioState(false)
    }
  }, [initialTrack, motion, release])

  useEffect(() => {
    const image = new Image()
    function update(current) {
      setArtwork(prior => current === prior.current ? prior : { current, previous: prior.current })
    }
    image.onload = () => update(cover)
    image.onerror = () => update('')
    image.src = cover
    return () => { image.onload = image.onerror = null }
  }, [cover])

  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.from(panel.current, { x: 22, opacity: 0, duration: .45, ease: 'power2.out', clearProps: 'transform,opacity' })
  }, { scope: shell })

  useGSAP(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    gsap.fromTo(ambience.current, { opacity: 0 }, { opacity: 1, duration: reduced ? 0 : .72, ease: 'power2.out' })
  }, { scope: shell, dependencies: [artwork], revertOnUpdate: true })

  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.from(content.current, { y: 8, opacity: 0, duration: .28, ease: 'power2.out', clearProps: 'transform,opacity' })
  }, { scope: shell, dependencies: [showLyrics], revertOnUpdate: true })

  useEffect(() => {
    const list = lyricList.current
    if (!list) return
    const line = list.querySelector('[aria-current="true"]')
    list.scrollTo({
      top: line ? line.offsetTop + line.offsetHeight / 2 - list.clientHeight / 2 : 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }, [showLyrics, activeLine, track])

  useEffect(() => {
    if (!trackList) return
    function returnToLyrics(event) {
      if (event.key === 'Escape') setTrackList(false)
    }
    document.addEventListener('keydown', returnToLyrics)
    return () => document.removeEventListener('keydown', returnToLyrics)
  }, [trackList])

  async function play() {
    const media = audio.current
    const attempt = ++request.current
    setError('')
    try {
      await media.play()
    } catch {
      if (attempt === request.current) setError('音频未能开始播放，请重试。')
    }
  }

  function choose(next) {
    const item = release.tracks[next]
    if (next === index || !item) return
    const media = audio.current
    const resume = !media.paused && !media.ended
    request.current++
    media.pause()
    motion.current?.setAudioState(false)
    setPlaying(false)
    setSeconds(0)
    setDuration(item.duration)
    setError('')
    setIndex(next)
    media.src = item.audio
    if (resume) void play()
  }

  function togglePlay() {
    const media = audio.current
    if (!media.paused) {
      request.current++
      media.pause()
      return
    }
    if (media.ended) {
      media.currentTime = 0
      setSeconds(0)
    }
    void play()
  }

  function exit() {
    request.current++
    audio.current.pause()
    motion.current?.setAudioState(false)
    onExit()
  }

  return <div ref={shell} className="music-listening">
    {artwork.previous && <div className="music-ambience" aria-hidden="true" style={ambienceStyle(artwork.previous)} />}
    <div ref={ambience} className={artwork.current ? 'music-ambience' : 'music-ambience music-ambience--fallback'}
      aria-hidden="true" style={ambienceStyle(artwork.current)} />
    <audio ref={audio} preload="metadata"
      onPlaying={() => { setStarted(true); setPlaying(true); motion.current?.setAudioState(true) }}
      onWaiting={() => motion.current?.setAudioState(false)}
      onPause={() => { if (audio.current.paused) { setPlaying(false); motion.current?.setAudioState(false) } }}
      onEnded={() => { setPlaying(false); motion.current?.setAudioState(false) }}
      onError={() => { setPlaying(false); motion.current?.setAudioState(false); setError('无法读取这首音频。') }}
      onLoadedMetadata={event => { if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration) }}
      onTimeUpdate={event => setSeconds(event.currentTarget.currentTime)}
      onSeeked={event => setSeconds(event.currentTarget.currentTime)}
    />
    <section ref={panel} className="music-player music-glass" aria-label="唱片播放面板">
      <div className="music-panel-top">
        {!showLyrics && <span>{single ? '单曲' : '曲目列表'}</span>}
        <button type="button" aria-label={trackList ? '返回歌词' : '退出聆听'}
          onClick={trackList ? () => setTrackList(false) : exit}><Icon name="close" /></button>
      </div>
      <header className="music-player-heading">
        <img src={showLyrics ? cover : release.cover} alt={release.title + '专辑封面'} width="120" height="120" />
        <div>
          <h1>{showLyrics ? track.title : release.title}</h1>
          <p>{release.artist}</p>
          <small>{release.type} · {release.releasedOn}</small>
        </div>
      </header>
      <div ref={content} className="music-player-content">
        {showLyrics ? <div key={track.id} ref={lyricList} className="music-lyrics" aria-label="歌词">
          {lyrics.map((line, i) => <p key={`${line.time}-${i}`} aria-current={i === activeLine ? 'true' : undefined}>{line.text}</p>)}
        </div> : <ol className="music-tracks">
          {release.tracks.map((item, i) => <li key={item.id}>
            <button type="button" aria-pressed={index === i} onClick={() => choose(i)}>
              <span>{String(i + 1).padStart(2, '0')}</span><strong>{item.title}</strong>
              <span>{item.duration ? timeLabel(item.duration) : ''}</span>
            </button>
          </li>)}
        </ol>}
        {!started && <button type="button" className="music-start" onClick={togglePlay}><Icon name="play" /> 播放{single ? '单曲' : '所选曲目'}</button>}
      </div>
    </section>
    <div className="music-controls music-glass" aria-label="播放控制">
      <div className="music-now">
        <img key={cover} src={cover} alt="" width="48" height="48" onError={event => { event.currentTarget.style.visibility = 'hidden' }} />
        <div><strong>{track.title}</strong><small>{release.artist}</small></div>
      </div>
      <div className="music-transport">
        {!single && <button type="button" aria-label="上一首" disabled={!index} onClick={() => choose(index - 1)}><Icon name="previous" /></button>}
        <button className="music-play" aria-label={playing ? '暂停' : '播放'} type="button" onClick={togglePlay}><Icon name={playing ? 'pause' : 'play'} /></button>
        {!single && <button type="button" aria-label="下一首" disabled={index >= release.tracks.length - 1} onClick={() => choose(index + 1)}><Icon name="next" /></button>}
      </div>
      <div className="music-seek">
        <span>{timeLabel(seconds)}</span>
        <input aria-label="播放进度" type="range" min="0" max={duration || 1} step=".01" value={Math.min(seconds, duration)}
          style={{ '--fill': `${duration ? seconds / duration * 100 : 0}%` }}
          onChange={event => { if (audio.current.readyState) { const time = Number(event.target.value); audio.current.currentTime = time; setSeconds(time) } }} />
        <span>{timeLabel(duration)}</span>
      </div>
      <label className="music-volume"><Icon name="volume" /><input aria-label="音量" type="range" min="0" max="1" step=".01" value={volume}
        style={{ '--fill': `${volume * 100}%` }}
        onChange={event => { const next = Number(event.target.value); audio.current.volume = next; setVolume(next) }} /></label>
      {!single && <button type="button" aria-label="曲目列表" title="曲目列表" aria-pressed={!showLyrics}
        onClick={() => {
          if (started && lyrics.length) setTrackList(!trackList)
          else panel.current.querySelector('.music-tracks [aria-pressed="true"]')?.focus()
        }}><Icon name="tracks" /></button>}
      {error && <p role="status" className="music-error">{error}</p>}
    </div>
  </div>
}
