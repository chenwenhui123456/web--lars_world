import { gsap } from 'gsap'
export const KEYFRAMES = Object.freeze({ opening: .5, coin: 1.7, machine: 2.85, interior: 3.9, grab: 5.65, type: 8.7, home: 11.6 })

export function buildIntroTimeline({ world, root, member, origin, onComplete }) {
  const { camera, target, rig, coin, claw, fingers, burger, ribbon } = world
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)]
  const width = root.clientWidth, height = root.clientHeight, mobile = width < 700
  const card = q('.intro-member-card'), coinMatch = q('.intro-coin-match'), curtain = q('.intro-color-curtain')
  const typeStage = q('.intro-type-stage'), displacement = q('feDisplacementMap')
  const state = { time: 0 }
  const timeline = gsap.timeline({ paused: true, onComplete, onUpdate: () => { root.dataset.time = timeline.time().toFixed(2) } })
  const s = member ? 2.2 : 0
  const at = n => s + n
  const path={position:[1.8,2.8,4.8],aim:[.5,2.65,3],roll:-.17,fov:82,distortion:.38}
  const look = (position, aim, duration, time, ease = 'power3.inOut', roll = 0, fov = 82, distortion = .2) => {
    timeline.fromTo(camera.position,{x:path.position[0],y:path.position[1],z:path.position[2]}, { x: position[0], y: position[1], z: position[2], duration, ease,immediateRender:false }, time)
    timeline.fromTo(target,{x:path.aim[0],y:path.aim[1],z:path.aim[2]}, { x: aim[0], y: aim[1], z: aim[2], duration, ease,immediateRender:false }, time)
    timeline.fromTo(rig,{roll:path.roll,distortion:path.distortion}, { roll, distortion, duration, ease,immediateRender:false }, time)
    timeline.fromTo(camera,{fov:path.fov}, { fov, duration, ease,immediateRender:false, onUpdate: () => camera.updateProjectionMatrix() }, time)
    Object.assign(path,{position,aim,roll,fov,distortion})
  }
  gsap.set([typeStage, card, coinMatch, q('.intro-home-match')], { visibility: 'hidden' })
  if(member)gsap.set(q('.intro-scene-type'),{visibility:'hidden'})
  timeline.set(q('.intro-scene-type'),{visibility:'visible'},s)
  gsap.set(q('.intro-occluder'), { scaleX: 0, transformOrigin: 'right center' })
  gsap.set(curtain, { yPercent: 110 })
  gsap.set(q('.intro-type-lars'), { x: 0, y: 0, rotation: -7 })
  gsap.set(qa('.intro-type-lars span'), { yPercent: 170, scaleX: 2.6, skewX: -35 })
  gsap.set(qa('.intro-type-cn span'), { yPercent: 180, scaleX: .25, skewX: 24 })
  gsap.set(qa('.intro-type-echo'), { xPercent: -200, skewX: -25 })
  gsap.set(q('.intro-name-echo'), { visibility: 'hidden' })
  coin.visible = !member
  camera.position.set(1.8, 2.8, 4.8); target.set(.5, 2.65, 3); rig.roll = -.17; rig.distortion = .38
  coin.position.set(.45, 2.6, 2.92); coin.scale.setScalar(1.2)
  if (member) {
    const cardBox = origin || { left: width * .16, top: height * .2, width: Math.min(width * .3, 380), height: Math.min(height * .65, 540) }
    gsap.set(card, { ...cardBox, visibility: 'visible', rotationZ: -7, rotationY: 0 })
    gsap.set(coinMatch, { visibility: 'visible', scale: 0, rotationY: -90 })
    timeline.to(card, { x: width / 2 - cardBox.left - cardBox.width / 2, y: height / 2 - cardBox.top - cardBox.height / 2, scale: .32, rotationY: 90, rotationZ: 0, duration: .85, ease: 'power3.in' }, .18)
    timeline.to(coinMatch, { scale: 1, rotationY: 0, duration: .42, ease: 'power3.out' }, .98)
    timeline.set(card, { visibility: 'hidden' }, 1.05)
    // Edge-on coin match cut: DOM coin and world coin share screen centre under a yellow full-frame wipe.
    timeline.to(coinMatch, { scale: 15, rotationY: 0, duration: .35, ease: 'power4.in' }, 1.85)
    timeline.set(coinMatch, { visibility: 'hidden' }, s).call(() => { coin.visible = true }, [], s)
  }
  timeline.to(coin.rotation, { y: Math.PI * 2.7, z: -.25, duration: 1.2, ease: 'power2.inOut' }, at(0))
  timeline.fromTo(q('.intro-scene-type'), { xPercent: -100, skewX: -30, scaleX: 1.8 }, { xPercent: 0, skewX: 0, scaleX: 1, duration: .32, ease: 'power4.out' }, at(.06))
  look([1.05, 2.8, 4.35], [.45, 2.6, 2.92], .48, at(0), 'power4.out', .12, 96, .42)
  look([2.45, 2.1, 3.15], [1.45, 1.7, 1.95], .7, at(.7), 'power4.inOut', -.19, 100, .34)
  timeline.to(coin.position, { x: 1.45, y: 1.82, z: 1.95, duration: .85, ease: 'power3.in' }, at(.75))
  timeline.to(coin.scale, { x: .5, y: .5, z: .5, duration: .85, ease: 'power3.in' }, at(.75))
  timeline.to(coin.rotation, { x: -.2, y: Math.PI * 3.5, duration: .6, ease: 'power2.in' }, at(1.2))
  timeline.to(coin.position, { y: 1.45, duration: .22, ease: 'power3.in' }, at(1.75)).call(() => { coin.visible = false }, [], at(1.98))
  timeline.to(q('.intro-scene-type'), { xPercent: -120, skewX: 35, duration: .25, ease: 'power3.in' }, at(.8))
  look([2.28, 2.65, 1.55], [0, 3, 0], .35, at(1.97), 'power4.in', .32, 105, .4)
  timeline.to(q('.intro-occluder'), { scaleX: 1, duration: .16, ease: 'power4.in' }, at(2.13))
  timeline.set(camera.position, { x: -2.6, y: 2.8, z: mobile ? 6.5 : 4.8 }, at(2.34)).set(target, { x: 0, y: 2.9, z: 0 }, at(2.34))
  timeline.set(rig, { roll: -.1, distortion: .23 }, at(2.34))
  timeline.to(q('.intro-occluder'), { xPercent: -110, duration: .22, ease: 'power3.out' }, at(2.32))
  Object.assign(path,{position:[-2.6,2.8,mobile?6.5:4.8],aim:[0,2.9,0],roll:-.1,distortion:.23})
  look([1.85, 2.7, mobile ? 6 : 4.5], [0, 2.8, 0], .5, at(2.55), 'power3.out', .03, 86, .2)
  look([1.05, 2.65, 2.8], [.35, 2.65, .36], .75, at(3.15), 'power4.inOut', -.09, 86, .18)
  timeline.to(claw.position, { x: .35, duration: .42, ease: 'power3.inOut' }, at(3.4))
  fingers.forEach(j => timeline.to(j.rotation, { z: 1.15, duration: .18 }, at(3.9)))
  timeline.to(claw.position, { y: 3.16, duration: .72, ease: 'power2.inOut' }, at(4.08))
  look([-.5, 2.65, 2.55], [.35, 2.65, .36], .6, at(4.05), 'power2.inOut', .08, 78, .12)
  fingers.forEach(j => timeline.to(j.rotation, { z: .7, duration: .3, ease: 'power2.out' }, at(4.8)))
  timeline.to(claw.position, { y: 4.15, duration: 1.02, ease: 'power2.inOut' }, at(5.12))
  timeline.to(burger.position, { y: 3.17, duration: 1.02, ease: 'power2.inOut' }, at(5.12))
  timeline.to(burger.rotation, { z: .13, y: .28, duration: .28, yoyo: true, repeat: 3, ease: 'sine.inOut' }, at(5.13))
  look([.65, 3.45, 2.5], [.35, 3.1, .36], .85, at(5.18), 'power3.out', -.12, 78, .16)
  timeline.call(() => { ribbon.visible = true }, [], at(6.1))
  timeline.to(ribbon.position, { z: 2.1, y: 2.1, duration: .5, ease: 'power3.in' }, at(6.1))
  timeline.to(ribbon.scale, { x: 2.4, y: 2.4, z: 2.4, duration: .5 }, at(6.1))
  look([.5, 3.33, 1.65], [.35, 3.17, .36], .45, at(6.1), 'power4.in', .08, 88, .3)
  timeline.to(curtain, { yPercent: 0, duration: .35, ease: 'power4.in' }, at(6.45))
  timeline.set(typeStage, { visibility: 'visible' }, at(6.8)).set(q('.intro-canvas'), { visibility: 'hidden' }, at(6.8))
  timeline.set([q('.intro-scene-type'), q('.intro-scene-kicker')], { visibility: 'hidden' }, at(6.8))
  timeline.fromTo(curtain, { yPercent: 0 }, { yPercent: -110, duration: .45, ease: 'power4.out', immediateRender: false }, at(6.85))
  timeline.set(curtain, { visibility: 'hidden' }, at(7.35))
  timeline.to(qa('.intro-type-lars span'), { yPercent: 0, scaleX: 1, skewX: 0, duration: .36, stagger: .045, ease: 'power4.out' }, at(6.95))
  timeline.to(qa('.intro-type-echo'), { xPercent: 0, skewX: 0, duration: .32, stagger: .045, ease: 'power4.out' }, at(6.92))
  timeline.to(qa('.intro-type-echo'), { xPercent: 160, duration: .17, stagger: .03, ease: 'power4.in' }, at(7.35))
  timeline.to(q('.intro-type-lars'), { yPercent: -23, scaleY: .78, rotation: -3, duration: .28, ease: 'power3.inOut' }, at(7.65))
  timeline.set(q('.intro-type-cn'), { filter: 'url(#intro-warp)' }, at(7.7))
  timeline.fromTo(displacement, { attr: { scale: 85 } }, { attr: { scale: 0 }, duration: .44, ease: 'power3.out' }, at(7.75))
  timeline.to(qa('.intro-type-cn span'), { yPercent: 0, scaleX: 1, skewX: 0, duration: .36, stagger: .035, ease: 'power4.out' }, at(7.76))
  timeline.set(q('.intro-name-echo'), { visibility: 'visible' }, at(7.76))
  timeline.fromTo(q('.intro-name-echo'), { xPercent: -95, scaleX: 1.7 }, { xPercent: 0, scaleX: 1, duration: .3, ease: 'power4.out' }, at(7.76))
  timeline.set(q('.intro-name-echo'), { visibility: 'hidden' }, at(8.15)).set(q('.intro-type-cn'), { filter: 'none' }, at(8.2))
  timeline.to(q('.intro-type-star'), { rotation: 90, duration: .35, ease: 'back.out(2)' }, at(8.2))
  timeline.to(q('.intro-type-cn'), { xPercent: -130, skewX: -30, duration: .28, ease: 'power3.in' }, at(9.4))
  timeline.to([q('.intro-type-label'), q('.intro-type-foot'), q('.intro-type-star')], { yPercent: -200, duration: .3, ease: 'power3.in' }, at(9.5))
  // FLIP the four owned letter clones into the existing hero's exact layout.
  const destination=document.querySelector('.home .hero-title'),match=q('.intro-home-match')
  const homeLetters=destination?[...destination.children].map(letter=>{
    const node=document.createElement('span');node.textContent=letter.textContent;match.append(node);return node
  }):[]
  timeline.call(()=>{
    const bounds=destination?.getBoundingClientRect()
    homeLetters.forEach((node,i)=>{
      const letter=destination.children[i],style=getComputedStyle(letter)
      Object.assign(node.style,{position:'absolute',left:bounds.left+letter.offsetLeft+'px',top:bounds.top+letter.offsetTop+'px',fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,lineHeight:style.lineHeight,transform:style.transform,transformOrigin:style.transformOrigin,WebkitTextStroke:style.webkitTextStroke,letterSpacing:style.letterSpacing})
      node.dataset.homeColor=style.color
      const to=node.getBoundingClientRect(),from=qa('.intro-type-lars span')[i].getBoundingClientRect()
      gsap.set(node,{x:from.x-to.x,y:from.y-to.y,scaleX:from.width/to.width,scaleY:from.height/to.height,color:'#1762e8',transformOrigin:'0 0'})
    })
  },[],at(9.6))
  timeline.set(match,{visibility:'visible'},at(9.6)).set(q('.intro-type-lars'),{visibility:'hidden'},at(9.6))
  timeline.to(homeLetters,{x:0,y:0,scaleX:1,scaleY:1,color:(_,node)=>node.dataset.homeColor,duration:.63,ease:'power3.inOut'},at(9.6))
  timeline.to(typeStage,{clipPath:'inset(0% 0% 100% 0%)',duration:.85,ease:'power3.inOut'},at(10.25))
  timeline.to(match,{clipPath:'inset(0% 0% 100% 0%)',duration:.85,ease:'power3.inOut'},at(10.25))
  timeline.to(root, { backgroundColor: 'rgba(255,239,189,0)', duration: .1 }, at(10.25))
  timeline.to(q('.intro-footer'), { y: 80, duration: .3 }, at(10.3))
  timeline.to(state, { time: 1, duration: .32 }, at(11))
  timeline.play(0)
  return timeline
}
