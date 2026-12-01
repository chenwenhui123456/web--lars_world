import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

function material(color, options = {}) {
  return new T.MeshStandardMaterial({ color, roughness: .55, ...options })
}

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, surface)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

function box(parent, w, h, d, surface, x, y, z) {
  return mesh(parent, new T.BoxGeometry(w, h, d), surface, x, y, z)
}

function artwork(release) {
  const texture = new T.Texture()
  texture.colorSpace = T.SRGBColorSpace
  let disposed = false
  texture.addEventListener('dispose', () => { disposed = true })
  new T.ImageLoader().load(release.cover, image => {
    if (disposed) return
    texture.image = image
    if (image.height > image.width) {
      const mount = document.createElement('canvas')
      mount.width = mount.height = 768
      const context = mount.getContext('2d')
      const width = 768 * image.width / image.height
      context.fillStyle = '#fff5d8'
      context.fillRect(0, 0, 768, 768)
      context.drawImage(image, (768 - width) / 2, 0, width, 768)
      texture.image = mount
    }
    texture.needsUpdate = true
  })
  return texture
}

export function makeCase(scene, release) {
  const root = new T.Group()
  scene.add(root)
  const graphite = material('#202129')
  const spine = material('#343440', { roughness: .37, metalness: .16 })
  const hingePlastic = material('#252632', { roughness: .31, metalness: .13 })
  const clear = new T.MeshPhysicalMaterial({
    color: '#f4f5fa', roughness: .26, clearcoat: .72, clearcoatRoughness: .19,
    envMapIntensity: .56, transparent: true, opacity: .13, depthWrite: false,
  })
  const edge = new T.LineBasicMaterial({ color: '#b9b1a0', transparent: true, opacity: .59, depthWrite: false })
  box(root, 3, 2.69, .115, graphite, 0, 0, -.065)
  box(root, .21, 2.69, .15, spine, -1.39, 0, .01)
  for (const y of [-1.21, 1.21]) box(root, .23, .115, .24, hingePlastic, -1.46, y, .06)
  mesh(root, new T.RingGeometry(1.175, 1.226, 64), material('#363741'), .09, 0, .006)
  mesh(root, new T.CircleGeometry(.21, 48), spine, .09, 0, .026)

  const hinge = new T.Group()
  hinge.position.set(-1.49, 0, .135)
  root.add(hinge)
  const lid = box(hinge, 2.99, 2.7, .105, clear, 1.49, 0, .035)
  const outline = new T.LineSegments(new T.EdgesGeometry(lid.geometry), edge)
  lid.renderOrder = 5
  outline.renderOrder = 6
  lid.add(outline)
  const rim = material('#ededed', { transparent: true, opacity: .48, depthWrite: false, roughness: .22, envMapIntensity: .65 })
  for (const y of [-1.34, 1.34]) box(hinge, 2.96, .024, .094, rim, 1.49, y, .032).renderOrder = 6
  box(hinge, .025, 2.66, .10, rim, 2.97, 0, .032).renderOrder = 6
  const front = new T.MeshBasicMaterial({ map: artwork(release) })
  mesh(hinge, new T.PlaneGeometry(2.73, 2.55), front, 1.60, 0, .051)
  const inside = material('#d0c4b2')
  const back = mesh(hinge, new T.PlaneGeometry(2.73, 2.55), inside, 1.60, 0, -.008)
  back.rotation.y = Math.PI
  const rule = material('#b1a696')
  for (let i = 0; i < 10; i++) box(hinge, 1.02 - (i % 3) * .08, .016, .002, rule, 1.63, .6 - i * .105, -.013)

  const disc = new T.Group()
  disc.position.set(.09, 0, .055)
  root.add(disc)
  const ring = new T.RingGeometry(.17, 1.105, 80)
  mesh(disc, ring, material('#ffffff', { map: front.map, metalness: .23, roughness: .39, envMapIntensity: .46 }))
  const underside = mesh(disc, ring, material('#b8bfd3', { metalness: .58, roughness: .31 }), 0, 0, -.023)
  underside.rotation.y = Math.PI
  const hub = material('#d7e1e7', { metalness: .22, roughness: .28, transparent: true, opacity: .52, depthWrite: false })
  mesh(disc, new T.RingGeometry(.17, .26, 64), hub, 0, 0, .008).renderOrder = 3
  // Thin outer data band with angle-dependent iridescence, clear of the printed label.
  const band = new T.MeshPhysicalMaterial({
    color: '#dce0eb', metalness: .78, roughness: .32, envMapIntensity: .6,
    iridescence: .63, iridescenceIOR: 1.37, iridescenceThicknessRange: [185, 305],
  })
  mesh(disc, new T.RingGeometry(1.064, 1.107, 80), band, 0, 0, .009)
  const edgeBand = new T.CylinderGeometry(1.107, 1.107, .024, 80, 1, true)
  mesh(disc, edgeBand, band, 0, 0, -.012).rotation.x = Math.PI / 2
  return { root, hinge, disc, release }
}

export function makeDeck(scene) {
  const deck = new T.Group()
  scene.add(deck)
  const body = material('#25202b', { roughness: .34, metalness: .42 })
  const trim = new T.MeshPhysicalMaterial({
    color: '#37303e', roughness: .31, metalness: .36, clearcoat: .72, clearcoatRoughness: .22,
  })
  const profile = new T.Shape()
  profile.moveTo(-1.31, -1.43)
  profile.lineTo(1.31, -1.43)
  profile.quadraticCurveTo(1.53, -1.43, 1.53, -1.21)
  profile.lineTo(1.53, 1.21)
  profile.quadraticCurveTo(1.53, 1.43, 1.31, 1.43)
  profile.lineTo(-1.31, 1.43)
  profile.quadraticCurveTo(-1.53, 1.43, -1.53, 1.21)
  profile.lineTo(-1.53, -1.21)
  profile.quadraticCurveTo(-1.53, -1.43, -1.31, -1.43)
  mesh(deck, new T.ExtrudeGeometry(profile, {
    depth: .23, bevelEnabled: true, bevelSize: .067, bevelThickness: .045, bevelSegments: 4,
  }), body, 0, 0, -.285)
  mesh(deck, new T.ExtrudeGeometry(profile, {
    depth: .012, bevelEnabled: true, bevelSize: .035, bevelThickness: .019, bevelSegments: 3,
  }), trim, 0, 0, -.019)
  mesh(deck, new T.CircleGeometry(1.22, 80), material('#14151a'), 0, 0, .014)
  mesh(deck, new T.RingGeometry(1.21, 1.255, 80), body, 0, 0, .024)
  mesh(deck, new T.CircleGeometry(.18, 40), trim, 0, 0, .033)
  mesh(deck, new T.CircleGeometry(.10, 40), body, 0, 0, .039)
  mesh(deck, new T.RingGeometry(1.19, 1.218, 80), trim, 0, 0, .018)
  box(deck, 1.44, .045, .045, material('#090b0d'), -.24, -1.515, -.143)
  box(deck, .09, .035, .038, new T.MeshBasicMaterial({ color: '#f38654' }), 1.14, -1.515, -.13)
  return deck
}

export function createMusicScene(container, releases) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.append(renderer.domElement)
  const scene = new T.Scene()
  const pmrem = new T.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const reflection = pmrem.fromScene(room, .09)
  scene.environment = reflection.texture
  scene.environmentIntensity = .65
  room.dispose()
  pmrem.dispose()
  const camera = new T.PerspectiveCamera(35, 1, .1, 80)
  const ambient = new T.HemisphereLight('#fff9ef', '#b3a6bb', 1.45)
  const key = new T.DirectionalLight('#fff6e0', 1.36)
  key.position.set(-3, 5, 8)
  scene.add(ambient, key)
  const cases = releases.map(release => makeCase(scene, release))
  const deck = makeDeck(scene)
  const observer = new ResizeObserver(resize)
  observer.observe(container)

  function resize() {
    const w = Math.max(container.clientWidth, 1)
    const h = Math.max(container.clientHeight, 1)
    camera.aspect = w / h
    camera.position.z = Math.max(8.35, 7.7 / camera.aspect)
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }
  resize()

  const pointer = new T.Vector2()
  const ray = new T.Raycaster()
  function aim(event) {
    const bounds = renderer.domElement.getBoundingClientRect()
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
    ray.setFromCamera(pointer, camera)
  }
  function hit(event, object) {
    aim(event)
    return ray.intersectObject(object, true).length > 0
  }
  function pick(event) {
    aim(event)
    const hit = ray.intersectObjects(cases.map(item => item.root), true)[0]
    return hit ? cases.findIndex(item => {
      for (let node = hit.object; node; node = node.parent) if (node === item.root) return true
      return false
    }) : -1
  }

  function dispose() {
    observer.disconnect()
    renderer.setAnimationLoop(null)
    const geometries = new Set()
    const materials = new Set()
    const textures = new Set()
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry)
      if (object.material) materials.add(object.material)
    })
    materials.forEach(surface => {
      if (surface.map) textures.add(surface.map)
      surface.dispose()
    })
    textures.forEach(texture => texture.dispose())
    geometries.forEach(geometry => geometry.dispose())
    reflection.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }

  return { renderer, scene, camera, cases, deck, pick, hit, dispose }
}

