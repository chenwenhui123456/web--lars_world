import * as THREE from 'three'

// Adapted from Houmahani Kane's Atmospheric Depth Gallery (MIT).
// See https://github.com/houmahani/codrops-depth-gallery for Engine, Scroll,
// Gallery and Background. Units below follow the original five-unit spacing.
const gap = 2.5
const viewOffset = 4.3
const composition = [[-1.12, .3], [1.16, -.06], [-1.65, -.22], [1.55, .4], [-.9, .12], [.76, -.28]]
const { clamp, damp, smoothstep } = THREE.MathUtils

export function createConcertDepth(renderer, items, start, focus, schedule) {
  const scene = new THREE.Scene()
  // Opaque photo surfaces occlude correctly; distance changes color, not visibility through paper.
  scene.fog = new THREE.Fog('#fff5eb', 5, 22)
  const camera = new THREE.PerspectiveCamera(48, 1, .1, 100)
  const background = new THREE.Scene()
  const screenCamera = new THREE.Camera()
  const plane = new THREE.PlaneGeometry(1, 1)
  const quad = new THREE.PlaneGeometry(2, 2)
  const mood = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      paper: { value: new THREE.Color() }, warm: { value: new THREE.Color() },
      cool: { value: new THREE.Color() }, energy: { value: 0 }, depth: { value: 0 },
    },
    vertexShader: `
      varying vec2 field;
      void main() {
        field = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 field;
      uniform vec3 paper, warm, cool;
      uniform float energy, depth;
      void main() {
        float radius = .68 + .08 * depth;
        float a = 1.0 - smoothstep(0.0, radius, distance(field, vec2(.25, .68)));
        float b = 1.0 - smoothstep(0.0, radius, distance(field, vec2(.81, .26)));
        vec3 color = mix(paper, warm, a * (.68 + .09 * energy));
        color = mix(color, cool, b * .61);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  const screen = new THREE.Mesh(quad, mood)
  screen.frustumCulled = false
  background.add(screen)

  const loader = new THREE.TextureLoader()
  const textures = new Map()
  const placeholders = []
  const anchors = []
  const labels = []
  const layers = items.flatMap((item, node) => {
    anchors.push(node ? anchors[node - 1] + Math.max(1, (items[node - 1].images ?? []).length) : 0)
    const images = item.images?.length ? item.images : [item.image]
    return images.map(photo => {
      const src = typeof photo === 'string' ? photo : photo?.src
      let placeholder
      if (!src) {
        const canvas = document.createElement('canvas')
        canvas.width = 640
        canvas.height = 800
        const context = canvas.getContext('2d')
        context.fillStyle = '#fff6eb'
        context.fillRect(0, 0, 640, 800)
        context.fillStyle = '#23304d'
        context.textAlign = 'center'
        context.font = 'bold 48px sans-serif'
        context.fillText(item.title, 320, 335)
        context.font = '27px sans-serif'
        context.fillText(item.date, 320, 407)
        context.font = '23px sans-serif'
        context.fillText('官方海报待补', 320, 485)
        placeholder = new THREE.CanvasTexture(canvas)
        placeholder.colorSpace = THREE.SRGBColorSpace
        placeholders.push(placeholder)
      }
      const material = new THREE.MeshBasicMaterial({ transparent: false, depthWrite: true })
      const mesh = new THREE.Mesh(plane, material)
      const label = document.createElement('span')
      label.className = 'concert-plane-title'
      label.textContent = item.title + '站'
      label.style.color = item.lightText === false ? '#172342' : '#fff8ed'
      renderer.domElement.parentElement.append(label)
      labels.push(label)
      mesh.visible = false
      scene.add(mesh)
      return { mesh, node, src, placeholder, titlePosition: item.titlePosition ?? [0, -.37], composition: photo?.position, palette: [
        new THREE.Color(photo?.paper ?? item.paper ?? '#fff6ec'),
        new THREE.Color(photo?.mood ?? item.mood ?? '#efd8bd'),
        new THREE.Color(photo?.accent ?? item.accent ?? '#f3dde2'),
      ] }
    })
  })
  const pointer = new THREE.Vector2()
  const pointerGoal = new THREE.Vector2()
  const ray = new THREE.Raycaster()
  let current = anchors[start] * gap
  let target = current
  let velocity = 0
  let drift = 0
  let pulse = 0
  let active = -1
  let hovered = false
  let disposed = false

  function textureFor(src) {
    if (!src) return
    if (!textures.has(src)) {
      const entry = { texture: null }
      textures.set(src, entry)
      loader.load(src, texture => {
        if (disposed || textures.get(src) !== entry) return texture.dispose()
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
        entry.texture = texture
        schedule()
      }, undefined, () => {})
    }
    return textures.get(src).texture
  }

  function draw(dt, aspect) {
    const previous = current
    current = Math.abs(target - current) < .001 ? target : damp(current, target, 5, dt)
    velocity = damp(velocity, clamp((current - previous) / Math.max(dt, .001) / 10, -1, 1), 8, dt)
    drift = damp(drift, velocity, 5, dt)
    pulse = damp(pulse, Math.abs(velocity), 8, dt)
    pointer.lerp(pointerGoal, 1 - Math.exp(-5 * dt))

    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.position.z = viewOffset - current
    camera.updateMatrixWorld()
    const depth = clamp((viewOffset - camera.position.z) / gap, 0, layers.length - 1)
    const first = Math.floor(depth)
    const second = Math.min(first + 1, layers.length - 1)
    const blend = depth - first
    const node = layers[Math.round(depth)].node
    if (node !== active) {
      active = node
      focus(node)
    }

    const mobile = aspect < .85
    const needed = new Set()
    layers.forEach(({ mesh, src, placeholder, composition: position }, index) => {
      const distance = camera.position.z + index * gap
      const offset = index - depth
      const texture = Math.abs(offset) <= 3 ? textureFor(src) ?? placeholder : null
      if (src && Math.abs(offset) <= 3) needed.add(src)
      mesh.visible = Boolean(texture) && distance > .25
      labels[index].hidden = !mesh.visible
      if (mesh.material.map !== texture) {
        mesh.material.map = texture ?? null
        mesh.material.needsUpdate = true
      }
      if (!mesh.visible) return

      const [x, y] = position ?? composition[index % composition.length]
      const opacity = offset >= 0 ? 1 - .55 * smoothstep(offset, 0, 3) : 1 - smoothstep(-offset, .7, 1.6)
      const influence = opacity * smoothstep(distance, .35, 2.4)
      mesh.userData.visibility = influence
      const imageAspect = texture.image.width / texture.image.height
      const height = Math.min(mobile ? 1.85 : 2.65 * (1 + .2 * Math.min(Math.max(offset, 0), 2)), aspect * 3.9 / imageAspect)
      const naturalScale = height * (1 + pulse * influence * .03 + (hovered?.node === layers[index].node ? .014 : 0))
      const viewportHeight = renderer.domElement.clientHeight
      const worldPerPixel = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / viewportHeight
      const pixelCap = texture.image.height / Math.max(1, window.devicePixelRatio)
      const scale = Math.min(naturalScale, worldPerPixel * pixelCap)
      const lateral = Math.max(0, offset) * .5 + Math.max(0, offset - 1) * 1.5 + Math.max(0, -offset) * 1.2
      mesh.position.set((x + Math.sign(x) * lateral) * (mobile ? .38 : 1) + pointer.x * .16 * influence,
        y + pointer.y * .08 * influence + drift * .12, -index * gap)
      mesh.rotation.set(-pointer.y * pulse * influence * .045, pointer.x * pulse * influence * .045, 0)
      mesh.scale.set(scale * imageAspect, scale, 1)
      mesh.updateMatrixWorld()
      const bottom = new THREE.Vector3(...layers[index].titlePosition, 0).applyMatrix4(mesh.matrixWorld).project(camera)
      const label = labels[index]
      label.style.left = ((bottom.x + 1) * .5 * renderer.domElement.clientWidth) + 'px'
      label.style.top = ((1 - bottom.y) * .5 * viewportHeight) + 'px'
      label.style.fontSize = Math.max(12, Math.min(36, scale / (2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * viewportHeight * .075)) + 'px'
      label.style.opacity = influence
      label.hidden = influence < .15
    })
    // DOM type follows the projected plane and must respect foreground occlusion.
    layers.forEach(({ mesh }, index) => {
      if (labels[index].hidden) return
      const point = new THREE.Vector3(...layers[index].titlePosition, 0).applyMatrix4(mesh.matrixWorld).project(camera)
      ray.setFromCamera(new THREE.Vector2(point.x, point.y), camera)
      const front = ray.intersectObjects(layers.filter(layer => layer.mesh.visible && layer.mesh.userData.visibility > .2).map(layer => layer.mesh))[0]
      if (front && front.object !== mesh) labels[index].hidden = true
    })
    for (const [src, entry] of textures) {
      if (needed.has(src)) continue
      entry.texture?.dispose()
      textures.delete(src)
    }
    for (const [index, key] of ['paper', 'warm', 'cool'].entries()) {
      mood.uniforms[key].value.copy(layers[first].palette[index]).lerp(layers[second].palette[index], blend)
    }
    scene.fog.color.copy(mood.uniforms.paper.value).lerp(mood.uniforms.warm.value, .25)
    mood.uniforms.energy.value = pulse
    mood.uniforms.depth.value = depth / Math.max(1, layers.length - 1)
    renderer.render(background, screenCamera)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, camera)
    renderer.autoClear = true
    return current !== target || Math.abs(velocity) + Math.abs(drift) + pulse > .001 ||
      pointer.distanceToSquared(pointerGoal) > .000001
  }

  return {
    draw,
    focusNode(node) { target = anchors[clamp(node, 0, anchors.length - 1)] * gap },
    pointer(x, y) { pointerGoal.set(x, y) },
    move(delta) { target = clamp(target + gap * delta, 0, gap * (layers.length - 1)) },
    step(delta) {
      // Scene controls advance by show while continuous scrolling traverses every photo.
      target = anchors[clamp(active + delta, 0, anchors.length - 1)] * gap
    },
    hit(x, y) {
      ray.setFromCamera(new THREE.Vector2(x, y), camera)
      const hit = ray.intersectObjects(layers.filter(layer => layer.mesh.visible &&
        layer.mesh.userData.visibility > .2).map(layer => layer.mesh))[0]
      return hit ? layers.find(layer => layer.mesh === hit.object) : null
    },
    hover(value) { hovered = value },
    dispose() {
      disposed = true
      labels.forEach(label => label.remove())
      for (const entry of textures.values()) entry.texture?.dispose()
      placeholders.forEach(texture => texture.dispose())
      for (const { mesh } of layers) mesh.material.dispose()
      plane.dispose()
      quad.dispose()
      mood.dispose()
    },
  }
}
