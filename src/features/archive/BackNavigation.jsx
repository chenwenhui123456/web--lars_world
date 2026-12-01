import { Link } from 'react-router-dom'
import './concertNavigation.css'
export function BackNavigation({ to, children }) {
  return <Link className="concert-back" to={to}><span aria-hidden="true"><svg viewBox="0 0 28 20" fill="none"><path d="M27 10H2m8-8-8 8 8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>{children}</Link>
}
export function TourWordmark({ title = '除了快乐禁止入内' }) {
  return <span className="tour-wordmark" aria-label={title}>{title === '除了快乐禁止入内' ? <><span>除了快乐</span><span>禁止入内</span></> : title}</span>
}
