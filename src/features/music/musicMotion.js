import { Euler, Quaternion, Vector3 } from 'three'
import { gsap } from '../../animation/gsap'

export function createMusicMotion(stage, view, onFocus, onMode, initialIndex) {
  const { renderer, scene, camera, cases, deck, pick } = view
  const travel = { index: initialIndex }
  const hover = { values: cases.map(() => 0) }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const state = { lift: 0, align: 0, seat: 0 }
  const deckPose = new Euler(-.93, .08, -.48)
  const deckRotation = new Quaternion().setFromEuler(deckPose)
  const anchor = new Vector3()
  const lifted = new Vector3(.88, .78, 2.05)
  const spindle = new Vector3(0, -.13, .038)
  const above = spindle.clone().add(new Vector3(0, 0, .76).applyQuaternion(deckRotation))
  const openRotation = new Quaternion().setFromEuler(new Euler(-.40, .04, -.04))
  const liftRotation = new Quaternion().setFromEuler(new Euler(-.08, -.24, .23))
  let mode = 'browse'
  let focused = -1
  let hovered = -1
  let target = travel.index
  let selected = null
  let caseTimeline
  let discTimeline
  const discHover = { lift: 0 }
  const normal = new Vector3()
  let discHot = false
  let returnToBrowse = false
  let spinning = false
  let spinStartedAt = 0
  let spinElapsed = 0
  let playbackLayout = null
  const playbackPose = { offset: 0, zoom: 1 }
  let playbackTimeline
  const spinRotation = new Quaternion()
  const spinAxis = new Vector3(0, 0, 1)
  let glide
  let pointer
  let suppressClickUntil = 0

  function setMode(value) {
    mode = value
    stage.dataset.mode = value
    onMode(value)
  }

  function browsePose() {
    cases.forEach(({ root }, index) => {
      const offset = index - travel.index
      const direction = Math.tanh(offset)
      const emphasis = hover.values[index]
      root.position.set(
        offset * 3.34 + .16 * direction,
        .26 + offset * .60 + .15 * direction + emphasis * .07,
        .28 + .36 * direction - .15 * Math.abs(offset) + emphasis * .20,
      )
      root.rotation.set(-.09 - direction * .15, -.25 - direction * .22 + emphasis * .065, .16 + direction * .105)
    })
    const next = Math.round(travel.index)
    if (next !== focused) {
      focused = next
      onFocus(next)
    }
  }

  function render() {
    if (mode === 'browse') browsePose()
    if (selected) {
      selected.root.updateMatrixWorld(true)
      const disc = selected.disc
      if (state.lift === 0) {
        disc.position.set(.09, 0, .055).applyMatrix4(selected.root.matrixWorld)
        disc.quaternion.copy(selected.root.quaternion)
      } else {
        disc.position.copy(anchor).lerp(lifted, state.lift)
          .lerp(above, state.align).lerp(spindle, state.seat)
        disc.quaternion.copy(openRotation).slerp(liftRotation, state.lift).slerp(deckRotation, state.align)
      }
      normal.set(0, 0, 1).applyQuaternion(disc.quaternion)
      disc.position.addScaledVector(normal, discHover.lift)
    }
    if (mode === 'deck' || mode === 'recentering') {
      deck.position.x = playbackPose.offset
      selected.disc.position.x += playbackPose.offset
      const spinSeconds = spinElapsed + (spinning ? (performance.now() - spinStartedAt) / 1000 : 0)
      selected.disc.quaternion.multiply(spinRotation.setFromAxisAngle(spinAxis, -spinSeconds * 2.4))
    }
    if (camera.zoom !== playbackPose.zoom) {
      camera.zoom = playbackPose.zoom
      camera.updateProjectionMatrix()
    }
    renderer.render(scene, camera)
  }

  function setHover(index) {
    if (hovered === index) return
    if (hovered >= 0) gsap.to(hover.values, { [hovered]: 0, duration: .24, overwrite: 'auto' })
    hovered = index
    if (index >= 0) gsap.to(hover.values, { [index]: 1, duration: .22, overwrite: 'auto' })
    stage.style.cursor = index < 0 ? '' : 'pointer'
  }

  function shift(delta) {
    if (mode !== 'browse') return
    target = gsap.utils.clamp(-.24, cases.length - .76, target + delta)
    glide?.kill()
    if (reduced.matches) {
      travel.index = target
      browsePose()
    } else glide = gsap.to(travel, { index: target, duration: .6, ease: 'power3.out' })
    setHover(-1)
  }

  function open(index = focused) {
    if (mode !== 'browse' || !cases[index]) return
    glide?.kill()
    const item = cases[index]
    const { root, disc, hinge } = item
    discTimeline?.kill()
    discTimeline = null
    const neighbours = cases.filter(entry => entry !== item)
    const otherStart = neighbours.map(({ root }) => root.position.x)
    const originX = root.position.x
    selected = item
    setHover(-1)
    onFocus(index)
    setMode('opening')
    scene.attach(disc)
    deck.position.set(0, -4.4, 0)
    deck.rotation.copy(deckPose)
    deck.visible = false
    anchor.set(.09, 0, .055).applyQuaternion(openRotation).add(new Vector3(.74, .18, .2))

    caseTimeline = gsap.timeline({
      paused: true,
      onComplete: () => setMode('open'),
      onReverseComplete: () => {
        root.add(disc)
        disc.position.set(.09, 0, .055)
        disc.rotation.set(0, 0, 0)
        selected = null
        deck.visible = false
        focused = -1
        target = travel.index
        setMode('browse')
      },
    })
    caseTimeline
      .to(root.position, { x: .74, y: .18, z: .2, duration: .52, ease: 'power3.inOut' }, 0)
      .to(root.rotation, { x: -.40, y: .04, z: -.04, duration: .52, ease: 'power3.inOut' }, 0)
      .to(neighbours.map(entry => entry.root.position), {
        x: i => otherStart[i] + (otherStart[i] < originX ? -9 : 9),
        z: '-=2', duration: .51, ease: 'power2.inOut',
      }, 0)
      .to(hinge.rotation, { y: -Math.PI * .92, duration: .62, ease: 'power2.inOut' }, .26)
    if (reduced.matches) caseTimeline.progress(1).pause()
    else caseTimeline.play()
  }

  function setDiscHover(active) {
    if (active === discHot) return
    discHot = active
    stage.style.cursor = active ? 'pointer' : ''
    gsap.to(discHover, { lift: active && !reduced.matches ? .11 : 0, duration: .19, overwrite: true })
  }

  function loadDisc() {
    if (mode !== 'open' || !selected.release.tracks.length) return
    setDiscHover(false)
    setMode('loading')
    deck.visible = true
    const { root } = selected
    discTimeline?.kill()
    discTimeline = gsap.timeline({
      paused: true,
      onComplete: () => setMode('deck'),
      onReverseComplete: () => {
        deck.visible = false
        setMode('open')
        if (returnToBrowse) {
          returnToBrowse = false
          back()
        }
      },
    })
      .to(state, { lift: 1, duration: .64, ease: 'power2.inOut' }, 0)
      .to(root.position, { y: 4.7, z: -1.1, duration: .64, ease: 'power2.inOut' }, .45)
      .to(deck.position, { y: -.13, duration: .66, ease: 'power3.out' }, .58)
      .to(state, { align: 1, duration: .60, ease: 'power2.inOut' }, .85)
      .to(state, { seat: 1, duration: .38, ease: 'power2.inOut' }, 1.54)
    if (reduced.matches) discTimeline.progress(1).pause()
    else discTimeline.play()
  }

  function setAudioState(playing) {
    const rotate = playing && !reduced.matches
    const now = performance.now()
    if (rotate !== spinning) {
      if (spinning) spinElapsed += (now - spinStartedAt) / 1000
      else spinStartedAt = now
      spinning = rotate
    }
  }

  function setPlaybackLayout() {
    playbackLayout = true
    playbackTimeline?.kill()
    const mobile = stage.clientWidth <= 800
    const zoom = mobile ? 1.06 : Math.min(1.12, camera.aspect * .50)
    const distance = Math.max(8.35, 7.7 / camera.aspect)
    const offset = mobile ? 0 : -distance * camera.aspect * Math.tan(35 * Math.PI / 360) * .54 / zoom
    playbackTimeline = gsap.to(playbackPose, { offset, zoom, duration: reduced.matches ? 0 : .55, ease: 'power3.inOut' })
  }

  const resizePlayback = () => { if (playbackLayout && mode === 'deck') setPlaybackLayout() }
  window.addEventListener('resize', resizePlayback)

  function back() {
    if (mode !== 'deck' && mode !== 'open') return
    const fromDeck = mode === 'deck'
    const activeTimeline = fromDeck ? discTimeline : caseTimeline
    if (fromDeck) returnToBrowse = true
    setDiscHover(false)
    function reverse() {
      setMode(fromDeck ? 'returning' : 'closing')
      if (reduced.matches) activeTimeline.progress(0).pause()
      else activeTimeline.reverse()
    }
    if (!fromDeck) {
      reverse()
      return
    }
    playbackLayout = null
    playbackTimeline?.kill()
    setMode('recentering')
    playbackTimeline = gsap.timeline({
      onComplete: () => {
        deck.position.x = 0
        spinElapsed = 0
        reverse()
      },
    }).to(playbackPose, { offset: 0, zoom: 1, duration: reduced.matches ? 0 : .22, ease: 'power2.inOut' })
  }

  const wheel = event => {
    if (mode !== 'browse' || event.ctrlKey || event.metaKey) return
    const distance = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
    if (distance === 0) return
    event.preventDefault()
    shift(gsap.utils.clamp(-.85, .85, distance * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? stage.clientHeight : 1) / 410))
  }
  const move = event => {
    if (mode === 'open' && event.pointerType === 'mouse') {
      const discHit = view.hit(event, selected.disc)
      setDiscHover(discHit)
      if (!discHit && mode === 'open' && view.hit(event, selected.hinge)) stage.style.cursor = 'pointer'
      else if (!discHit) stage.style.cursor = ''
    }
    if (mode !== 'browse') return
    if (pointer && event.pointerId === pointer.id) {
      const dx = event.clientX - pointer.x
      if (pointer.dragged || Math.abs(dx) > 10) {
        pointer.dragged = true
        shift(-dx / 95)
        pointer.x = event.clientX
      }
    } else if (event.pointerType === 'mouse') setHover(pick(event))
  }
  const down = event => {
    if (mode === 'browse' && event.pointerType !== 'mouse') pointer = { id: event.pointerId, x: event.clientX, dragged: false }
  }
  const up = () => {
    if (pointer?.dragged) suppressClickUntil = performance.now() + 450
    pointer = null
  }
  const leave = () => {
    setHover(-1)
    setDiscHover(false)
    stage.style.cursor = ''
  }
  const click = event => {
    if (performance.now() < suppressClickUntil) return
    if (mode === 'open') {
      if (view.hit(event, selected.disc)) loadDisc()
      else if (view.hit(event, selected.hinge)) back()
      return
    }
    if (mode !== 'browse') return
    const index = pick(event)
    if (index >= 0) open(index)
  }

  const escape = event => { if (event.key === 'Escape' && mode === 'open') back() }
  document.addEventListener('keydown', escape)

  browsePose()
  deck.visible = false
  renderer.setAnimationLoop(render)
  const listeners = { wheel, pointermove: move, pointerdown: down, pointerup: up, pointercancel: up, pointerleave: leave, click }
  for (const [event, handler] of Object.entries(listeners)) stage.addEventListener(event, handler, { passive: event !== 'wheel' })

  return {
    open, back, shift, loadDisc, setAudioState, setPlaybackLayout,
    dispose() {
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', resizePlayback)
      playbackTimeline?.kill()
      for (const [event, handler] of Object.entries(listeners)) stage.removeEventListener(event, handler)
      glide?.kill()
      caseTimeline?.kill()
      discTimeline?.kill()
      gsap.killTweensOf(discHover)
      gsap.killTweensOf(hover.values)
    },
  }
}



