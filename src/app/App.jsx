import Intro from '../features/intro/Intro'
import AuthPage from '../features/archive/AuthPage'
import { session } from '../features/archive/localAuth'
import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../animation/gsap'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { SiteHeader } from '../components/Navigation'
import { WorksArchive, WorkDetail, WorkRoute } from '../features/works/Works'
import { SiteSearch } from '../features/archive/SiteSearch'
import { Home } from '../features/home/Home'

import { Concerts } from '../features/archive/Concerts'
import { Gallery } from '../features/archive/Gallery'
import { ScreeningRoom } from '../features/archive/ScreeningRoom'
import { Community, Profile } from '../features/archive/Community'
import { Timeline } from '../features/archive/Timeline'
import { Schedules } from '../features/archive/Schedules'

function RouteMessage({ title, message }) {
  return (
    <main className="route-message">
      <h1>{title}</h1>
      <p>{message}</p>
      <Link to="/">← 返回首页</Link>
    </main>
  )
}

export function App() {
  const { pathname, state } = useLocation()
  const [,refreshProfile]=useState(0)
  useEffect(()=>{const refresh=()=>refreshProfile(v=>v+1);window.addEventListener('lars-profile-change',refresh);return()=>window.removeEventListener('lars-profile-change',refresh)},[])
  const navigate=useNavigate(),[identity,setIdentity]=useState(()=>session()?.id??'guest')
  useEffect(()=>{const sync=()=>setIdentity(session()?.id??'guest');const request=e=>navigate('/login?return='+encodeURIComponent(e.detail));window.addEventListener('lars-auth-change',sync);window.addEventListener('storage',sync);window.addEventListener('lars-login-required',request);return()=>{window.removeEventListener('lars-auth-change',sync);window.removeEventListener('storage',sync);window.removeEventListener('lars-login-required',request)}},[navigate])
  const curtain = useRef(null)
  useGSAP(() => {
    if (pathname === '/' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (state?.folderEntry) {
      gsap.from('.work-category', { opacity: 0, y: 12, duration: .23, ease: 'power2.out', clearProps: 'opacity,transform' })
      return
    }
    gsap.fromTo(curtain.current, { opacity: .82, scaleY: 1 }, {
      opacity: 0, scaleY: 0, duration: .34, ease: 'power2.out',
    })
  }, { dependencies: [pathname, state], revertOnUpdate: true })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <SiteHeader /><Intro />
      <Routes key={identity}>
        <Route path="/login" element={<AuthPage/>} />
        <Route path="/" element={<Home />} />
        <Route path="/works" element={<WorksArchive />} />
        <Route path="/works/:category" element={<WorkRoute />} />
        <Route path="/works/:category/:id" element={<WorkDetail />} />
        <Route path="/search" element={<SiteSearch />} />
        <Route path="/works/screen" element={<ScreeningRoom />} />
        <Route path="/concerts/:tourId?/:showId?" element={<Concerts />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/schedules" element={<Schedules />} />
        <Route path="/community" element={<Community />} />
        <Route path="/account" element={<Profile />} />
        <Route path="*" element={<RouteMessage title="找不到这个页面" message="请检查地址，或返回首页继续浏览。" />} />
      </Routes>
      <div className="route-curtain" ref={curtain} aria-hidden="true" />
    </>
  )
}
