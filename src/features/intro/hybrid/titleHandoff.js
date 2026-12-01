import { gsap } from 'gsap'

export function runTitle(root, stage, done) {
  const home = document.querySelector('.hero')
  const title = home?.querySelector('.hero-title')
  const view = root.querySelector('.hybrid-title')
  const letters = [...(title?.children ?? [])]
  const portrait = home?.querySelector('.hero-portrait')
  const header = document.querySelector('.site-header')
  const dock = home?.querySelector('.hero-footer')
  const background = getComputedStyle(document.body).backgroundColor
  const orange = title ? getComputedStyle(title).color : '#fb5608'
  const sheet = root.querySelector('.hybrid-match')
  const canvas = root.querySelector('.hybrid-3d')
  const proxy = { t: 0 }
  const originals = new Map()
  const remember = (o, properties) => {
    if (!o) return
    originals.set(o, properties.map(p => [p, o.style.getPropertyValue(p), o.style.getPropertyPriority(p)]))
  }
  remember(title, ['visibility']);remember(portrait, ['clip-path']);remember(header, ['opacity', 'translate']);remember(dock, ['opacity','translate'])
  const backdrop = root.querySelector('.hybrid-background')
  const fallback = root.querySelector('.hybrid-type-fallback')
  let clones = []
  const timeline = gsap.timeline({ paused: true, onComplete: done })
  timeline.set(view, { visibility: 'visible' }, 0)
  if (!stage) timeline.set(fallback, { visibility: 'visible' }, 0)
  timeline.fromTo('.hybrid-incoming', { yPercent: 0 }, { yPercent: -107, duration: .48, ease: 'power3.out' }, 0)
  timeline.fromTo('.hybrid-spark', { scale: .15, x: -165, y: 95, rotation: -100 }, { scale: 1, x: 0, y: 0, rotation: 0, duration: .71, stagger: .09, ease: 'back.out(2)' }, .28)
  timeline.fromTo('.hybrid-under', { xPercent: -115, yPercent: 35 }, { xPercent: 0, yPercent: 0, duration: .75, ease: 'power3.out' }, .11)
  timeline.fromTo('.hybrid-over', { xPercent: 115, yPercent: 50 }, { xPercent: 0, yPercent: 0, duration: .78, ease: 'power3.out' }, .32)
  timeline.fromTo('.hybrid-cn', { autoAlpha: 0, xPercent: 58, yPercent: 110 }, { autoAlpha: 1, xPercent: 0, yPercent: 0, duration: .39, ease: 'power4.out' }, .44)
  timeline.fromTo('.hybrid-cn span', { yPercent: 125, scaleY: .45, skewX: -22 }, { yPercent: 0, scaleY: 1, skewX: 0, duration: .49, stagger: .056, ease: 'back.out(2)' }, .5)
  timeline.to('.hybrid-cn', { xPercent: 96, yPercent: 26, autoAlpha: 0, duration: .32, ease: 'power2.in' }, 1.54)
  timeline.to(['.hybrid-under','.hybrid-over','.hybrid-spark'], { xPercent: -110, autoAlpha: 0, duration: .44, ease: 'power3.in' }, 1.55)
  timeline.to(backdrop, { backgroundColor: background, duration: .55 }, 1.60)
  timeline.to(proxy, { t: 2.08, duration: 2.08, ease: 'none', onUpdate: () => stage?.draw(proxy.t, orange) }, 0)
  timeline.call(() => {
    if (title) title.style.visibility = 'hidden'
    if (portrait) portrait.style.clipPath = 'inset(100% 0 0 0)'
    if (header) { header.style.opacity = '0'; header.style.translate = '0 -22px' }
    if (dock) { dock.style.opacity = '0'; dock.style.translate = '0 36px' }
    const from = stage?.bounds()
    clones = letters.map((letter, i) => {
      const el = document.createElement('span')
      const style = getComputedStyle(letter)
      const origin = title.getBoundingClientRect()
      el.textContent = letter.textContent
      Object.assign(el.style, {
        left: `${origin.x + letter.offsetLeft}px`, top: `${origin.y + letter.offsetTop}px`,
        fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
        lineHeight: style.lineHeight, webkitTextStroke: style.webkitTextStroke,
        transform: style.transform, transformOrigin: style.transformOrigin, color: orange
      })
      sheet.append(el)
      const to = el.getBoundingClientRect(), f = from?.[i]
      if (f && to.width && to.height) gsap.set(el, { x: f.x - to.x, y: f.y - to.y, scaleX: f.width / to.width, scaleY: f.height / to.height, transformOrigin: '0 0' })
      return { el, transform: style.transform, transformOrigin: style.transformOrigin }
    })
    clones.forEach(({ el, transform, transformOrigin }) => timeline.to(el, { transform, transformOrigin, duration: .37, ease: 'power3.inOut' }, 2.07))
  }, [], 2.06)
  timeline.set(sheet, { visibility: 'visible' }, 2.065)
  timeline.set([canvas,fallback], { visibility: 'hidden' }, 2.07)
  timeline.to(backdrop, { clipPath: 'inset(0 0 100% 0)', duration: .49, ease: 'power3.inOut' }, 2.27)
  timeline.call(() => { if (title) title.style.visibility = 'visible'; sheet.style.visibility = 'hidden' }, [], 2.48)
  if (portrait) timeline.to(portrait, { clipPath: 'inset(0% 0 0 0)', duration: .48, ease: 'power3.out' }, 2.34)
  if (header) timeline.to(header, { opacity: 1, translate: '0 0', duration: .32 }, 2.48)
  if (dock) timeline.to(dock, { opacity: 1, translate: '0 0', duration: .36 }, 2.52)
  timeline.play()
  return () => {
    timeline.kill()
    for (const [o, styles] of originals) for (const [p,v,priority] of styles) {
      if (v) o.style.setProperty(p,v,priority)
      else o.style.removeProperty(p)
    }
    sheet.replaceChildren()
  }
}
