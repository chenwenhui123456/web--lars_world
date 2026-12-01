import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { session } from '../../archive/localAuth'
import { runTitle } from './titleHandoff'
import seams from './film-seam.json'
import '../intro.css'
import './hybrid.css'

const seenKey = 'lars-intro-viewed-v1'
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const asset = name => import.meta.env.BASE_URL + 'intro-hybrid/' + name
function hasSeen() {
  try { return localStorage.getItem(seenKey) === '1' } catch { return false }
}
function preferredFilm() {
  const media = document.createElement('video')
  if (!media.canPlayType('video/mp4; codecs="avc1.640028"')) return 'film.webm'
  return matchMedia('(max-width: 700px)').matches ? 'film-mobile.mp4' : 'film.mp4'
}

function Title({ filmName }) {
  const { edge, top, bottom } = seams[filmName]
  const contour = edge.map((y, i) => [1920 * i / (edge.length - 1), y].join(',')).join(' ')
  return <section className="hybrid-title" aria-label="LARS 黄子弘凡">
    <div className="hybrid-background" />
    <svg className="hybrid-ribbons hybrid-under" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#62baff" d="M-60 890Q340 575 655 207T1990-50L2100 25Q1290 6 783 348T-60 955Z"/><path fill="#ffcf2f" d="M1200 965Q1580 870 1940 696L1970 747Q1730 959 1200 965Z"/></svg>
    <div className="hybrid-3d" aria-hidden="true" />
    <div className="hybrid-type-fallback" aria-hidden="true">{[...'LARS'].map(c => <span key={c}>{c}</span>)}</div>
    <svg className="hybrid-ribbons hybrid-over" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#4f9fee" d="M1345 1000Q1670 943 1945 758L1960 811Q1660 1015 1345 1000Z"/><path fill="#f775ac" d="M-16 925Q80 803 328 720L303 765Q95 868-16 997Z"/><path fill="#ffcf2f" d="M-55 946Q170 885 363 790Q215 929-23 1017Z"/><path fill="#f784b7" d="M1634 375Q1801 266 1930 238L1940 288Q1762 342 1634 375Z"/></svg>
    <div className="hybrid-cn">{[...'黄子弘凡'].map(c => <span key={c}>{c}</span>)}</div>
    <div aria-hidden="true" className="hybrid-sparks"><i className="hybrid-spark">✦</i><i className="hybrid-spark">✦</i><i className="hybrid-spark">✦</i></div>
    <div className="hybrid-match" aria-hidden="true" />
    <svg className="hybrid-incoming" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill={bottom} d="M0 0H1920V1080H0Z"/><polygon fill={top} points={'0,0 1920,0 ' + contour.split(' ').reverse().join(' ')} /></svg>
  </section>
}

export default function HybridIntro() {
  const location = useLocation(), navigate = useNavigate()
  const preview = new URLSearchParams(location.search).get('introPreview') === '1'
  const [phase, setPhase] = useState(() => !preview && hasSeen() ? 'completed' : 'welcome')
  const [filmName, setFilmName] = useState(preferredFilm)
  const root = useRef(null), video = useRef(null), world = useRef(null), cardOrigin = useRef(null), failedSources = useRef(new Set())
  const active = location.pathname === '/' && phase !== 'completed'
  function finish() {
    setPhase('completed')
    if (!preview) try { localStorage.setItem(seenKey, '1') } catch {}
  }
  const currentFinish = useRef(finish)
  currentFinish.current = finish
  function start(member, origin) {
    if (reduced()) { finish(); return }
    cardOrigin.current = origin
    setPhase(member ? 'member' : 'film')
  }
  useLayoutEffect(() => {
    if (location.pathname !== '/' || !location.state?.introMember || !session()) return
    start(true, location.state.introCard)
    navigate('/', { replace: true, state: {} })
  }, [location.pathname, location.state, navigate])
  function replay() {
    failedSources.current.clear()
    setFilmName(preferredFilm())
    setPhase('welcome')
  }
  useEffect(() => {
    window.addEventListener('lars-replay-intro', replay)
    return () => window.removeEventListener('lars-replay-intro', replay)
  }, [])
  useEffect(() => {
    if (!active) return
    const previous = document.body.style.overflow
    const previousFocus = document.activeElement
    document.body.style.overflow = 'hidden'
    root.current?.querySelector('.intro-skip')?.focus({ preventScroll: true })
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const onReduced = event => { if (event.matches && root.current?.dataset.phase !== 'welcome') currentFinish.current() }
    media.addEventListener('change', onReduced)
    return () => {
      media.removeEventListener('change', onReduced)
      document.body.style.overflow = previous
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
    }
  }, [active])
  useEffect(() => {
    if (!active || reduced()) return
    const wrapper = root.current
    let released = false
    const warm = () => import('./typeScene').then(module => {
      if (!released) world.current = module.makeTypeScene(wrapper.querySelector('.hybrid-3d'))
    }).catch(() => {})
    const timer = window.setTimeout(warm, 250)
    const player = video.current
    return () => {
      released = true
      clearTimeout(timer)
      world.current?.dispose()
      world.current = null
      player?.pause()
    }
  }, [active])
  useLayoutEffect(() => {
    if (!active || phase !== 'member') return
    const element = root.current
    const card = element.querySelector('.hybrid-card'), coin = element.querySelector('.hybrid-token')
    const origin = cardOrigin.current
    const rect = card.getBoundingClientRect()
    const timeline = gsap.timeline({ onComplete: () => setPhase('film') })
    if (origin?.width && origin?.height && rect.width && rect.height)
      timeline.from(card, { x: origin.left - rect.left, y: origin.top - rect.top, scaleX: origin.width / rect.width, scaleY: origin.height / rect.height, transformOrigin: '0 0', duration: .28, ease: 'power2.out' })
    else timeline.from(card, { scale: .64, y: 40, rotation: -12, duration: .22 })
    timeline.to(card, { rotateY: 92, scale: .65, duration: .21, ease: 'power2.in' }, .28)
    timeline.fromTo(coin, { autoAlpha: 0, rotateY: -90, scale: .47 }, { autoAlpha: 1, rotateY: 18, scale: 1, duration: .20, ease: 'back.out(1.8)' }, .43)
    timeline.to(coin, { xPercent: 43, yPercent: -78, rotateY: -40, scale: 1.36, duration: .33, ease: 'power3.in' }, .58)
    return () => { timeline.kill() }
  }, [active, phase])
  function mediaFailed() {
    const failures = failedSources.current
    failures.add(filmName)
    const alternative = filmName === 'film.webm' ? 'film-mobile.mp4' : 'film.webm'
    if (!failures.has(alternative)) setFilmName(alternative)
    else if (root.current?.dataset.phase === 'film') currentFinish.current()
  }
  useEffect(() => {
    if (!active || phase !== 'film') return
    const player = video.current
    let disposed = false, lastProgress = performance.now(), lastTime = -1
    player.play().catch(error => { if (!disposed && error.name !== 'AbortError') mediaFailed() })
    const watchdog = setInterval(() => {
      if (player.currentTime !== lastTime) { lastTime = player.currentTime; lastProgress = performance.now() }
      else if (!document.hidden && performance.now() - lastProgress > 4500) currentFinish.current()
    }, 250)
    return () => { disposed = true; clearInterval(watchdog) }
  }, [active, filmName, phase])
  useLayoutEffect(() => {
    if (!active || phase !== 'title') return
    return runTitle(root.current, world.current, () => currentFinish.current())
  }, [active, phase])
  if (location.pathname === '/login' && new URLSearchParams(location.search).get('intro') === '1') {
    return <span className="hybrid-login-marker" hidden />
  }
  if (location.pathname !== '/') return null
  if (phase === 'completed') return <button className="intro-replay" onClick={replay}>重播开场</button>
  return <div ref={root} className="intro-overlay hybrid-intro" data-phase={phase} role="dialog" aria-modal="true" aria-label="LARS WORLD 开场">
    <button className="intro-skip" onClick={finish}>跳过开场 <span>SKIP</span></button>
    {!reduced() && <video ref={video} className="hybrid-film" src={asset(filmName)} muted playsInline preload="auto" disablePictureInPicture onEnded={() => setPhase('title')} onError={mediaFailed} />}
    {phase === 'welcome' && <section className="intro-welcome">
      <div className="intro-welcome-orbit" aria-hidden="true"><i /><i /><i /></div>
      <div className="intro-welcome-copy"><p className="intro-eyebrow">YOUR NEXT MOMENT IS WAITING.</p><h1>LARS<br />WORLD<span>✦</span></h1><p className="intro-tagline">把快乐抓紧，把热爱放大。</p><div className="intro-actions"><button onClick={() => start(false)}>开启旅程 <small>LET’S PLAY</small></button><button onClick={() => session() ? start(true) : navigate('/login?return=/&intro=1')}>登录会员 <small>MEMBER PASS</small></button></div><p className="intro-welcome-note">一枚游戏币 · 一场热爱的奇遇</p></div>
      <div className="intro-welcome-toy" aria-hidden="true"><span>✦</span><b>LARS</b><small>CATCH YOUR MOMENT</small></div><span className="intro-welcome-corner">GOOD THINGS<br />ARE COMING.</span>
    </section>}
    {phase === 'member' && <div className="hybrid-member" aria-label="会员卡变成金币">
      <div className="hybrid-card"><b>LARS WORLD</b><span>会员通行卡</span><i aria-hidden="true">✦</i></div>
      <svg className="hybrid-token" viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="51" fill="#fba518"/><circle cx="55" cy="52" r="47" fill="#ffcf42" stroke="#ffe582" strokeWidth="4"/><circle cx="55" cy="52" r="39" fill="none" stroke="#e79820" strokeWidth="2"/><g fill="none" stroke="#bd7021" strokeWidth="3.1" transform="rotate(-18 55 55)"><path d="M31 51a24 19 0 0 1 48 0zM30 58q7 9 13 3t12 0t12 0t13-3M32 65q-1 10 10 10h26q11 0 10-10"/><path strokeLinecap="round" d="M44 45h.1m11-6h.1m10 6h.1"/></g></svg>
    </div>}
    <Title filmName={filmName} />
  </div>
}

