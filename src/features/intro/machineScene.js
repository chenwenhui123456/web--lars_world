import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import fontData from './helvetiker_bold.typeface.json'

// Flat geometric scene. Fisheye is a real screen-space radial lens, independent of FOV.
export function createMachine(host, { lens = true } = {}) {
  const resources = new Set(), own = value => (resources.add(value), value)
  const compact = host.clientWidth < 700
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1))
  renderer.setClearColor(0xffefbd); renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = false; host.append(renderer.domElement)
  let raf, disposed = false, resize, frames = [], last = performance.now(), ticks = 0
  try {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(82, 1, .045, 70)
    const target = new T.Vector3(0, 2.6, 0), rig = { roll: 0, distortion: .19 }
    scene.background = new T.Color(0xffefbd)
    scene.add(new T.HemisphereLight(0xffffff, 0x8aa1d0, 2))
    const key = new T.DirectionalLight(0xffffff, 2.3); key.position.set(-4, 8, 6); scene.add(key)
    const ramp = own(new T.DataTexture(new Uint8Array([100, 178, 255]), 3, 1, T.RedFormat))
    ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true
    const mat = (color, extra = {}) => own(new T.MeshToonMaterial({ color, gradientMap: ramp, ...extra }))
    const yellow = mat(0xffcc29), cream = mat(0xffe8a1), blue = mat(0x1762e8), navy = mat(0x102c72)
    const pink = mat(0xff83b8), palePink = mat(0xffc4df), orange = mat(0xff782f), white = mat(0xfffcf1)
    const metal = mat(0xa9ccef), darkMetal = mat(0x3d5b91), bun = mat(0xfbc154), green = mat(0x8dc63f), brown = mat(0x6e3325)
    const sphereGeo = own(new T.SphereGeometry(1, 24, 14)), cylinderGeo = own(new T.CylinderGeometry(1, 1, 1, 32))
    const font = new FontLoader().parse(fontData)
    const group = (p = scene, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g }
    const mesh = (geo, material, p, x = 0, y = 0, z = 0) => { const o = new T.Mesh(own(geo), material); o.position.set(x, y, z); p.add(o); return o }
    const box = (w, h, d, r, m, p, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), m, p, x, y, z)
    const ball = (r, m, p, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = mesh(sphereGeo, m, p, x, y, z); o.scale.set(r * sx, r * sy, r * sz); return o }
    const cyl = (r, h, m, p, x = 0, y = 0, z = 0) => { const o = mesh(cylinderGeo, m, p, x, y, z); o.scale.set(r, h, r); return o }
    const tube = (r, t, m, p, x = 0, y = 0, z = 0, arc = Math.PI * 2) => mesh(new T.TorusGeometry(r, t, 7, 40, arc), m, p, x, y, z)
    const star = (r, m, p, x = 0, y = 0, z = 0) => {
      const s = new T.Shape()
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, n = i % 2 ? r * .46 : r; i ? s.lineTo(Math.cos(a) * n, Math.sin(a) * n) : s.moveTo(Math.cos(a) * n, Math.sin(a) * n) }
      s.closePath(); return mesh(new T.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 1, steps: 1 }), m, p, x, y, z)
    }
    const text = (s, size, m, p, x, y, z) => { const g = new TextGeometry(s, { font, size, depth: .025, curveSegments: 3, bevelEnabled: false }); g.computeBoundingBox(); g.translate(-g.boundingBox.max.x / 2, 0, 0); return mesh(g, m, p, x, y, z) }
    const machine = group()
    box(4.6, 1.4, 3.1, .22, yellow, machine, 0, .8)
    box(4.8, .18, 3.3, .07, orange, machine, 0, 1.5)
    box(4.25, .15, 2.7, .06, palePink, machine, 0, 1.64)
    // Arched sign silhouette, extruded rather than a plain box.
    const sign = new T.Shape(); sign.moveTo(-2.4, 0); sign.lineTo(-2.4, .35); sign.quadraticCurveTo(-2.4, .95, -1.6, 1); sign.quadraticCurveTo(0, 1.25, 1.6, 1); sign.quadraticCurveTo(2.4, .95, 2.4, .35); sign.lineTo(2.4, 0); sign.closePath()
    mesh(new T.ExtrudeGeometry(sign, { depth: 2.9, bevelEnabled: true, bevelThickness: .07, bevelSize: .07, bevelSegments: 2 }), yellow, machine, 0, 4.75, -1.45)
    box(4.8, .14, 3.15, .05, orange, machine, 0, 4.66)
    text('LARS WORLD', .38, navy, machine, .1, 5.14, 1.6)
    text('CATCH YOUR MOMENT', .105, navy, machine, 0, 4.9, 1.62)
    for (const x of [-2.05, 2.05]) for (const z of [-1.32, 1.32]) box(.19, 3.13, .19, .05, blue, machine, x, 3.19, z)
    for (const y of [1.69, 4.68]) box(4.22, .12, .16, .035, blue, machine, 0, y, 1.36)
    // Back wall patterns give a depth ruler as the camera crosses the front opening.
    box(4.1, 2.98, .05, .01, palePink, machine, 0, 3.16, -1.34)
    const dots=new T.InstancedMesh(sphereGeo,pink,40);const matrix=new T.Matrix4();for(let i=0;i<8;i++)for(let j=0;j<5;j++){matrix.makeScale(.035,.035,.007);matrix.setPosition(-1.8+i*.51,1.95+j*.52,-1.29);dots.setMatrixAt(i*5+j,matrix)}machine.add(dots)
    const glass = own(new T.MeshBasicMaterial({ color: 0xa6ddff, transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide }))
    box(.02, 2.96, 2.6, .005, glass, machine, -2.05, 3.16); box(.02, 2.96, 2.6, .005, glass, machine, 2.05, 3.16)
    const reflection = own(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, depthWrite: false }))
    for (const x of [-1.9, 1.9]) { const g = box(.045, 2.55, .008, .003, reflection, machine, x, 3.2, 1.46); g.rotation.z = -.12 }
    const ring = tube(1.24, .035, white, machine, 0, 4.55); ring.rotation.x = Math.PI / 2
    box(3.9, .25, 1.05, .13, cream, machine, 0, 1.39, 1.87); box(3.65, .085, .9, .06, pink, machine, 0, 1.56, 1.9)
    cyl(.25, .08, navy, machine, -.88, 1.66, 1.96); cyl(.055, .42, metal, machine, -.88, 1.9, 1.96); ball(.2, pink, machine, -.88, 2.12, 1.96)
    cyl(.29, .12, orange, machine, .68, 1.66, 1.96); cyl(.24, .04, yellow, machine, .68, 1.74, 1.96)
    const slot = group(machine, 1.45, 1.6, 1.95); box(.54, .11, .2, .04, navy, slot); box(.42, .028, .22, .01, darkMetal, slot, 0, .07)
    text('PLAY', .14, navy, machine, -.7, .65, 1.58); star(.23, cream, machine, -1.6, .8, 1.58)
    for (const x of [-2.04, 2.04]) star(.24, cream, machine, x, 4.95, 1.61)
    const toys = group(machine)
    const burger = group(toys, .35, 2.18, .36)
    cyl(.49, .15, bun, burger, 0, -.25); cyl(.49, .13, brown, burger, 0, -.11)
    const cheese = box(.82, .035, .84, .04, yellow, burger, 0, -.015); cheese.rotation.y = .5
    cyl(.52, .05, green, burger, 0, .04); for (let i = 0; i < 7; i++) ball(.11, green, burger, Math.cos(i) * .44, .055, Math.sin(i) * .44, 1, .25, 1)
    cyl(.49, .045, orange, burger, 0, .11); ball(.52, bun, burger, 0, .2, 0, 1, .64, 1)
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .13 + i % 3 * .1; ball(.022, white, burger, Math.cos(a) * r, .48 - r * .16, Math.sin(a) * r, 1.6, .4, 1) }
    for (const x of [-.17, .17]) ball(.035, navy, burger, x, .26, .48, 1, 1.3, .3)
    const mouth = tube(.09, .015, navy, burger, 0, .2, .505, Math.PI); mouth.rotation.z = Math.PI
    const plush = group(toys, -1.13, 2.1, -.3)
    ball(.4, cream, plush, 0, .4, 0, 1, .9, .8); for (const x of [-.39, .39]) ball(.2, cream, plush, x, .33, 0, .65, 1.4, .65)
    box(.55, .4, .4, .14, blue, plush, 0, -.03); for (const x of [-.15, .15]) { ball(.04, navy, plush, x, .45, .31, .8, 1.3, .3); ball(.065, pink, plush, x * 1.4, .3, .31, 1, .6, .3); ball(.12, cream, plush, x, -.25, .1) }
    box(.25, .1, .07, .025, yellow, plush, 0, .05, .24)
    const mic = group(toys, 1.25, 2.28, -.4); mic.rotation.z = .5; cyl(.085, .6, pink, mic); ball(.17, pink, mic, 0, .35, 0, 1, 1.2, 1); const band = tube(.17, .014, yellow, mic, 0, .28); band.rotation.x = Math.PI / 2
    const vinyl = group(toys, -.7, 2.1, .7); const record = cyl(.42, .045, navy, vinyl); record.rotation.x = Math.PI / 2; const label = cyl(.13, .055, yellow, vinyl, 0, 0, .01); label.rotation.x = Math.PI / 2; tube(.3, .006, darkMetal, vinyl, 0, 0, .025)
    const cam = group(toys, -1.15, 1.98, .98); box(.68, .4, .27, .07, yellow, cam); box(.28, .1, .15, .025, cream, cam, 0, .24); const lensBarrel = cyl(.2, .17, blue, cam, 0, 0, .2); lensBarrel.rotation.x = Math.PI / 2; const lensIn = cyl(.13, .19, navy, cam, 0, 0, .23); lensIn.rotation.x = Math.PI / 2
    const ticket = group(toys, 1.1, 1.98, .98); ticket.rotation.z = .1; box(.88, .43, .065, .04, pink, ticket); text('CONCERT', .095, white, ticket, 0, .03, .045); text('TICKET', .095, white, ticket, 0, -.1, .045)
    star(.35, yellow, toys, -.4, 2.8, -1.05)
    for (let i = 0; i < 10; i++) { const a = i * 2.399; ball(.17, [pink, yellow, cream, blue][i % 4], toys, Math.cos(a) * 1.6, 1.86, Math.sin(a) * .95) }
    const claw = group(machine, -.9, 4.1, .36); cyl(.22, .27, metal, claw); cyl(.24, .05, blue, claw, 0, -.15); star(.08, yellow, claw, 0, 0, .23)
    const cable = cyl(.028, 1, darkMetal, machine), carriage = box(.44, .12, .26, .03, blue, machine, -.9, 4.5, .36)
    box(3.7, .08, .1, .02, metal, machine, 0, 4.52, .36)
    const fingers = []
    for (let i = 0; i < 3; i++) { const radial = group(claw); radial.rotation.y = i * Math.PI * 2 / 3; const joint = group(radial, .18, -.1); joint.rotation.z = .7; box(.075, .43, .09, .025, metal, joint, 0, -.215); ball(.07, blue, joint); const elbow = group(joint, 0, -.43); elbow.rotation.z = -.9; box(.07, .37, .085, .025, metal, elbow, 0, -.185); ball(.06, yellow, elbow); box(.13, .08, .09, .025, blue, elbow, .025, -.36); fingers.push(joint) }
    // The same 3D coin is used for both routes after the member card's edge-on match cut.
    const coin = group(scene, 0, 2.8, 3.4); const body = cyl(.48, .12, yellow, coin); body.rotation.x = Math.PI / 2
    tube(.41, .014, orange, coin, 0, 0, .065); star(.23, blue, coin, 0, .03, .07); text('LARS', .09, navy, coin, 0, -.31, .075)
    const coinBack = star(.23, blue, coin, 0, .03, -.08); coinBack.rotation.y = Math.PI
    const shadow = own(new T.MeshBasicMaterial({ color: 0x174d9c, transparent: true, opacity: .09, depthWrite: false }))
    const floorShadow = mesh(new T.CircleGeometry(3.1, 48), shadow, scene, 0, .065); floorShadow.rotation.x = -Math.PI / 2; floorShadow.scale.set(1, .67, 1)
    const ribbon = group(scene, 0, 2.8, -.9); ribbon.visible = false
    for (let i = 0; i < 3; i++) { const r = tube(2 + i * .31, .17, [orange, pink, yellow][i], ribbon, 0, 0, i * .01, Math.PI); r.rotation.z = .2 }
    // One full-screen triangle pass; texture coordinates are radially warped.
    const rt = own(new T.WebGLRenderTarget(1, 1, { depthBuffer: true, samples: compact ? 0 : 2 }))
    const uniforms = { image: { value: rt.texture }, strength: { value: rig.distortion }, aspect: { value: 1 } }
    const postMaterial = own(new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 uvCoord;void main(){uvCoord=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D image;uniform float strength;uniform float aspect;varying vec2 uvCoord;
      void main(){vec2 p=uvCoord*2.-1.;vec2 a=p*vec2(aspect,1.);float r2=dot(a,a)/(1.+aspect*aspect);vec2 q=p*(1.-strength*r2);vec2 uv=q*.5+.5;gl_FragColor=texture2D(image,uv);#include <tonemapping_fragment>\n#include <colorspace_fragment>}`
    }))
    // Includes must begin on their own GLSL lines.
    postMaterial.fragmentShader = postMaterial.fragmentShader.replace(';#include', ';\n#include')
    const postScene = new T.Scene(), postCamera = new T.Camera(); mesh(new T.PlaneGeometry(2, 2), postMaterial, postScene)
    resize = () => { const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); uniforms.aspect.value = w / h; rt.setSize(Math.round(w * renderer.getPixelRatio()), Math.round(h * renderer.getPixelRatio())) }
    resize(); window.addEventListener('resize', resize)
    const render = () => {
      if (disposed) return
      camera.lookAt(target); camera.rotateZ(rig.roll)
      cable.position.set(claw.position.x, (4.5 + claw.position.y) / 2, .36); cable.scale.y = Math.max(.01, 4.5 - claw.position.y); carriage.position.x = claw.position.x
      uniforms.strength.value = lens ? rig.distortion : 0
      renderer.info.reset(); if(lens){renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCamera)}else{renderer.setRenderTarget(null);renderer.render(scene,camera)}
      const now = performance.now(); frames.push(now - last); last = now; if (frames.length > 180) frames.shift()
      if (++ticks % 30 === 0) { const sorted = [...frames].sort((a,b) => a-b); renderer.domElement.dataset.frameMedianMs = sorted[Math.floor(sorted.length * .5)].toFixed(1); renderer.domElement.dataset.frameP95Ms = sorted[Math.floor(sorted.length * .95)].toFixed(1); renderer.domElement.dataset.drawCalls = String(renderer.info.render.calls); renderer.domElement.dataset.triangles = String(renderer.info.render.triangles); renderer.domElement.dataset.lens = lens ? 'radial' : 'wide-only';renderer.domElement.dataset.camera=JSON.stringify({position:camera.position.toArray(),target:target.toArray(),fov:camera.fov}) }
      raf = requestAnimationFrame(render)
    }
    render()
    return { renderer, scene, camera, target, rig, machine, burger, claw, fingers, coin, ribbon,
      project(x,y,z) { camera.lookAt(target); camera.updateMatrixWorld(); const v = new T.Vector3(x,y,z).project(camera); return { x:(v.x*.5+.5)*host.clientWidth, y:(-v.y*.5+.5)*host.clientHeight } },
      dispose() { if(disposed)return;disposed=true;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);resources.forEach(x=>x.dispose());renderer.dispose();renderer.domElement.remove() }
    }
  } catch(error) { cancelAnimationFrame(raf);if(resize)window.removeEventListener('resize',resize);resources.forEach(x=>x.dispose());renderer.dispose();renderer.domElement.remove();throw error }
}
