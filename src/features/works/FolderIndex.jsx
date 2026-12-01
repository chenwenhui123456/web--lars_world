import { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { gsap, useGSAP } from '../../animation/gsap'
import { categories } from './workData'
import './folders.css'

function FolderMark({ category }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      {category === 'music' && <>
        <circle cx="48" cy="48" r="41" fill="url(#folder-vinyl)" stroke="#fffdf4" strokeWidth="6" />
        <defs><linearGradient id="folder-vinyl" x2="1" y2="1"><stop stopColor="#1f192b" /><stop offset=".48" stopColor="#68606b" /><stop offset=".56" stopColor="#26202b" /><stop offset="1" stopColor="#16111e" /></linearGradient></defs><circle cx="48" cy="48" r="31" stroke="#64596b" strokeWidth="2" />
        <circle cx="48" cy="48" r="24" stroke="#64596b" strokeWidth="2" />
        <circle cx="48" cy="48" r="15" fill="#ffd84a" /><circle cx="48" cy="48" r="4" fill="#282239" />
      </>}
      {category === 'screen' && <g stroke="#fffdf4" strokeWidth="5" strokeLinejoin="round">
        <rect x="15" y="38" width="67" height="43" rx="5" fill="#7445b7" />
        <path d="m13 38 65-17-4-14-65 17z" fill="#7445b7" />
        <path d="m24 21 9 12m12-18 9 12m11-18 9 12" />
        <path d="m41 49 19 11-19 11z" fill="#fffdf4" stroke="none" />
      </g>}
      {category === 'variety' && <g stroke="#fffdf4" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m32 9 15 15 14-15" />
        <rect x="12" y="25" width="72" height="51" rx="11" fill="#dc5146" />
        <path d="m40 39 20 11-20 11z" fill="#fffdf4" stroke="none" />
        <path d="m25 77-5 7m52-7 5 7" />
      </g>}
    </svg>
  )
}

const folderLabels = { music: '音乐', screen: '影视', variety: '综艺' }

export default function FolderIndex() {
  const scope = useRef(null)
  const navigate = useNavigate()
  const enter = useRef(null)

  useGSAP((_, contextSafe) => {
    const page = scope.current
    const folders = [...page.querySelectorAll('.folder-link')]
    const chrome = page.querySelectorAll('.folder-heading, .folder-sign, .folder-trim, .folder-link > strong')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const hover = matchMedia('(hover: hover) and (pointer: fine)')
    let opening = false

    const entries = folders.map(link => {
      const model = link.querySelector('.folder-model')
      const cover = model.querySelector('.folder-front')
      const paper = model.querySelector('.folder-paper')
      const ease = { duration: .39, ease: 'power3.out' }
      return {
        link, model, cover, paper,
        tilt: gsap.quickTo(model, 'rotationY', ease),
        lift: gsap.quickTo(model, 'y', ease),
        fold: gsap.quickTo(cover, 'rotationX', ease),
        slide: gsap.quickTo(paper, 'y', ease),
      }
    })

    const pose = ({ tilt, lift, fold, slide }, amount, side = 0) => {
      tilt(side * amount * 9)
      lift(-12 * amount)
      fold(-34 * amount)
      slide(-20 * amount)
    }
    const move = event => {
      if (opening || reduced.matches || !hover.matches || event.pointerType !== 'mouse') return
      for (const entry of entries) {
        const box = entry.link.getBoundingClientRect()
        const x = (event.clientX - box.left - box.width / 2) / (box.width / 2 + 40)
        const y = (event.clientY - box.top - box.height / 2) / (box.height / 2 + 42)
        const distance = Math.max(Math.abs(x), Math.abs(y))
        const amount = Math.max(0, Math.min(1, (1 - distance) * 2.25))
        pose(entry, entry.link.matches(':focus-visible') ? Math.max(.65, amount) : amount, x)
      }
    }
    const leave = () => {
      if (opening) return
      entries.forEach(entry => pose(entry, Number(entry.link.matches(':focus-visible')) * .65))
    }
    const focus = event => {
      if (!opening && !reduced.matches && event.type === 'focusout') leave()
      if (!opening && !reduced.matches && event.type === 'focusin') {
        const entry = entries.find(item => item.link === event.target)
        if (entry?.link.matches(':focus-visible')) pose(entry, .65)
      }
    }

    enter.current = contextSafe((event, category) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced.matches) return
      event.preventDefault()
      if (opening) return
      opening = true
      const chosen = entries.find(item => item.link === event.currentTarget)
      const box = chosen.model.getBoundingClientRect()
      gsap.killTweensOf(entries.flatMap(({ model, cover, paper }) => [model, cover, paper]))
      const paperScale = Math.max(innerWidth / chosen.paper.offsetWidth, innerHeight / chosen.paper.offsetHeight) * 1.24
      const paperOffset = chosen.paper.offsetTop + chosen.paper.offsetHeight / 2 - chosen.model.offsetHeight / 2
      const startingY = Number(gsap.getProperty(chosen.model, 'y'))
      const others = entries.filter(item => item !== chosen).map(item => item.model)

      gsap.timeline({ onComplete: () => navigate('/works/' + category, { state: { folderEntry: true } }) })
        .set(chosen.link, { zIndex: 2 })
        .to(chosen.cover, { rotationX: -74, duration: .42, ease: 'power2.out' }, 0)
        .to(chosen.paper, { y: -32, duration: .34, ease: 'power2.out' }, 0)
        .to(others, { z: -135, y: 12, opacity: 0, duration: .55, ease: 'power2.in' }, .03)
        .to(chrome, { y: 9, opacity: 0, duration: .4, ease: 'power2.inOut' }, .05)
        .to(chosen.model, {
          x: innerWidth / 2 - (box.left + box.width / 2),
          y: innerHeight / 2 - (box.top + box.height / 2) + startingY - paperOffset,
          scale: 1.7, rotationY: 0, duration: .37, ease: 'power2.inOut',
        }, .09)
        .to(chosen.model, {
          scale: paperScale,
          y: innerHeight / 2 - (box.top + box.height / 2) + startingY - paperOffset * paperScale,
          duration: .33, ease: 'power2.in',
        }, .46)
        .to(chosen.paper, { y: 0, backgroundColor: getComputedStyle(document.body).backgroundColor, duration: .31, ease: 'power2.inOut' }, .48)
    })

    page.addEventListener('pointermove', move)
    page.addEventListener('pointerleave', leave)
    page.addEventListener('focusin', focus)
    page.addEventListener('focusout', focus)

    return () => {
      enter.current = null
      page.removeEventListener('pointermove', move)
      page.removeEventListener('pointerleave', leave)
      page.removeEventListener('focusin', focus)
      page.removeEventListener('focusout', focus)
    }
  }, { scope, dependencies: [navigate] })

  return <main ref={scope} className="folder-index">
    <header className="folder-heading">
      <span className="folder-burst" aria-hidden="true"><i /><i /><i /></span>
      <h1>作品档案</h1>
      <p lang="en">WORKS ARCHIVE</p>
      <span className="folder-star" aria-hidden="true">✦</span>
    </header>
    <div className="folder-row">
      {categories.map(category => <Link key={category.id} to={`/works/${category.id}`}
        className={`folder-link folder-link--${category.id}`} aria-label={category.title} onClick={event => enter.current?.(event, category.id)}>
        <span className="folder-model" aria-hidden="true">
          <span className="folder-back" /><span className="folder-paper" />
          <span className="folder-front">
            <strong>{folderLabels[category.id]}</strong>
            <FolderMark category={category.id} />
          </span>
        </span>

      </Link>)}
    </div>
    <p className="folder-sign" lang="en"><span className="folder-sign-smile" aria-hidden="true">☺</span><span>LARS WORLD</span><span>WORKS</span></p>
    <div className="folder-trim" aria-hidden="true">
      <svg className="folder-ink" viewBox="0 0 1600 740" preserveAspectRatio="none" fill="none">
        <path d="m87 200 66 4-13-68 45 45 53-41-20 64 56 27-59 12 13 50-43-34-47 42 15-58-66 16 52-34z" fill="#ffe58a" stroke="#f7bd19" strokeWidth="6" strokeLinejoin="round" />
        <path d="m64 522 12 42-42-19 48-11-33 36zM1217 129l12 45-44-19 49-13-33 37z" stroke="#edb313" strokeWidth="4" strokeLinejoin="round" />
        <path d="M484 665c43 46 123 39 130 11 6-22-35-17-22 3 14 21 62 11 100-15m-18 0 19-2-4 16M1338 203c57-26 122 10 81 41-37 28-67 6-21-10 41-14 91-4 118 12m-6-15 10 17-20 3" stroke="#0863e9" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m160 345-20-14m39 0-9-21m788 23 8-19m8 27 18-14m413 44 13-16m-3 30 20-10" stroke="#0863e9" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <svg className="folder-bottom" viewBox="0 0 1600 130" preserveAspectRatio="none" fill="none">
        <path d="M0 59C174 0 222 103 367 75s224 39 366 22c142-17 164-4 269 33H0z" fill="#ffc18e" />
        <path d="M0 73c167-44 232 70 400 25s236 49 429 9l59 23H0z" fill="#ff7954" stroke="#fff7e5" strokeWidth="5" />
        <path d="M725 130c107-26 224-98 298-76s115 25 225 8 235-17 352-44v112z" fill="#83aaf9" />
        <path d="M827 150c212-55 393-114 514-120 51-3 72 2 72 32l7 68" stroke="#0866ee" strokeWidth="70" />
        <path d="M835 123c208-55 388-112 510-118 40-2 63 0 64 24" transform="translate(0 19)" stroke="#fff4d4" strokeWidth="10" strokeDasharray="17 14" />
        <path d="M1260 130c96-29 213-44 340-49v49z" fill="#ffd24a" stroke="#fff7e5" strokeWidth="5" />
      </svg>
    </div>
  </main>
}





