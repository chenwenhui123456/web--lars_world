import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { gsap, useGSAP } from '../../animation/gsap'

export default function WorkGallery({ works }) {
  const scope = useRef(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(min-width: 761px) and (min-height: 540px) and (prefers-reduced-motion: no-preference)', () => {
      if (works.length < 2) return
      const section = scope.current
      const stage = section.querySelector('.exhibit-stage')
      const cards = [...stage.querySelectorAll('.exhibit-card')]
      const count = section.querySelector('.exhibit-count')
      const camera = { index: 0 }
      let active = -1

      function render() {
        cards.forEach((card, index) => {
          const delta = index - camera.index
          const angle = Math.max(-1.48, Math.min(1.48, delta * .75))
          const depth = 1 - Math.cos(angle)
          card.style.transform = `translate3d(${depth * 31}px,${Math.sin(angle) * 34}vh,${-depth * 480}px) rotateX(${angle * 38}deg) scale(${1 - depth * .32})`
          card.style.zIndex = Math.round(100 - Math.abs(delta) * 10)
          card.style.visibility = Math.abs(delta) > 1.85 ? 'hidden' : 'visible'
        })
        const next = Math.round(camera.index)
        if (next === active) return
        active = next
        count.textContent = `${next + 1} / ${cards.length}`
        cards.forEach((card, index) => {
          card.classList.toggle('is-current', index === next)
          card.tabIndex = index === next ? 0 : -1
        })
      }

      render()
      gsap.to(camera, {
        index: cards.length - 1, ease: 'none', onUpdate: render,
        scrollTrigger: {
          trigger: stage, start: 'top top', end: () => `+=${(cards.length - 1) * Math.min(168, innerHeight * .23)}`,
          pin: true, scrub: .28, invalidateOnRefresh: true,
        },
      })
      return () => {
        for (const card of cards) {
          card.removeAttribute('style')
          card.removeAttribute('tabindex')
          card.classList.remove('is-current')
        }
        count.textContent = `${cards.length} 件`
      }
    })
    return () => media.revert()
  }, { scope })

  return <section ref={scope} className="exhibit" id="works-exhibit" aria-label="精选作品展览">
    <div className="exhibit-stage">
      <header><h2>精选展览</h2><span className="exhibit-count">{works.length} 件</span></header>
      <div className={`exhibit-rig${works.length > 1 ? ' exhibit-rig--animated' : ''}`}>
        {works.map(work => <Link key={work.id} className={`exhibit-card cover--${work.category}`} to={`/works/${work.id}`}>
          <span className="work-cover" aria-hidden="true">{work.mark}<small>{String(work.number).padStart(2, '0')}</small></span>
          <strong>{work.title}</strong><span>查看详情 ↗</span>
        </Link>)}
      </div>
    </div>
  </section>
}
