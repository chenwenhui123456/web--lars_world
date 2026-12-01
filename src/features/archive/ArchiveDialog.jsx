import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../../animation/gsap'
import { archiveEase, reducedMotion } from './ArchivePage'

export default function ArchiveDialog({ title, origin, onDone, onEntered, onClosing, entrance, className = '', children }) {
  const dialog = useRef(null)
  const surface = useRef(null)
  const animation = useRef(null)
  const closing = useRef(false)
  function delta(rect) {
    if (!origin) return { y: 14, scale: .98 }
    return {
      x: origin.left + origin.width / 2 - rect.left - rect.width / 2,
      y: origin.top + origin.height / 2 - rect.top - rect.height / 2,
      scale: Math.max(.16, Math.min(origin.width / rect.width, origin.height / rect.height)),
    }
  }
  useLayoutEffect(() => {
    const modal = dialog.current
    modal.showModal()
    if (entrance !== false && !reducedMotion()) {
      animation.current = gsap.from(surface.current, {
        ...delta(surface.current.getBoundingClientRect()), opacity: 0, duration: .4, ease: archiveEase,
        ...entrance,
        onComplete: onEntered,
      })
    } else {
      onEntered?.()
    }
    return () => {
      animation.current?.revert()
      if (modal.open) modal.close()
    }
  }, [])
  function close() {
    if (closing.current) return
    closing.current = true
    onClosing?.()
    animation.current?.kill()
    if (reducedMotion()) return onDone()
    const panel = surface.current
    const current = panel.getBoundingClientRect()
    const width = panel.offsetWidth
    const height = panel.offsetHeight
    const resting = {
      width, height,
      left: current.left + (current.width - width) / 2 - Number(gsap.getProperty(panel, 'x')),
      top: current.top + (current.height - height) / 2 - Number(gsap.getProperty(panel, 'y')),
    }
    animation.current = gsap.to(panel, {
      ...delta(resting), opacity: 0, duration: .24, ease: 'power2.inOut', onComplete: onDone,
    })
  }
  return <dialog className={`la-dialog ${className}`} ref={dialog} aria-label={title}
    onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <section className="la-dialog-surface" ref={surface}>
      <button className="la-button la-dialog-close" type="button" onClick={close} autoFocus>关闭 ×</button>
      {children}
    </section>
  </dialog>
}
