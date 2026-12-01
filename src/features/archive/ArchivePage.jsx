import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { gsap, useGSAP } from '../../animation/gsap'
import './archive.css'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const archiveEase = 'power2.out'

export function ArchivePage({ kind, title, label, children }) {
  const root = useRef(null)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    let exit
    function follow(event) {
      if (reducedMotion() || event.defaultPrevented || event.button !== 0
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target.closest?.('a[href]')
      if (!link || link.target || link.hasAttribute('download') || link.hasAttribute('data-concert-travel')) return
      if (!root.current.contains(link) && !link.closest('.site-header')) return
      const url = new URL(link.href)
      if (url.origin !== window.location.origin || url.pathname === pathname) return
      event.preventDefault()
      if (exit) return
      exit = gsap.to(root.current, {
        opacity: .64, duration: .18, ease: 'power2.in',
        onComplete: () => navigate(url.pathname + url.search + url.hash),
      })
    }
    document.addEventListener('click', follow, true)
    return () => {
      document.removeEventListener('click', follow, true)
      exit?.revert()
    }
  }, [navigate, pathname])
  useGSAP(() => {
    if (reducedMotion()) return
    const entry = root.current.querySelectorAll('[data-archive-entry]')
    const effects = {
      concerts: { scale: .97, filter: 'brightness(.8)' },
      gallery: { rotateY: -13, transformPerspective: 1100 },
      screen: { clipPath: 'inset(0 0 85% 0)' },
      community: { y: 12 },
      timeline: { x: -12 },
    }
    gsap.from(entry, { opacity: 0, ...effects[kind], stagger: .055, duration: .42, ease: archiveEase, clearProps: 'opacity,transform,filter,clipPath' })
  }, { scope: root, dependencies: [pathname], revertOnUpdate: true })
  return <main ref={root} className={`la-archive la-${kind}`}>
    <header className="la-heading" data-archive-entry>
      {label && <p className="la-kicker">{label}</p>}
      <h1>{title}</h1>
    </header>
    {children}
  </main>
}

export function useDeepScroll(ref, factor = 1) {
  useGSAP(() => {
    if (reducedMotion()) return
    const element = ref.current
    const setter = gsap.quickSetter(element, '--la-scroll')
    gsap.to({ progress: 0 }, {
      progress: factor,
      ease: 'none',
      scrollTrigger: {
        trigger: element, start: 'top 80%', end: 'bottom 20%', scrub: .45,
        onUpdate: trigger => setter(trigger.progress * factor),
      },
    })
  }, { scope: ref })
}
