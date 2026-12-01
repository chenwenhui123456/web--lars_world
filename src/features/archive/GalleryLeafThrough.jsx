import { useEffect, useRef } from 'react'
import { LeafThrough } from 'leafthrough'

export default function GalleryLeafThrough({ className, instanceRef, ...options }) {
  const host = useRef(null)
  const latest = useRef(options)
  latest.current = options

  useEffect(() => {
    // Wait until the host has settled. StrictMode can cancel the probe before it creates WebGL.
    const start = requestAnimationFrame(() => {
      instanceRef.current = new LeafThrough(host.current, latest.current)
    })
    return () => {
      cancelAnimationFrame(start)
      instanceRef.current?.dispose()
      instanceRef.current = null
    }
  }, [instanceRef])

  useEffect(() => {
    instanceRef.current?.setOptions(options)
  })

  return <div ref={host} className={className} />
}
