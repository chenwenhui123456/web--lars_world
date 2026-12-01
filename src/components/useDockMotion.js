import { useRef } from 'react'
import { gsap, useGSAP } from '../animation/gsap'

export function useDockMotion() {
  const dock = useRef(null)

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const nav = dock.current
      const entries = [...nav.querySelectorAll('.dock-link')].map(link => ({
        link,
        tile: link.querySelector('.dock-tile-motion'),
      }))
      for (const entry of entries) {
        entry.scaleX = gsap.quickTo(entry.tile, 'scaleX', { duration: 0.28, ease: 'power3.out' })
        entry.scaleY = gsap.quickTo(entry.tile, 'scaleY', { duration: 0.28, ease: 'power3.out' })
        entry.y = gsap.quickTo(entry.tile, 'y', { duration: 0.28, ease: 'power3.out' })
      }

      const handleMove = (event) => {
        if (event.pointerType !== 'mouse') return
        const centres = entries.map(({ link }) => {
          const bounds = link.getBoundingClientRect()
          return bounds.left + bounds.width / 2
        })
        const radius = (centres[1] - centres[0]) * 1.65

        entries.forEach(({ scaleX, scaleY, y }, index) => {
          const distance = Math.min(1, Math.abs(event.clientX - centres[index]) / radius)
          const weight = (1 + Math.cos(Math.PI * distance)) / 2
          scaleX(1 + 0.28 * weight)
          scaleY(1 + 0.28 * weight)
          y(-16 * weight)
        })
      }

      const tiles = entries.map(({ tile }) => tile)
      let spring
      const stopSpring = () => spring?.kill()
      const springBack = () => {
        for (const { scaleX, scaleY, y } of entries) {
          scaleX.tween.pause()
          scaleY.tween.pause()
          y.tween.pause()
        }
        stopSpring()
        spring = gsap.to(tiles, { scale: 1, y: 0, duration: 0.58, ease: 'elastic.out(1, 0.55)' })
      }

      nav.addEventListener('pointerenter', stopSpring)
      nav.addEventListener('pointermove', handleMove)
      nav.addEventListener('pointerleave', springBack)
      return () => {
        nav.removeEventListener('pointerenter', stopSpring)
        nav.removeEventListener('pointermove', handleMove)
        nav.removeEventListener('pointerleave', springBack)
        stopSpring()

      }
    })
    return () => media.revert()
  }, { scope: dock })

  return dock
}



