import { useLayoutEffect, useRef } from 'react'
import { reducedMotion } from './ArchivePage'
import { GalleryBook } from './GalleryBook'

export default function GalleryOpeningCover({ album, origin, prepared, openingLayer, onStaged, onLanded }) {
  const cover = useRef(null)
  const lifted = useRef(null)

  useLayoutEffect(() => {
    let animation
    // The dialog is in the top layer and has its final layout by this frame.
    const start = requestAnimationFrame(() => {
      const node = cover.current
      if (reducedMotion() || !node.animate) {
        onStaged(true)
        return
      }
      const target = node.getBoundingClientRect()
      const x = origin.left + (origin.width - target.width) / 2 - target.left
      const y = origin.top + (origin.height - target.height) / 2 - target.top
      const scale = Math.min(origin.width / target.width, origin.height / target.height)
      const shelf = `translate(${x}px, ${y}px) scale(${scale}) rotate(-4deg)`
      lifted.current = `translate(${x}px, ${y - 18}px) scale(${scale * 1.07}) rotate(-4deg)`
      node.style.transform = lifted.current
      animation = node.animate([{ transform: shelf }, { transform: lifted.current }], {
        duration: 105, easing: 'ease-out',
      })
      animation.onfinish = () => onStaged(true)
    })
    return () => {
      cancelAnimationFrame(start)
      animation?.cancel()
    }
  }, [origin, onStaged])

  useLayoutEffect(() => {
    if (!prepared) return
    const node = cover.current
    if (!lifted.current || reducedMotion()) {
      let nextFrame
      const readyFrame = requestAnimationFrame(() => {
        nextFrame = requestAnimationFrame(() => onLanded(true))
      })
      return () => {
        cancelAnimationFrame(readyFrame)
        cancelAnimationFrame(nextFrame)
      }
    }

    const layer = openingLayer.current
    const stage = layer.querySelector('.la-reader-stage')
    let secondFrame
    let motion
    let incoming
    let outgoing
    // Allow the engine's ready frame to reach the browser before exposing it.
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        const left = node.offsetLeft
        const width = node.offsetWidth
        const top = node.offsetTop
        const height = node.offsetHeight
        const edge = 48 // Include the cover's spine, bevel and shadow in the sweep.
        const wipe = { duration: 102, delay: 24, fill: 'both', easing: 'linear' }
        const stageBottom = stage.offsetTop + stage.offsetHeight
        const clipStage = boundary => `inset(-100vh -100vw ${stageBottom - boundary}px -100vw)`
        const clipCover = boundary => `inset(${boundary - top}px -100vw -100vh -100vw)`
        const start = top - edge
        const end = top + height + edge

        layer.style.transformOrigin = `${left + width / 2}px ${top + height / 2}px`
        node.style.removeProperty('transform')
        // Move both layers in the same coordinate space. A single boundary divides the two images.
        motion = layer.animate([
          { transform: lifted.current },
          { transform: 'translate(0, 0) scale(1) rotate(0)' },
        ], { duration: 390, easing: 'cubic-bezier(.4,.45,.3,1)' })
        incoming = stage.animate([{ clipPath: clipStage(start) }, { clipPath: clipStage(end) }], wipe)
        outgoing = node.animate([{ clipPath: clipCover(start) }, { clipPath: clipCover(end) }], wipe)
        layer.dataset.galleryFlying = ''
        incoming.onfinish = () => {
          node.style.visibility = 'hidden'
          incoming.cancel()
          outgoing.cancel()
        }
        motion.onfinish = () => onLanded(true)
      })
    })
    return () => {
      cancelAnimationFrame(firstFrame)
      cancelAnimationFrame(secondFrame)
      motion?.cancel()
      incoming?.cancel()
      outgoing?.cancel()
      layer.style.removeProperty('transform-origin')
      delete layer.dataset.galleryFlying
    }
  }, [prepared, openingLayer, onLanded])

  return <div ref={cover} className="la-reader-flight" aria-hidden="true"><GalleryBook album={album} /></div>
}
