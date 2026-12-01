import { gsap, useGSAP } from '../../animation/gsap'

let hasPlayed = false

export function useHomeMotion(scope) {
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const select = gsap.utils.selector(scope)
      const hero = select('.hero')[0]
      const header = document.querySelector('.site-header')
      if (!hasPlayed && window.scrollY < 20) {
        const timeline = gsap.timeline({
          onComplete: () => {
            hasPlayed = true
            gsap.set(select('.hero-title span'), { clearProps: 'transform,opacity' })
          },
        })
        const brush = (targets, property = '--brush-cut') =>
          [targets, { [property]: '100%' }, { [property]: '0%', duration: .38, ease: 'power2.out' }]

        timeline
          .from(header, { y: -10, opacity: 0, duration: .27 }, 0)
          .fromTo(...brush(header.querySelector('.wordmark')), .10)
          .fromTo(...brush(header.querySelector('.wordmark'), '--underline-cut'), .26)
          .fromTo(...brush(header.querySelector('.top-links .active')), .25)
          .from('.hero-title span', {
            yPercent: 23, rotation: '+=9', opacity: 0, duration: .58, stagger: .075, ease: 'back.out(1.12)',
          }, .20)
          .from('.hero-portrait', { clipPath: 'inset(0% 0% 100% 0%)', y: 28, duration: .68, ease: 'power3.out' }, .33)
          .from('.hero-orbit', { clipPath: 'inset(0 100% 0 0)', duration: .69 }, .34)
          .from('.hero-script span', { x: -18, opacity: 0, stagger: .09, duration: .4 }, .49)
          .from('.hero-decoration path, .hero-script-strokes path', { opacity: 0, stagger: .045, duration: .22 }, .54)
          .from('.hero-identity', { x: -22, opacity: 0, duration: .37 }, .65)
          .fromTo(...brush(select('.hero-name')[0]), .70)
          .from('.hero-footer', { y: 28, duration: .48, ease: 'back.out(1.32)' }, .79)
      }

      gsap.timeline({
        scrollTrigger: {
          trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
        },
      })
        .to('.hero-title', { yPercent: -12, ease: 'none' }, 0)
        .to('.hero-portrait', { yPercent: 8, ease: 'none' }, 0)
        .to('.hero-orbit', { xPercent: 6, yPercent: -5, ease: 'none' }, 0)
        .to('.hero-decoration', { xPercent: -4, yPercent: 7, ease: 'none' }, 0)
        

      media.add('(hover: hover) and (pointer: fine)', () => {
        const layers = [
          [select('.hero-title')[0], 9],
          [select('.hero-portrait')[0], 4],
          [select('.hero-decoration')[0], 13],
          [select('.hero-script-layer')[0], 11],
        ].map(([node, amplitude]) => ({
          move: gsap.quickTo(node, 'x', { duration: .48, ease: 'power3.out' }), amplitude,
        }))
        const move = (event) => {
          if (event.pointerType !== 'mouse') return
          const axis = event.clientX / window.innerWidth * 2 - 1
          layers.forEach(({ move, amplitude }) => move(axis * amplitude))
        }
        const reset = () => layers.forEach(({ move }) => move(0))
        hero.addEventListener('pointermove', move)
        hero.addEventListener('pointerleave', reset)
        return () => {
          hero.removeEventListener('pointermove', move)
          hero.removeEventListener('pointerleave', reset)
        }
      })
    })
    return () => media.revert()
  }, { scope })
}


