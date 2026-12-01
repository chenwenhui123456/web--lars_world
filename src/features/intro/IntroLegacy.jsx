import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { session } from '../archive/localAuth'
import portrait from '../../assets/lars-hero-194034.webp'
import { createMachine } from './machineScene'
import { buildIntroTimeline, KEYFRAMES } from './introTimeline'
import './intro.css'
const KEY = 'lars-intro-viewed-v1'
function viewed() { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
export default function Intro() {
  const location = useLocation(), navigate = useNavigate(), scope = useRef(null), host = useRef(null), finishRef = useRef(null)
  const params = new URLSearchParams(location.search)
  const frame = import.meta.env.DEV && Object.hasOwn(KEYFRAMES, params.get('introFrame')) ? params.get('introFrame') : null
  const lens = !(import.meta.env.DEV && params.get('lens') === 'wide')
  const [phase, setPhase] = useState(() => frame ? 'playing' : viewed() ? 'completed' : 'welcome')
  const [member, setMember] = useState(false), [origin, setOrigin] = useState(null), [error, setError] = useState('')
  const active = location.pathname === '/' && phase !== 'completed'
  const finish = () => { if (!frame) try { localStorage.setItem(KEY, '1') } catch {} setPhase('completed'); navigate('/', { replace: true, state: {} }) }
  finishRef.current = finish
  const start = (isMember, rect = null) => { setOrigin(rect); setMember(isMember); setError(''); setPhase('playing') }
  useEffect(() => { if (location.state?.introMember && session()) { start(true, location.state.introCard); navigate('/', { replace: true, state: {} }) } }, [location.state, navigate])
  useEffect(() => { const replay = () => { setMember(false); setError(''); setPhase('welcome') }; window.addEventListener('lars-replay-intro', replay); return () => window.removeEventListener('lars-replay-intro', replay) }, [])
  useEffect(() => { if (!active) return; const prior = document.body.style.overflow; document.body.style.overflow = 'hidden'; const priorFocus = document.activeElement; scope.current?.querySelector('button')?.focus({ preventScroll: true }); return () => { document.body.style.overflow = prior; if (priorFocus?.isConnected) priorFocus.focus({ preventScroll: true }) } }, [active])
  useEffect(() => {
    if (!active || phase !== 'playing' || !host.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && !frame) { finishRef.current(); return }
    let world, timeline, lost
    try {
      world = createMachine(host.current, { lens })
      lost = event => { event.preventDefault(); timeline?.kill(); setError('3D 画面已中断，可以直接进入首页。'); world.dispose() }
      world.renderer.domElement.addEventListener('webglcontextlost', lost)
      timeline = buildIntroTimeline({ world, root: scope.current, member, origin, onComplete: () => { if (!frame) finishRef.current() } })
      if (frame) { timeline.pause(); timeline.seek(KEYFRAMES[frame], false); scope.current.dataset.preview = frame }
    } catch (cause) { console.error('Intro scene failed', cause); world?.dispose(); setError('此设备无法启动 3D 开场，可以直接进入首页。') }
    return () => { timeline?.kill(); if (world && lost) world.renderer.domElement.removeEventListener('webglcontextlost', lost); world?.dispose() }
  }, [active, phase, member, origin, lens, frame])
  if (location.pathname !== '/') return null
  if (phase === 'completed') return <button className="intro-replay" onClick={() => { setMember(false); setError(''); setPhase('welcome') }}>重播开场</button>
  return <div className="intro-overlay" key={`${frame || "live"}:${lens}`} ref={scope} data-phase={phase} role="dialog" aria-modal="true" aria-label="LARS WORLD 开场">
    <button className="intro-skip" onClick={finish}>跳过开场 <span>SKIP</span></button>
    {phase === 'welcome' ? <section className="intro-welcome">
      <div className="intro-welcome-orbit" aria-hidden="true"><i /><i /><i /></div>
      <div className="intro-welcome-copy"><p className="intro-eyebrow">YOUR NEXT MOMENT IS WAITING.</p><h1>LARS<br />WORLD<span>✦</span></h1><p className="intro-tagline">把快乐抓紧，把热爱放大。</p><div className="intro-actions"><button onClick={() => start(false)}>开启旅程 <small>LET’S PLAY</small></button><button onClick={() => session() ? start(true) : navigate('/login?return=/&intro=1')}>登录会员 <small>MEMBER PASS</small></button></div><p className="intro-welcome-note">一枚游戏币 · 一场热爱的奇遇</p></div>
      <div className="intro-welcome-toy" aria-hidden="true"><span>✦</span><b>LARS</b><small>CATCH YOUR MOMENT</small></div><span className="intro-welcome-corner">GOOD THINGS<br />ARE COMING.</span>
    </section> : <>
      <div className="intro-canvas" ref={host} />
      <div className="intro-scene-type" aria-hidden="true"><span>LARS</span><span>WORLD</span></div>
      <div className="intro-scene-kicker">CATCH YOUR MOMENT</div>
      <div className="intro-member-card"><strong>LARS<br />WORLD</strong><img src={portrait} alt="会员卡上的黄子弘凡照片" /><small>FAN MEMBER CARD · VERIFIED</small></div>
      <div className="intro-coin-match" aria-hidden="true"><span>✦</span><b>LARS WORLD</b></div>
      <div className="intro-occluder" aria-hidden="true" />
      <div className="intro-color-curtain" aria-hidden="true"><i /><i /><i /></div>
      <section className="intro-type-stage" aria-label="LARS 黄子弘凡">
        <div className="intro-type-orbit" aria-hidden="true" /><p className="intro-type-label">CATCH YOUR MOMENT / LARS WORLD</p>
        <div className="intro-type-echo echo-pink" aria-hidden="true">LARS</div><div className="intro-type-echo echo-yellow" aria-hidden="true">LARS</div>
        <h1 className="intro-type-lars" aria-label="LARS">{[...'LARS'].map((c, i) => <span key={i}>{c}</span>)}</h1>
        <div className="intro-type-cn" aria-label="黄子弘凡">{[...'黄子弘凡'].map((c, i) => <span key={i} aria-hidden="true">{c}</span>)}</div>
        <div className="intro-name-echo" aria-hidden="true">黄子弘凡</div><span className="intro-type-star" aria-hidden="true">✦</span><p className="intro-type-foot">把每一份热爱，变成闪光的瞬间。</p>
      </section>
      <div className="intro-home-match" aria-hidden="true" />
      <div className="intro-footer"><span>PLAY / CATCH / LOVE</span><span>LARS WORLD ✦</span></div>
      <svg className="intro-filters" aria-hidden="true"><defs><filter id="intro-warp"><feTurbulence type="fractalNoise" baseFrequency=".012 .06" numOctaves="1" seed="8" result="noise" /><feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" /></filter></defs></svg>
      {frame && <div className="intro-preview-label">开发关键帧预览 · {frame} · {lens ? 'radial lens' : 'wide only'}</div>}
    </>}
    {error && <div className="intro-fallback"><p>{error}</p><button onClick={finish}>进入首页</button></div>}
  </div>
}
