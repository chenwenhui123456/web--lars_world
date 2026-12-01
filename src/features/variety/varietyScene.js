import * as THREE from 'three'
import { gsap } from '../../animation/gsap'
import { posters } from './varietyData'

const aspect = .84
const columns = 14
const slots = 49
const step = .36
const endBoard = { title: '敬请期待', accent: '#3b4e9f', endBoard: true }
const paper = '#f9eee4'
const ink = '#211b34'
const fogNear = 11
const fogFar = 35
const row = columns + 1
const perimeter = [...Array.from({ length: row }, (_, i) => i), 2 * row - 1,
  ...Array.from({ length: row }, (_, i) => 3 * row - 1 - i), row]
const edgeIndices = perimeter.flatMap((_, i) => {
  const a = 2 * i
  const b = 2 * ((i + 1) % perimeter.length)
  return [a, b, a + 1, b, b + 1, a + 1]
})

// The near sweep stays broad while its height, banking and distant returns vary with travel.
function ribbonPoint(t, travel, edge, out) {
  const radius = 10 + 1.45 * Math.sin(t * .69 + travel * .25)
  const bank = .18 * Math.sin(t * .94 + travel * .44) + .10 * Math.sin(t * 1.7)
  const halfHeight = 2.13 + .15 * Math.sin(t * 1.1 + travel * .37)
  const r = radius + edge * halfHeight * Math.sin(bank)
  return out.set(
    r * Math.sin(t) + 1.85 * Math.sin(t * .46 + travel * .23),
    -2.7 * t - .48 * (1 - Math.cos(t * .52)) + .57 * Math.sin(t * .82 + travel * .37) + edge * halfHeight * Math.cos(bank),
    r * Math.cos(t) + 1.55 * Math.sin(t * .56 + travel * .31),
  )
}

function posterTexture(poster, refresh) {
  const canvas = document.createElement('canvas')
  canvas.width = 576
  canvas.height = 686
  const ctx = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const { width, height } = canvas
  const { title, season, year, accent, src } = poster

  // Draw the usable fallback first. A failed image request leaves it intact.
  const backdrop = ctx.createLinearGradient(0, 0, width, height)
  backdrop.addColorStop(0, poster.endBoard ? '#b29d98' : accent)
  backdrop.addColorStop(1, poster.endBoard ? '#52465a' : '#211b34')
  ctx.fillStyle = backdrop
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#fff1d8'
  ctx.font = 'bold 23px "Microsoft YaHei", sans-serif'
  ctx.fillText('综艺档案', 50, 84)
  ctx.fillRect(50, 117, 45, 3)

  ctx.font = '900 81px "Microsoft YaHei", sans-serif'
  const lines = ['']
  for (const character of title) {
    const last = lines.length - 1
    const line = lines[last] + character
    if (ctx.measureText(line).width > width - 100) lines.push(character)
    else lines[last] = line
  }
  lines.forEach((line, i) => ctx.fillText(line, 46, 283 + i * 94))
  ctx.fillStyle = '#ffdacb'
  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif'
  ctx.fillText([season, year].filter(Boolean).join('  /  '), 50, 547)
  ctx.font = '20px "Microsoft YaHei", sans-serif'
  ctx.fillText(poster.endBoard ? '更多作品待收录' : '海报待补', 50, 629)
  texture.needsUpdate = true

  let photo
  if (src) {
    photo = new Image()
    photo.onload = () => {
      const scale = Math.min(width / photo.naturalWidth, height / photo.naturalHeight)
      const w = photo.naturalWidth * scale
      const h = photo.naturalHeight * scale
      ctx.fillStyle = '#d2c4b9'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(photo, (width - w) / 2, (height - h) / 2, w, h)
      texture.needsUpdate = true
      refresh()
    }
    photo.src = src
  }
  return {
    texture,
    dispose() {
      if (photo) photo.onload = null
      texture.dispose()
    },
  }
}

function readableBack(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    '#ifdef USE_MAP\nvec4 posterColor = texture2D(map, gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y));\ndiffuseColor *= posterColor;\n#endif',
  )
}

export function mountRibbon(host, { position, onSelect, onUnavailable, onFocus }) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    onUnavailable()
    return
  }
  host.append(renderer.domElement)
  renderer.domElement.setAttribute('aria-hidden', 'true')

  const scene = new THREE.Scene()
  const light = new THREE.Color(paper)
  const background = light.clone()
  const white = new THREE.Color(0xffffff)
  scene.fog = new THREE.Fog(paper, fogNear, fogFar)
  const camera = new THREE.PerspectiveCamera(43, 1, .12, 74)
  const group = new THREE.Group()
  scene.add(group)

  let dirty = true
  const items = [...posters, endBoard]
  const last = items.length - 1
  const assets = items.map(poster => posterTexture(poster, () => { dirty = true }))
  const materials = assets.map(({ texture }) => {
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
    material.onBeforeCompile = readableBack
    return material
  })
  const gallery = Array.from({ length: Math.min(items.length, slots) }, () => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, columns, 2), materials[0])
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(perimeter.length * 6, 3))
    const lightEdge = new THREE.Color('#e5d8cd').toArray()
    const darkEdge = new THREE.Color('#aa9b91').toArray()
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(perimeter.flatMap(() => [...lightEdge, ...darkEdge]), 3))
    geometry.setIndex(edgeIndices)
    const edge = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))
    mesh.add(edge)
    mesh.userData.edge = edge
    group.add(mesh)
    mesh.userData.pose = { position: new THREE.Vector3(), rotation: new THREE.Quaternion(), lift: 0, liftTarget: 0 }
    return mesh
  })

  const point = new THREE.Vector3()
  const before = new THREE.Vector3()
  const after = new THREE.Vector3()
  const tangent = new THREE.Vector3()
  const up = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const basis = new THREE.Matrix4()
  const inverse = new THREE.Matrix4()
  const rotationInverse = new THREE.Quaternion()
  const viewDirection = new THREE.Vector3()
  const sourceView = new THREE.Vector3()
  const endView = new THREE.Vector3()
  const movingView = new THREE.Vector3()
  const endRotation = new THREE.Quaternion()
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
  const ray = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

  let current = Number.isFinite(position) ? THREE.MathUtils.clamp(position, 0, last) : 0
  let target = current
  let selected = null
  let timeline
  let frame
  let lastTime = performance.now()
  let lastCurrent = NaN

  let stage
  let pointerStart
  let mouse
  let hovered
  let focusIndex = -1

  function layout() {
    lastCurrent = current
    const focused = Math.round(current)
    if (focused !== focusIndex) {
      focusIndex = focused
      onFocus?.({ index: focused, title: items[focused].title, count: last })
    }
    const first = THREE.MathUtils.clamp(focused - Math.floor(gallery.length / 2), 0, items.length - gallery.length)
    const travel = current * step
    for (let i = 0; i < gallery.length; i++) {
      const mesh = gallery[i]
      const index = first + i
      const t = (index - current) * step

      if (mesh.userData.posterIndex !== index) {
        if (hovered === mesh) hovered = null
        const pose = mesh.userData.pose
        gsap.killTweensOf(pose)
        pose.lift = pose.liftTarget = 0
        mesh.userData.posterIndex = index
      }

      const left = t - step * .46
      const right = t + step * .46
      ribbonPoint(t, travel, 0, mesh.position)
      ribbonPoint(left, travel, 0, before)
      ribbonPoint(right, travel, 0, after)
      tangent.subVectors(after, before).normalize()
      ribbonPoint(t, travel, 1, up).sub(mesh.position).normalize()
      normal.crossVectors(tangent, up).normalize()
      up.crossVectors(normal, tangent)
      mesh.quaternion.setFromRotationMatrix(basis.makeBasis(tangent, up, normal))
      rotationInverse.copy(mesh.quaternion).invert()

      const { position: vertices, uv } = mesh.geometry.attributes
      for (let vertex = 0; vertex < vertices.count; vertex++) {
        const sample = THREE.MathUtils.lerp(left, right, uv.getX(vertex))
        ribbonPoint(sample, travel, 2 * uv.getY(vertex) - 1, point)
          .sub(mesh.position).applyQuaternion(rotationInverse)
        vertices.setXYZ(vertex, point.x, point.y, point.z)
      }
      vertices.needsUpdate = true
      const edge = mesh.userData.edge.geometry
      const edgePosition = edge.attributes.position
      perimeter.forEach((vertex, i) => {
        const x = vertices.getX(vertex)
        const y = vertices.getY(vertex)
        const z = vertices.getZ(vertex)
        edgePosition.setXYZ(2 * i, x, y, z + .025)
        edgePosition.setXYZ(2 * i + 1, x, y, z - .025)
      })
      edgePosition.needsUpdate = true
      edge.computeBoundingSphere()
      mesh.geometry.computeBoundingSphere()
      mesh.material = materials[index]
      mesh.userData.pose.position.copy(mesh.position)
      mesh.userData.pose.rotation.copy(mesh.quaternion)
    }
  }

  function placeCamera() {
    const spread = 9.35 + Math.max(0, 1.18 / camera.aspect - 1) * 3.5
    const middle = ribbonPoint(0, current * step, 0, point)
    camera.position.set(middle.x * .7, .34 + middle.y * .78, middle.z + spread)
    camera.lookAt(middle.x * .76 + .14, middle.y * .85 + .38, middle.z - 9)
    camera.updateMatrixWorld()
    camera.getWorldDirection(viewDirection)
  }

  function resize() {
    stage = host.getBoundingClientRect()
    if (!stage.width || !stage.height) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(stage.width, stage.height, false)
    camera.aspect = stage.width / stage.height
    camera.updateProjectionMatrix()
    dirty = true
  }

  function drawSelection() {
    const { mesh, origin, orientation, vertices, progress, rect, back, dark, tint } = selected
    const slot = rect()
    const distance = 2.6
    const viewHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const height = Math.min(slot.height, slot.width / aspect) * viewHeight / stage.height
    endView.set(
      (slot.left + slot.width / 2 - stage.left - stage.width / 2) * viewHeight / stage.height,
      (stage.height / 2 - (slot.top + slot.height / 2 - stage.top)) * viewHeight / stage.height,
      -distance,
    )
    sourceView.copy(origin).applyMatrix4(camera.matrixWorldInverse)

    // Let the poster lift in place before turning towards the detail position.
    const pull = THREE.MathUtils.smoothstep(progress, .19, .77)
    const align = THREE.MathUtils.smoothstep(progress, .24, .98)
    const lift = THREE.MathUtils.smoothstep(progress, 0, .18)
      * (1 - THREE.MathUtils.smoothstep(progress, .23, .6))
    const depthRatio = Math.min(1, distance / Math.max(distance, -sourceView.z))
    const projectionScale = THREE.MathUtils.lerp(1, depthRatio, pull)
    movingView.copy(sourceView).multiplyScalar(projectionScale * (1 - .065 * lift))
    const posterScale = projectionScale * (1 + .052 * lift)
    movingView.lerp(endView, align)
    mesh.position.copy(movingView).applyMatrix4(camera.matrixWorld)
    endRotation.copy(camera.quaternion)
    if (back) endRotation.multiply(turn)
    mesh.quaternion.copy(orientation).slerp(endRotation, align)

    const { position: shape, uv } = mesh.geometry.attributes
    for (let i = 0; i < shape.count; i++) {
      const x = (uv.getX(i) - .5) * height * aspect
      const y = (uv.getY(i) - .5) * height
      shape.setXYZ(i,
        THREE.MathUtils.lerp(vertices[i * 3] * posterScale, x, align),
        THREE.MathUtils.lerp(vertices[i * 3 + 1] * posterScale, y, align),
        vertices[i * 3 + 2] * posterScale * (1 - align),
      )
    }
    shape.needsUpdate = true
    mesh.geometry.computeBoundingSphere()
    const retreat = 1 - (1 - progress) ** 1.7
    const themeMix = THREE.MathUtils.smoothstep(progress, .08, 1)
    group.position.copy(viewDirection).multiplyScalar(4.1 * retreat)
    background.copy(light).lerp(dark, themeMix)
    host.style.backgroundColor = '#' + background.getHexString()
    host.style.setProperty('--focus-glow-opacity', themeMix)
    scene.fog.color.copy(background)
    scene.fog.near = THREE.MathUtils.lerp(fogNear, 2.5, retreat)
    scene.fog.far = THREE.MathUtils.lerp(fogFar, 22, retreat)
    materials.forEach(material => material.color.copy(white).lerp(tint, retreat))
  }

  function hover(next) {
    if (hovered === next) return
    const previous = hovered
    hovered = next
    for (const mesh of [previous, next]) {
      if (!mesh) continue
      const pose = mesh.userData.pose
      pose.liftTarget = mesh === next ? 1 : 0
      gsap.to(pose, {
        lift: pose.liftTarget, duration: reduced.matches ? 0 : .21,
        ease: 'power2.out', overwrite: true, onUpdate: () => { dirty = true },
      })
    }
    host.style.cursor = next ? 'pointer' : ''
    dirty = true
  }

  function placePosters() {
    for (const mesh of gallery) {

      const { position, rotation, lift } = mesh.userData.pose
      mesh.position.copy(position)
      point.subVectors(camera.position, position).normalize()
      mesh.position.addScaledVector(point, lift * .26)
      mesh.quaternion.copy(rotation).slerp(camera.quaternion, lift * .22)
      mesh.scale.setScalar(1 + lift * .13)
      mesh.renderOrder = mesh === hovered ? 3 : lift > .01 ? 2 : 0
      mesh.material.depthTest = mesh.renderOrder === 0
      const edge = mesh.userData.edge
      edge.renderOrder = mesh.renderOrder + (mesh.renderOrder ? .1 : 0)
      edge.material.depthTest = mesh.material.depthTest
      mesh.updateMatrixWorld()
    }
  }

  function tick(time) {
    const dt = Math.min((time - lastTime) / 1000, .05)
    lastTime = time
    if (!selected) {
      current = reduced.matches || Math.abs(current - target) < .0001
        ? target : THREE.MathUtils.damp(current, target, 9, dt)
    }
    if (current !== lastCurrent) {
      layout()
      dirty = true
    }
    if (dirty && stage.width && stage.height) {
      placeCamera()
      if (selected?.rect) drawSelection()
      if (!selected) {
        placePosters()
        if (mouse && !pointerStart && Math.abs(current - target) < .015) hover(hit(mouse.x, mouse.y)?.object)
        else if (hovered) hover(null)
      }
      renderer.render(scene, camera)
      dirty = false
    }
    frame = requestAnimationFrame(tick)
  }

  function advance(delta) {
    if (!selected) target = THREE.MathUtils.clamp(target + delta, 0, last)
  }

  function wheel(event) {
    if (event.ctrlKey) return
    event.preventDefault()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? host.clientHeight : 1
    const movement = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    advance(THREE.MathUtils.clamp(movement * unit, -320, 320) * .0046)
  }

  function hit(x, y, focusedMesh) {
    const rect = host.getBoundingClientRect()
    if (!rect.width || !rect.height || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return
    pointer.set(2 * (x - rect.left) / rect.width - 1, 1 - 2 * (y - rect.top) / rect.height)
    ray.setFromCamera(pointer, camera)
    const meshes = focusedMesh ? [focusedMesh] : gallery.filter(mesh => mesh.visible)
    const hits = ray.intersectObjects(meshes, false).filter(intersection => (
      intersection.distance >= camera.near && intersection.distance <= camera.far
    ))
    const first = hits.find(item => item.object === hovered) ?? hits[0]
    return first?.object.userData.posterIndex === last ? null : first
  }

  function select(intersection) {
    if (selected || !intersection) return
    const mesh = intersection.object
    const poster = posters[mesh.userData.posterIndex]
    if (!poster) return
    mouse = null
    hover(null)
    const dark = new THREE.Color(poster.theme.background)
    const tint = new THREE.Color(poster.theme.glow).lerp(white, .36)
    host.style.setProperty('--focus-glow', poster.theme.glow)
    inverse.copy(mesh.matrixWorld).invert()
    point.copy(ray.ray.direction).transformDirection(inverse)
    const back = intersection.face.normal.dot(point) > 0
    const material = mesh.material.clone()
    material.depthTest = true
    // Keep the same per-pixel haze on the first frame, then clear it as the poster moves forward.
    const focusProgress = { value: 0 }
    const paperInOutputSpace = { value: light.clone().convertLinearToSRGB() }
    material.onBeforeCompile = shader => {
      readableBack(shader)
      shader.uniforms.uFocusProgress = focusProgress
      shader.uniforms.uFocusPaper = paperInOutputSpace
      shader.fragmentShader = 'uniform float uFocusProgress;\nuniform vec3 uFocusPaper;\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `float haze = smoothstep(${fogNear.toFixed(1)}, ${fogFar.toFixed(1)}, vFogDepth);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uFocusPaper, haze * (1.0 - uFocusProgress));`,
      )
    }
    material.customProgramCacheKey = () => 'variety-focused-poster'

    const entry = {
      mesh, material, back, dark, tint, progress: 0, rect: null,
      origin: mesh.position.clone(),
      orientation: mesh.quaternion.clone(),
      vertices: mesh.geometry.attributes.position.array.slice(),
    }
    const tweenTime = reduced.matches ? 0 : 1
    selected = entry

    function capture() {
      entry.origin.copy(mesh.position)
      entry.orientation.copy(mesh.quaternion)
      entry.vertices.set(mesh.geometry.attributes.position.array)
      for (let i = 0; i < entry.vertices.length; i++) entry.vertices[i] *= mesh.scale.x
      mesh.scale.setScalar(1)
      mesh.renderOrder = 4
      mesh.userData.edge.visible = false
      scene.add(mesh)
      mesh.material = material
      entry.rect = entry.slot
      dirty = true
    }

    function restore(done) {
      group.position.set(0, 0, 0)
      group.add(mesh)
      host.style.backgroundColor = ''
      host.style.removeProperty('--focus-glow-opacity')
      scene.fog.color.copy(light)
      scene.fog.near = fogNear
      scene.fog.far = fogFar
      materials.forEach(item => item.color.copy(white))
      const pose = mesh.userData.pose
      gsap.killTweensOf(pose)
      pose.lift = pose.liftTarget = 0
      mesh.renderOrder = 0
      mesh.userData.edge.visible = true
      material.dispose()
      selected = null
      target = current
      layout()
      dirty = true
      done()
    }

    function updateFocus() {
      focusProgress.value = entry.progress
      dirty = true
    }

    onSelect(poster, {
      open(rect, info, done) {
        entry.slot = rect
        timeline = gsap.timeline({ onComplete: done })
        capture()
        timeline.to(entry, {
          progress: 1, duration: 1.06 * tweenTime, ease: 'power1.inOut',
          onUpdate: updateFocus,
        })
        timeline.to(info, { opacity: 1, y: 0, stagger: .074 * tweenTime, duration: .37 * tweenTime, ease: 'power2.out' },
          .7 * tweenTime)
      },
      close(info, done) {
        timeline?.kill()
        timeline = gsap.timeline({ onComplete: () => restore(done) })
        timeline.to([...info].reverse(), { opacity: 0, y: 7, stagger: .027 * tweenTime, duration: .14 * tweenTime })
        if (entry.rect) timeline.to(entry, {
          progress: 0, duration: .81 * tweenTime * Math.max(.36, entry.progress), ease: 'sine.inOut',
          onUpdate: updateFocus,
        })
      },
    })
  }

  function pointerdown(event) {
    if (!selected && event.isPrimary && event.button === 0) {
      if (event.pointerType !== 'mouse') {
        mouse = null
        hover(null)
      }
      pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId, target, dragged: false }
    }
  }
  function pointermove(event) {
    if (selected || !event.isPrimary) return
    if (event.pointerType === 'mouse') mouse = { x: event.clientX, y: event.clientY }
    const dx = pointerStart ? pointerStart.x - event.clientX : 0
    const dy = pointerStart ? pointerStart.y - event.clientY : 0
    if (pointerStart && (pointerStart.dragged || Math.hypot(dx, dy) >= 7)) {
      if (!pointerStart.dragged) {
        pointerStart.dragged = true
        pointerStart.horizontal = Math.abs(dx) > Math.abs(dy)
        host.setPointerCapture(event.pointerId)
        hover(null)
      }
      const intended = pointerStart.target + (pointerStart.horizontal ? dx : dy) * .011
      advance(intended - target)
      return
    }
    if (event.pointerType === 'mouse' && !pointerStart && Math.abs(current - target) < .015) hover(hit(event.clientX, event.clientY)?.object)
  }
  function pointerup(event) {
    if (pointerStart?.id !== event.pointerId) return
    if (!pointerStart.dragged && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) < 7) {
      const intersection = hit(event.clientX, event.clientY)
      const index = intersection?.object.userData.posterIndex
      if (event.pointerType === 'touch' && index !== undefined && Math.abs(index - current) > .5) target = index
      else select(intersection)
    }
    pointerStart = null
  }
  function cancelPointer() {
    pointerStart = null
    mouse = null
    hover(null)
  }
  function pointerleave() {
    mouse = null
    hover(null)
    // Captured drags can finish outside the stage.
    if (!pointerStart?.dragged) pointerStart = null
  }
  function lostCapture(event) {
    // Touch initially captures to the canvas, then hands that capture to the host.
    if (event.target === host) cancelPointer()
  }
  function keydown(event) {
    if (selected) return
    if (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(event.key)) {
      event.preventDefault()
      advance(event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1)
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      target = event.key === 'Home' ? 0 : last
    } else if (event.key === 'Enter' && !event.repeat) {
      if (focusIndex === last) return
      const mesh = gallery.find(item => item.visible && item.userData.posterIndex === focusIndex)
      if (!mesh) return
      const rect = host.getBoundingClientRect()
      point.copy(mesh.position).project(camera)
      select(hit(rect.left + (point.x + 1) * rect.width / 2, rect.top + (1 - point.y) * rect.height / 2, mesh))
    }
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  host.addEventListener('wheel', wheel, { passive: false })
  const listeners = { pointerdown, pointermove, pointerup, pointercancel: cancelPointer, pointerleave, lostpointercapture: lostCapture, keydown }
  Object.entries(listeners).forEach(([type, fn]) => host.addEventListener(type, fn))
  frame = requestAnimationFrame(tick)

  return {
    get position() { return current },
    dispose() {
      timeline?.kill()
      cancelAnimationFrame(frame)
      observer.disconnect()
      host.removeEventListener('wheel', wheel)
      Object.entries(listeners).forEach(([type, fn]) => host.removeEventListener(type, fn))
      selected?.material.dispose()
      gallery.forEach(mesh => {
        gsap.killTweensOf(mesh.userData.pose)
        mesh.geometry.dispose()
        mesh.userData.edge.geometry.dispose()
        mesh.userData.edge.material.dispose()
      })
      materials.forEach(material => material.dispose())
      assets.forEach(asset => asset.dispose())
      host.style.removeProperty('background-color')
      host.style.removeProperty('--focus-glow')
      host.style.removeProperty('--focus-glow-opacity')
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
