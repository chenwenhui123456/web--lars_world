import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArchivePage, reducedMotion } from './ArchivePage'
import { gsap, useGSAP } from '../../animation/gsap'
import { milestones } from './timelineData'
import './spaces.css'

export function Timeline() {
  const track = useRef(null)
  const [active, setActive] = useState(0)
  useGSAP(() => {
    const nodes = [...track.current.children]
    const media = gsap.matchMedia()
    media.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
      const state = { distance: 0 }
      gsap.to(state, {
        distance: nodes.length - 1, ease: 'none',
        scrollTrigger: { trigger: nodes[0], start: 'clamp(center center)', endTrigger: nodes.at(-1), end: 'clamp(center center)', scrub: .32 },
        onUpdate() {
          const index = Math.round(state.distance)
          setActive(index)
          for (const [i, node] of nodes.entries()) {
            const offset = i - state.distance
            const signed = Math.sin(offset * .77)
            gsap.set(node.querySelector('article'), {
              xPercent: signed * 16,
              z: -Math.min(Math.abs(offset), 2.5) * 104,
              rotateY: signed * 16,
            })
          }
        },
      })
      return () => gsap.set(nodes.map(node => node.querySelector('article')), { clearProps: 'transform' })
    })
    media.add('(max-width: 760px), (prefers-reduced-motion: reduce)', () => {
      const visible = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(nodes.indexOf(entry.target))
        }
      }, { rootMargin: '-39% 0px -39% 0px' })
      nodes.forEach(node => visible.observe(node))
      return () => visible.disconnect()
    })
    return () => media.revert()
  }, { scope: track })

  function jump(index) {
    const node = track.current.children[index]
    if (!node) return
    setActive(index)
    node.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'instant' : 'smooth' })
  }

  return <ArchivePage kind="timeline" label="公开档案" title="成长轨迹">
    <div className="timeline-nav">
      <nav className="la-filter" aria-label="按年份跳转">{milestones.map((item, index) =>
        <button className="la-button" type="button" key={item.id} aria-current={index === active ? 'step' : undefined}
          onClick={() => jump(index)}>{item.year}</button>)}</nav>
      <div className="archive-actions">
        <button className="la-button" disabled={active === 0} onClick={() => jump(active - 1)}>← 上一节点</button>
        <span className="timeline-progress" aria-live="polite">{milestones[active]?.year} · {active + 1} / {milestones.length}</span>
        <button className="la-button" disabled={active === milestones.length - 1} onClick={() => jump(active + 1)}>下一节点 →</button>
      </div>
    </div>
    <ol className="la-timeline-track timeline-path" ref={track}>
      {milestones.map(item => <li key={item.id} id={item.id}>
        <span className="la-year">{item.year}</span>
        <article className="la-milestone">
          {item.image && <img loading="lazy" src={item.image} alt="" />}
          <details>
            <summary>{item.title}</summary>
            <p>{item.text}</p>
            <a className="la-source" href={item.source} target="_blank" rel="noreferrer">资料来源 ↗</a>
            {item.route && <Link className="la-source" to={item.route}>站内档案 →</Link>}
          </details>
        </article>
      </li>)}
    </ol>
  </ArchivePage>
}
