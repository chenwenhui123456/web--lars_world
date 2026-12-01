import * as T from 'three'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import fontData from './archivo-glyphs.json'
import { attachSmear, sampleSmear } from './smear'
import { gsap } from 'gsap'

const font = new FontLoader().parse(fontData)
const blue = new T.Color('#398cff')
const clamp = n => Math.max(0, Math.min(1, n))
const seat = gsap.parseEase('back.out(1.85)')
const ordinary = gsap.parseEase('power2.out')
const pos = (x, y, z) => new T.Vector3(x, y, z)

export function makeTypeScene(host) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(39, 1, .1, 50)
  camera.position.set(0, 0, 7.1)
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.outputColorSpace = T.SRGBColorSpace
  host.append(renderer.domElement)
  const rig = new T.Group()
  scene.add(rig)
  const key = new T.DirectionalLight(0xfff6e9, 1.95)
  key.position.set(-3, 6, 7)
  scene.add(key, new T.HemisphereLight(0xf4faff, 0x91baff, 1.22))
  const edge = new T.DirectionalLight(0xbddfff, .88)
  edge.position.set(4, 2, 1)
  scene.add(edge)
  const letters = []
  let cursor = 0
  for (const glyph of 'LARS') {
    const geo = new TextGeometry(glyph, { font, size: 1.08, depth: .31, curveSegments: 13, bevelEnabled: true, bevelSegments: 5, bevelSize: .056, bevelThickness: .065 })
    geo.computeBoundingBox()
    const width = geo.boundingBox.max.x - geo.boundingBox.min.x
    geo.translate(-geo.boundingBox.min.x - width / 2, -.39, 0)
    const a = geo.getAttribute('position')
    for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + a.getY(i) * .17)
    geo.computeVertexNormals()
    const material = new T.MeshPhongMaterial({ color: blue, shininess: 70, specular: 0x536d89 })
    const side = new T.MeshPhongMaterial({ color: 0x1d65ca, shininess: 48, specular: 0x4b6385 })
    const smear = [attachSmear(material), attachSmear(side)]
    const mesh = new T.Mesh(geo, [material, side])
    mesh.frustumCulled = false
    const ghost = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x7fb6ff, transparent: true, depthWrite: false }))
    rig.add(mesh, ghost)
    letters.push({ mesh, ghost, smear, material, side, x: cursor + width / 2 })
    cursor += width + .007
  }
  letters.forEach(l => { l.x -= cursor / 2 })
  const size = () => {
    camera.aspect = host.clientWidth / Math.max(1, host.clientHeight)
    camera.updateProjectionMatrix()
    renderer.setSize(host.clientWidth, host.clientHeight)
  }
  const observer = new ResizeObserver(size)
  observer.observe(host)
  size()
  const orange = new T.Color('#fb5608')
  function draw(t, destinationColor) {
    if (destinationColor) orange.set(destinationColor)
    const settle = clamp((t - 1.53) / .69)
    rig.position.y = .29 - settle * .15
    rig.rotation.set(-.12 + settle * .105, -.19 + settle * .16, .12 + .025 * Math.sin(t * 8) * (1 - settle))
    rig.scale.setScalar(1.89 * Math.min(1.13, Math.max(.36, camera.aspect / 1.66)))
    letters.forEach(({ mesh, ghost, smear, material, side, x }, i) => {
      const start = .05 + i * .064
      const p = clamp((t - start) / (.56 + i * .045))
      const path = time => {
        const entrance = seat(clamp((time - start) / (.56 + i * .045)))
        const follow = Math.sin(time * 14 + i) * Math.exp(-Math.max(0, time - .51) * 3) * ordinary(clamp((time - .46) / .3))
        return pos(x + (1 - entrance) * (i < 2 ? -1.43 : 1.45), (1 - entrance) * (i % 2 ? 1.43 : -1.17) + follow * .072, .11 * Math.sin(i) * entrance)
      }
      const now = path(t)
      const kick = Math.sin(Math.PI * p)
      mesh.position.copy(now)
      mesh.rotation.set(kick * .23, (1 - p) * (i - 1.5) * .26, (1 - p) * (.35 - i * .15))
      mesh.scale.set(1 + .16 * kick, 1 - .17 * kick, 1 - .974 * settle)
      for (const u of smear) sampleSmear(u, mesh, now, path, t, kick * (i % 2 ? 1 : -1))
      material.color.copy(blue).lerp(orange, settle)
      side.color.set('#1d65ca').lerp(orange, settle)
      ghost.position.copy(path(t - .077)); ghost.position.z -= .08
      ghost.rotation.copy(mesh.rotation); ghost.scale.copy(mesh.scale)
      ghost.material.opacity = kick * .24
    })
    renderer.render(scene, camera)
  }
  function bounds() {
    scene.updateMatrixWorld(true)
    const box = host.getBoundingClientRect()
    return letters.map(({ mesh }) => {
      mesh.geometry.computeBoundingBox()
      const { min, max } = mesh.geometry.boundingBox
      const points = []
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) {
        const p = pos(x, y, max.z).applyMatrix4(mesh.matrixWorld).project(camera)
        points.push({ x: box.x + (p.x + 1) * box.width / 2, y: box.y + (1 - p.y) * box.height / 2 })
      }
      const xs = points.map(p => p.x), ys = points.map(p => p.y)
      return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) }
    })
  }
  draw(0)
  return { draw, bounds, dispose() {
    observer.disconnect()
    for (const { mesh, ghost, material, side } of letters) {
      mesh.geometry.dispose(); material.dispose(); side.dispose(); ghost.material.dispose()
    }
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
  } }
}
