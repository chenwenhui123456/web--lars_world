import { Link } from 'react-router-dom'
import { useRef } from 'react'
import { useHomeMotion } from './useHomeMotion'
import { HomeDock } from '../../components/Navigation'
import portrait from '../../assets/lars-hero-194034.webp'
import './home.css'

function HeroDecorations() {
  const sparkle = 'M0 -50Q5 -5 50 0Q5 5 0 50Q-5 5 -50 0Q-5 -5 0 -50Z'

  return (
    <>
      <svg className="hero-orbit" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <path d="M98 678C-45 650 75 515 377 411M1024 254C1137 232 1260 224 1332 237C1441 263 1376 327 1294 385" />
      </svg>
      <svg className="hero-decoration" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#f884bd" d={sparkle} transform="translate(101 290) scale(.68)" />
        <path fill="#0758f5" d={sparkle} transform="translate(1326 211) scale(.83)" />
        <path fill="none" stroke="#fa83b9" strokeWidth="8" d="M1317 687l3-114m-44 104 103-92m-114 20 112 58m-125-16 134-23m-82-47 40 107" />
        <path fill="none" stroke="#18152f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" d="m894 181 14-47 8 44 30-23-8 38 37-15-34 42q-24-19-51-28m71-58 7-15m9 21 13-11m-3 24 12-3" />
      </svg>
    </>
  )
}

export function Home() {
  const scope = useRef(null)
  useHomeMotion(scope)

  return (
    <main className="home" ref={scope}>
      <section className="hero" aria-labelledby="hero-title">
        <HeroDecorations />
        <div className="hero-script-layer">
          <p className="hero-script" lang="en"><span>Lars</span><span>World</span></p>
          <svg className="hero-script-strokes" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
            <path fill="none" stroke="#0758f5" strokeWidth="3.3" strokeLinecap="round" d="m386 174 17-22m-11 31 31-16m-26 26 18-1" />
          </svg>
        </div>
        <h1 className="hero-title" id="hero-title" aria-label="LARS">
          {[...'LARS'].map(letter => <span key={letter} aria-hidden="true">{letter}</span>)}
        </h1>
        <img className="hero-portrait" src={portrait} width="690" height="1105" fetchPriority="high" alt="黄子弘凡身穿彩色印花外套，正面面向镜头" />
        <div className="hero-identity">
          <p className="hero-name">黄子弘凡</p>
          <p className="hero-romanized" lang="en">HUANG ZI HONG FAN</p>
        </div>
        <div className="hero-footer"><HomeDock /></div>
      </section>
      <footer className="home-footer">
        <Link className="home-footer-brand" to="/">LARS WORLD<span aria-hidden="true">.</span></Link>
        <p>记录每一份热爱</p>
        <nav aria-label="页脚导航"><Link to="/works">作品档案</Link><Link to="/schedules">公开行程</Link></nav>
      </footer>
    </main>
  )
}



