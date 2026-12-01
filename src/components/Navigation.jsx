import { readProfile } from '../features/archive/LocalProfile'
import { session } from '../features/archive/localAuth'
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useDockMotion } from './useDockMotion'

export const destinations = [
  { path: '/works', label: '作品档案', icon: 'music', color: 'yellow' },
  { path: '/schedules', label: '公开行程', icon: 'calendar', color: 'pink' },
  { path: '/concerts', label: '演唱会', icon: 'ticket', color: 'blue' },
  { path: '/community', label: '粉丝广场', icon: 'spark', color: 'orange' },
]

function DockIcon({ name }) {
  const shapes = {
    music: <><path d="M10 26V10l17-4v16M10 14l17-4"/><ellipse cx="6" cy="26" rx="4" ry="3"/><ellipse cx="23" cy="22" rx="4" ry="3"/></>,
    calendar: <><rect x="4" y="7" width="24" height="22" rx="2"/><path d="M4 14h24M10 4v6m12-6v6m-11 10h2m6 0h2m-10 5h2"/></>,
    ticket: <path d="M3 10h26v4a4 4 0 0 0 0 8v4H3v-4a4 4 0 0 0 0-8zm16 0v3m0 3v3m0 3v4"/>,
    spark: <><path d="M16 3c0 8-5 13-13 13 8 0 13 5 13 13 0-8 5-13 13-13-8 0-13-5-13-13Z"/><path d="M25 4v6m-3-3h6"/></>,
  }

  return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>
}

const headerLinks = [
  { path: '/', label: '首页' },
  ...destinations.slice(0, 3),
  { path: '/gallery', label: '光影档案' },
  destinations[3],
  { path: '/search', label: '搜索' },
]

export function SiteHeader() {
  const [openAt, setOpenAt] = useState(null)
  const location = useLocation()
  const open = openAt === location.key
  return (
    <header className="site-header">
      <Link to="/" className="wordmark"><span aria-hidden="true">✳</span> LARS<span className="wordmark-world">WORLD</span></Link>
      <button type="button" className="menu-trigger" aria-controls="top-navigation" aria-expanded={open}
        onClick={() => setOpenAt(open ? null : location.key)}>菜单</button>
      <nav id="top-navigation" aria-label="顶部导航" className={`top-links${open ? ' is-open' : ''}`}>
        {headerLinks.map(({ path, label }) => <NavLink key={path} to={path} end={path === '/'} onClick={() => setOpenAt(null)}>{label}</NavLink>)}
        <NavLink className="mobile-account" to="/account" onClick={() => setOpenAt(null)}>个人中心</NavLink>
      </nav>
      <Link to="/account" className="site-label" aria-label={session()?'个人中心 · '+session().name:'登录或注册'}>{session()&&readProfile().avatar?<img src={readProfile().avatar} alt={readProfile().name} style={{width:28,height:28,borderRadius:'50%',objectFit:'cover'}}/>:session()?readProfile().name:'个人中心'}</Link>
    </header>
  )
}

export function HomeDock() {
  const dock = useDockMotion()
  return (
    <nav ref={dock} className="dock" aria-label="探索 LARS WORLD">
      {destinations.map(({ path, label, icon, color }) => (
        <Link className={`dock-link dock-link--${color}`} key={path} to={path}>
          <span className="dock-tile-motion"><span className="dock-tile"><DockIcon name={icon} /></span></span>
          <span className="dock-label">{label}</span>
        </Link>
      ))}
    </nav>
  )
}





