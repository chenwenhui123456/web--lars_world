import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { gsap } from '../../animation/gsap'
import { reducedMotion } from './ArchivePage'
import './concertPass.css'

function FitText({ children, className = '', min = 6, max = 44 }) {
  const element = useRef(null)
  useEffect(() => {
    const node = element.current
    let disposed = false
    function fit() {
      if (disposed || !node) return
      const width = node.parentElement.clientWidth
      let lo = min, hi = Math.min(max, width * .23)
      node.style.fontSize = hi + 'px'
      while (hi - lo > .2) {
        const mid = (lo + hi) / 2
        node.style.fontSize = mid + 'px'
        if (node.scrollWidth <= width - 4) lo = mid
        else hi = mid
      }
      node.style.fontSize = lo + 'px'
    }
    const observer = new ResizeObserver(fit)
    observer.observe(node.parentElement)
    document.fonts.ready.then(fit)
    document.fonts.addEventListener('loadingdone', fit)
    fit()
    return () => { disposed = true; observer.disconnect(); document.fonts.removeEventListener('loadingdone', fit) }
  }, [children, min, max])
  return <span ref={element} className={'ticket-fit ' + className}>{children}</span>
}
const portraitSettings = {
  '上海|2024-10-26': { scale:2.15, x:49, y:31 },
  '北京|2024-11-16': { scale:2, x:30, y:15 },
}
const cities = { '北京':'BEIJING','上海':'SHANGHAI','南京':'NANJING','成都':'CHENGDU','武汉':'WUHAN','杭州':'HANGZHOU','澳门':'MACAO','广州':'GUANGZHOU','深圳':'SHENZHEN','重庆':'CHONGQING','长沙':'CHANGSHA','天津':'TIANJIN','苏州':'SUZHOU','合肥':'HEFEI','郑州':'ZHENGZHOU','青岛':'QINGDAO','福州':'FUZHOU','西安':'XI’AN','哈尔滨':'HARBIN','太原':'TAIYUAN','南昌':'NANCHANG','济南':'JINAN','宁波':'NINGBO' }
export function ConcertAdmission({ tours, tourPath }) {
  const show=tours[0], navigate=useNavigate()
  const root=useRef(null), stub=useRef(null), main=useRef(null), photo=useRef(null), overlay=useRef(null)
  const drag=useRef(null), tween=useRef(null), locked=useRef(false), motion=useRef({p:0})
  const [phase,setPhase]=useState('ready')
  const portrait = portraitSettings[show.city+'|'+show.date] ?? {scale:1,x:50,y:30}
  const portraitStyle = {'--portrait-scale':portrait.scale,'--portrait-x':portrait.x+'%','--portrait-y':portrait.y+'%'}
  const date=show.date.replaceAll('-','.'), day=new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'UTC'}).format(new Date(show.date+'T12:00:00Z'))
  useEffect(()=>()=>{tween.current?.kill();drag.current=null},[])
  function paint() {
    const p=motion.current.p
    root.current.style.setProperty('--tear',p)
    gsap.set(stub.current,{x:p*stub.current.offsetWidth*.65,y:p*p*24,rotation:p*9,rotationY:-p*22,skewY:p*3,transformOrigin:'0% 100%'})
  }
  function enter() {
    const r=photo.current.getBoundingClientRect()
    gsap.set(overlay.current,{left:r.left,top:r.top,width:r.width,height:r.height,autoAlpha:1})
    setPhase('entering')
    tween.current=gsap.timeline({onComplete:()=>navigate(tourPath(show.id),{state:{admitted:true,admissionImage:show.image}})})
      .to(main.current.querySelectorAll('.ticket-copy,.ticket-meta,.ticket-stripe'),{opacity:0,duration:.35},0)
      .to(main.current,{scale:1.035,duration:.45},0)
      .to(overlay.current,{left:0,top:0,width:innerWidth,height:innerHeight,duration:reducedMotion()?.1:.85,ease:'power3.inOut'},.15)
  }
  function complete() {
    if(locked.current)return
    locked.current=true;drag.current=null;setPhase('torn')
    tween.current=gsap.timeline({onComplete:enter})
      .to(motion.current,{p:1,duration:.22,onUpdate:paint})
      .to(stub.current,{x:'+='+stub.current.offsetWidth*.45,y:180,rotation:24,rotationY:-30,opacity:0,duration:reducedMotion()?.1:.7,ease:'power2.in'},.18)
      .to(main.current,{x:root.current.offsetWidth*.08,duration:.6,ease:'power2.inOut'},.3)
  }
  function start(e){if(locked.current||!e.isPrimary||e.button!==0)return;e.preventDefault();tween.current?.kill();e.currentTarget.setPointerCapture(e.pointerId);drag.current={id:e.pointerId,x:e.clientX};setPhase('dragging')}
  function move(e){if(!drag.current||drag.current.id!==e.pointerId)return;motion.current.p=Math.min(1,Math.max(0,(e.clientX-drag.current.x)/Math.max(65,stub.current.offsetWidth*.65)));paint()}
  function release(e,cancel=false){if(!drag.current||drag.current.id!==e.pointerId)return;drag.current=null;if(!cancel&&motion.current.p>=.72)return complete();setPhase('returning');locked.current=true;tween.current=gsap.to(motion.current,{p:0,duration:.5,ease:'elastic.out(1,.55)',onUpdate:paint,onComplete:()=>{locked.current=false;setPhase('ready')}})}
  return <main className="concert-pass" data-phase={phase}>
    <div ref={root} className="memorial-ticket" aria-label={show.city+'站纪念票'}>
      <article ref={main} className="ticket-main">
        <div className="ticket-stripe"/>
        <div className="ticket-copy"><p className="ticket-eyebrow">LARS {show.date.slice(0,4)} CONCERT TOUR <i/></p><div className="ticket-lars">LARS<span>Concert</span></div><h1>黄子弘凡「{show.title}」<br/>巡回演唱会</h1></div>
        <div className="ticket-pink"/><div ref={photo} className="ticket-photo" style={portraitStyle}><img src={show.image} alt={show.city+'场次演唱会照片'} draggable="false"/></div>
        <footer className="ticket-meta"><div><small>CITY</small><strong>{show.city}</strong></div><div><small>DATE</small><strong><FitText max={24}>{date}</FitText><em>({day})</em></strong></div><div><small>VENUE</small><strong>{show.venue}</strong></div></footer>
        <div className="ticket-bottom-line"/><div className="ticket-torn-edge"/>
      </article>
      <div className="ticket-bridges" aria-hidden="true">{Array.from({length:17},(_,i)=><i key={i} style={{'--i':i}}/>)}</div>
      <aside ref={stub} className="ticket-stub" role="button" tabIndex={0} aria-label="向右拖动撕下副券，或按回车入场" aria-disabled={phase==='torn'||phase==='entering'} onPointerDown={start} onPointerMove={move} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();complete()}}}>
        <header>LARS<br/>CONCERT TOUR</header><div className="stub-body"><h2><FitText>{cities[show.city]??show.city}</FitText></h2><p>{date}<small>({day})</small></p><hr/><div className="stub-session"><small>纪念场次</small><span>{show.city} · {show.date.slice(0,4)}</span></div><div className="ticket-signature"><img src="/assets/concerts/signature-emboss.png" alt="黄子弘凡真实手写签名与笑脸" draggable="false"/></div></div>
      </aside>
    </div>
    <p className="ticket-instruction" aria-live="polite">{phase==='torn'||phase==='entering'?'撕票完成 · 欢迎入场':'向右拖动副券，撕下你的纪念票根'}</p>
    <div ref={overlay} className="ticket-transition" style={portraitStyle} aria-hidden="true"><img src={show.image} alt=""/></div>
  </main>
}
