import { useRef } from 'react'
import { gsap, useGSAP } from '../../animation/gsap'

export default function CategorySelector({ categories, selected, onSelect, onOpen }) {
  const stage = useRef(null)
  const current = categories.findIndex(item => item.id === selected)
  const progress = useRef(null)

  useGSAP(() => {
    const cards = [...stage.current.querySelectorAll('.category-object')]
    const camera = progress.current ??= { index: current }
    function render() {
      cards.forEach((card, index) => {
        const angle = (index - camera.index) * .69
        const depth = 1 - Math.cos(angle)
        card.style.transform = `translate3d(${Math.sin(angle) * 37}cqw, ${depth * 42}px, ${-depth * 320}px) rotateY(${-angle * 42}deg) scale(${1 - depth * .27})`
        card.style.zIndex = Math.round(100 - depth * 80)
      })
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      camera.index = current
      render()
    } else {
      render()
      gsap.to(camera, { index: current, duration: .65, ease: 'back.out(1.06)', onUpdate: render })
    }
  }, { scope: stage, dependencies: [current], revertOnUpdate: true })

  const shift = direction => onSelect(categories[(current + direction + categories.length) % categories.length].id)

  return <section className="category-selector" aria-label="作品分类" onKeyDown={event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    shift(event.key === 'ArrowLeft' ? -1 : 1)
  }}>
    <div className="category-stage" ref={stage}>
      {categories.map(({ id, title, mark }) => <button type="button" key={id}
        className={`category-object category-object--${id}`}
        aria-label={id === selected ? `浏览${title}` : title}
        onClick={() => id === selected ? onOpen() : onSelect(id)}>
        <span aria-hidden="true">{mark}</span><strong>{title}</strong>
      </button>)}
    </div>
    <div className="category-controls">
      <button type="button" onClick={() => shift(-1)} aria-label="上一分类">←</button>
      <strong aria-live="polite">{categories[current].title}</strong>
      <button type="button" onClick={() => shift(1)} aria-label="下一分类">→</button>
    </div>
  </section>
}
