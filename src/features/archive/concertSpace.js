import * as T from 'three'
import { gsap } from '../../animation/gsap'
import { createConcertDepth } from './concertDepth'

export function createConcertSpace(host) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  const canvas = renderer.domElement
  host.append(canvas)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(40, 1, .1, 100)
  const geometry = new T.PlaneGeometry(1, 1)
  const loader = new T.TextureLoader()
  const ray = new T.Raycaster()
  const point = new T.Vector2()
  const front = new T.Vector3()
  let panels = [], settings, frame = 0, time = 0, current = 0, target = 0, index = 0
  let flight, dirty = true, hovering = false
  let depthScene
  function trackPointer(event) {
    if (!depthScene || event.pointerType !== 'mouse') return
    const rect = host.getBoundingClientRect()
    depthScene.pointer(2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height)
    schedule()
  }
  function resetPointer() {
    if (!depthScene) return
    depthScene.pointer(0, 0)
    schedule()
  }
  host.addEventListener('pointermove', trackPointer)
  host.addEventListener('pointerleave', resetPointer)
  const colors = [new T.Color(), new T.Color()]
  const clamp = value => T.MathUtils.clamp(value, 0, panels.length - 1)

  function release(panel) {
    panel.version++
    panel.mesh.material.map?.dispose()
    panel.mesh.material.map = null
    panel.mesh.material.needsUpdate = true
    panel.loaded = false
  }

  function load(panel) {
    if (panel.loaded) return
    panel.loaded = true
    const version = ++panel.version
    if (!panel.item.image) return
    loader.load(panel.item.image, texture => {
      if (panel.version !== version) return texture.dispose()
      texture.colorSpace = T.SRGBColorSpace
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      panel.mesh.material.map = texture
      panel.mesh.material.color.set(0xffffff)
      panel.mesh.material.needsUpdate = true
      schedule()
    }, undefined, () => {})
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(width, height, false)
    schedule()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)

  function schedule() {
    dirty = true
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function draw(now) {
    frame = 0
    if (!settings || !dirty) return
    const dt = Math.min((now - time) / 1000, .034)
    time = now
    if (depthScene) {
      dirty = false
      if (depthScene.draw(dt, camera.aspect)) schedule()
      return
    }
    const previous = current
    current = Math.abs(target - current) < .001 ? target : T.MathUtils.damp(current, target, 8, dt)
    const speed = T.MathUtils.clamp((current - previous) * 12, -.8, .8)
    index = Math.round(current)
    settings.focus(index)
    const depth = settings.depth
    const narrow = camera.aspect < .85
    const distance = depth ? (narrow ? 9.5 : 8.8) : (narrow ? 9.4 : 8.2)
    const layerSpacing = 12
    const angleStep = panels.length < 3 ? .93 : .77
    const radius = narrow ? 4.4 : 6.5
    // Adjacent tangent planes meet at R * tan(step / 2) from their centers.
    const orbitWidth = 2 * radius * Math.tan(angleStep / 2) * .94
    camera.position.set(depth ? Math.sin(current * 2.3) * .46 + speed * .28 : 0,
      depth ? speed * -.19 : 0, depth ? distance - current * layerSpacing : distance)
    camera.updateMatrixWorld()
    for (const [i, panel] of panels.entries()) {
      const offset = i - current
      const mesh = panel.mesh
      if (Math.abs(i - index) <= 1) load(panel)
      else if (Math.abs(i - index) > 2 && panel.loaded) release(panel)
      const image = mesh.material.map?.image
      // A missing or pending image has no drawable surface.
      mesh.visible = Boolean(image) && Math.abs(offset) < 2.6
      if (!mesh.visible) continue
      if (depth) {
        const side = i % 2 ? -1 : 1
        const standoff = narrow ? .64 : 3.05
        const approach = 1 - T.MathUtils.smoothstep(camera.position.z + i * layerSpacing, 2, 6.5)
        mesh.position.set(side * (standoff + approach * (narrow ? 1.05 : 2.2) + speed * .22),
          .48 + [0, .76, -.42][i % 3] + speed * .38, -i * layerSpacing)
        mesh.rotation.set(speed * .055, side * -.08 + speed * side * .05, side * .018)
      } else {
        const angle = offset * angleStep
        mesh.position.set(Math.sin(angle) * radius, 0, (Math.cos(angle) - 1) * radius)
        mesh.rotation.set(0, angle, 0)
      }
      const emphasis = hovering && i === index ? 1.025 : 1
      const aspect = image.width / image.height
      const height = narrow ? 4.2 : depth ? 5.2 : 5.3
      const width = Math.min(height * aspect * emphasis,
        depth ? (narrow ? 3.5 : 8.1) : Math.min(narrow ? 3.7 : 7.1, orbitWidth))
      mesh.scale.set(width, width / aspect, 1)
      mesh.material.opacity = depth ? T.MathUtils.smoothstep(camera.position.z - mesh.position.z, .7, 3.8) *
        (1 - .60 * T.MathUtils.smoothstep(offset, .6, 2.6)) : 1
    }
    if (depth) {
      const base = Math.floor(current)
      colors[0].set(panels[base].item.mood)
      colors[1].set(panels[Math.min(base + 1, panels.length - 1)].item.mood)
      host.parentElement.style.setProperty('--concert-mood', '#' + colors[0].lerp(colors[1], current - base).getHexString())
    }
    if (flight) {
      const { progress, panel } = flight
      const mesh = panel.mesh
      front.set(0, 0, camera.position.z - 2.9)
      mesh.position.lerp(front, progress)
      mesh.rotation.y *= 1 - progress
      mesh.rotation.z *= 1 - progress
      mesh.scale.multiplyScalar(1 + progress * .24)
    }
    renderer.render(scene, camera)
    dirty = false
    if (current !== target) schedule()
  }

  return {
    set(next) {
      depthScene?.dispose()
      depthScene = null
      flight?.animation.kill()
      flight = null
      host.parentElement.style.removeProperty('--concert-mood')
      for (const panel of panels) {
        scene.remove(panel.mesh)
        release(panel)
        panel.mesh.material.dispose()
      }
      settings = next
      current = target = index = next.start
      hovering = false
      if (next.depth) {
        panels = []
        depthScene = createConcertDepth(renderer, next.items, next.start, next.focus, schedule)
        resize()
        return
      }
      panels = next.items.map(item => {
        const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({
          side: T.FrontSide, transparent: next.depth, depthTest: true, depthWrite: !next.depth,
        }))
        scene.add(mesh)
        return { item, mesh, version: 0, loaded: false }
      })
      resize()
    },
    move(delta) {
      if (depthScene) { depthScene.move(delta); schedule() }
      else if (!flight) { target = clamp(target + delta); schedule() }
    },
    focusNode(node) { depthScene?.focusNode(node); schedule() },
    step(delta) {
      if (depthScene) { depthScene.step(delta); schedule() }
      else if (!flight) { target = clamp(Math.round(target) + delta); schedule() }
    },
    hit(x, y) {
      const rect = host.getBoundingClientRect()
      point.set(2 * (x - rect.left) / rect.width - 1, 1 - 2 * (y - rect.top) / rect.height)
      if (depthScene) return depthScene.hit(point.x, point.y)
      ray.setFromCamera(point, camera)
      return ray.intersectObjects(panels.filter(p => p.mesh.visible && p.mesh.material.opacity > .3).map(p => p.mesh))[0]?.object === panels[index]?.mesh
    },
    hover(value) {
      if (hovering === value) return
      hovering = value
      depthScene?.hover(value)
      canvas.style.cursor = value ? 'pointer' : ''
      schedule()
    },
    open(done) {
      if (depthScene) return done()
      if (flight) return
      target = current
      const panel = panels[index]
      if (!panel?.mesh.visible) return done()
      flight = { progress: 0, panel }
      flight.animation = gsap.to(flight, { progress: 1, duration: .43, ease: 'power2.inOut', onUpdate: schedule, onComplete: done })
    },
    dispose() {
      host.removeEventListener('pointermove', trackPointer)
      host.removeEventListener('pointerleave', resetPointer)
      depthScene?.dispose()
      observer.disconnect()
      cancelAnimationFrame(frame)
      flight?.animation.kill()
      for (const panel of panels) { release(panel); panel.mesh.material.dispose() }
      geometry.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
