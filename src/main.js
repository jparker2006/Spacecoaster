import * as THREE from 'three'
import { createStage } from './scene/stage.js'
import { buildStarfield } from './scene/starfield.js'
import { buildNebula } from './scene/nebula.js'
import { buildPlanet } from './scene/planet.js'
import { buildAsteroids } from './scene/asteroids.js'
import { buildGates } from './scene/gates.js'
import { Track, makeFrame } from './track/spline.js'
import { CONTROL_POINTS } from './track/controlPoints.js'
import { buildTrackMeshes } from './track/trackMesh.js'
import { Ride } from './ride/physics.js'
import { Cart } from './ride/cart.js'
import { CameraRig, MODES } from './camera/rig.js'
import { Synth } from './audio/synth.js'
import { createHud } from './ui/hud.js'
import { RIDE } from './config.js'

const stage = createStage(document.getElementById('app'))
const hud = createHud(document.getElementById('ui'))

const track = new Track(CONTROL_POINTS)
const ride = new Ride(track)

stage.scene.add(buildTrackMeshes(track))
stage.scene.add(buildStarfield())
stage.scene.add(buildNebula())

const planet = buildPlanet()
stage.scene.add(planet.group)

const asteroids = buildAsteroids(track)
stage.scene.add(asteroids.mesh)

const gates = buildGates(track)
stage.scene.add(gates.group)

const cart = new Cart(stage.scene)

// Scene center for the orbit camera: track bounds midpoint
const bounds = new THREE.Box3()
for (const p of track.pos) bounds.expandByPoint(p)
const center = bounds.getCenter(new THREE.Vector3())

const rig = new CameraRig(stage.camera, stage.renderer.domElement, track, center)
rig.onModeChange = (mode) => hud.setMode(mode)

let synth = null
let started = false
const frame = makeFrame()
const worldUp = new THREE.Vector3(0, 1, 0)

hud.onModeClick((mode) => rig.setMode(mode))
hud.onMuteClick(() => {
  if (synth) hud.setMuted(synth.setMuted(!synth.muted))
})

window.addEventListener('keydown', (e) => {
  if (e.repeat || !started) return
  switch (e.code) {
    case 'Digit1':
      rig.setMode(MODES.RIDE)
      break
    case 'Digit2':
      rig.setMode(MODES.CHASE)
      break
    case 'Digit3':
      rig.setMode(MODES.ORBIT)
      break
    case 'Space':
      e.preventDefault()
      ride.paused = !ride.paused
      hud.setPaused(ride.paused)
      break
    case 'Minus':
      hud.setSpeed(ride.speed * ride.multiplier * RIDE.kmhScale, ride.nudgeMultiplier(-1))
      break
    case 'Equal':
      hud.setSpeed(ride.speed * ride.multiplier * RIDE.kmhScale, ride.nudgeMultiplier(1))
      break
    case 'KeyM':
      if (synth) hud.setMuted(synth.setMuted(!synth.muted))
      break
    case 'KeyH':
      hud.toggleHidden()
      break
  }
})

// Debug FPS readout and introspection handle behind ?debug
let fpsEl = null
if (new URLSearchParams(location.search).has('debug')) {
  fpsEl = document.createElement('div')
  fpsEl.id = 'fps'
  document.body.appendChild(fpsEl)
  window.__sc = {
    ride,
    rig,
    renderer: stage.renderer,
    get synth() {
      return synth
    }
  }
}
let fpsFrames = 0
let fpsTime = 0

const clock = new THREE.Clock()

function tick() {
  requestAnimationFrame(tick)
  const dt = Math.min(clock.getDelta(), 0.05)

  if (started) {
    ride.update(dt)
  }

  track.frameAt(ride.s, frame)
  cart.place(frame, started && !ride.paused ? ride.speedNorm : 0)

  rig.update(dt, ride)
  planet.update(dt)
  asteroids.update(dt)
  gates.update(dt)

  if (synth) {
    const dive = Math.max(0, -frame.tan.y) * ride.speedNorm
    const bank = Math.min(1, Math.abs(frame.nor.angleTo(worldUp)) / 1.6)
    synth.update(ride.speedNorm, dive, bank, ride.paused || !started)
  }

  hud.setSpeed(started && !ride.paused ? ride.speed * ride.multiplier * RIDE.kmhScale : 0, ride.multiplier)

  stage.composer.render()

  if (fpsEl) {
    fpsFrames++
    fpsTime += dt
    if (fpsTime >= 0.5) {
      fpsEl.textContent = `${Math.round(fpsFrames / fpsTime)} FPS`
      fpsFrames = 0
      fpsTime = 0
    }
  }
}

// Warm the pipeline before offering the start button so the first
// real frame after the click does not hitch on shader compilation
stage.renderer.compile(stage.scene, stage.camera)
stage.composer.render()

hud.setReady(() => {
  synth = new Synth()
  synth.start()
  hud.setMuted(false)
  started = true
  rig.startIntro()
})

hud.setMode(MODES.INTRO)
tick()
