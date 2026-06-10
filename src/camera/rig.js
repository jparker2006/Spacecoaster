import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CAMERA } from '../config.js'
import { makeFrame } from '../track/spline.js'

const WORLD_UP = new THREE.Vector3(0, 1, 0)

export const MODES = { INTRO: 'intro', RIDE: 'ride', CHASE: 'chase', ORBIT: 'orbit' }

function damp(lambda, dt) {
  return 1 - Math.exp(-lambda * dt)
}

export class CameraRig {
  constructor(camera, domElement, track, center) {
    this.camera = camera
    this.track = track
    this.center = center.clone()
    this.mode = MODES.INTRO
    this.introActive = false
    this.holdAngle = 0
    this.introT = 0
    this.introStart = new THREE.Vector3(-650, 280, 640)
    this.fov = camera.fov
    this.onModeChange = null

    this.frame = makeFrame()
    this.ahead = makeFrame()
    this.eye = new THREE.Vector3()
    this.look = new THREE.Vector3()
    this.upMix = new THREE.Vector3(0, 1, 0)
    this.smoothUp = new THREE.Vector3(0, 1, 0)
    this.targetQuat = new THREE.Quaternion()
    this.m4 = new THREE.Matrix4()
    this.tmp = new THREE.Vector3()
    this.chasePos = new THREE.Vector3().copy(this.introStart)

    this.controls = new OrbitControls(camera, domElement)
    this.controls.target.copy(this.center)
    this.controls.enableDamping = true
    this.controls.maxDistance = 1600
    this.controls.minDistance = 20
    this.controls.enabled = false
  }

  // Works from any mode, including skipping the intro with a camera key
  setMode(mode) {
    if (this.mode === mode) return
    this.mode = mode
    this.controls.enabled = mode === MODES.ORBIT
    if (mode === MODES.ORBIT) {
      this.camera.up.copy(WORLD_UP)
      this.controls.target.copy(this.center)
      this.controls.update()
    }
    if (mode === MODES.CHASE) {
      this.chasePos.copy(this.camera.position)
    }
    if (this.onModeChange) this.onModeChange(mode)
  }

  startIntro() {
    this.mode = MODES.INTRO
    this.introActive = true
    this.introT = 0
    this.camera.position.copy(this.introStart)
    if (this.onModeChange) this.onModeChange(MODES.INTRO)
  }

  rideEye(out, frame) {
    return out.copy(frame.pos).addScaledVector(frame.nor, 2.6).addScaledVector(frame.tan, -3.0)
  }

  update(dt, ride) {
    const track = this.track
    track.frameAt(ride.s, this.frame)
    const speedNorm = ride.speedNorm

    if (this.mode === MODES.INTRO) {
      if (!this.introActive) {
        // Slow establishing drift behind the start overlay
        this.holdAngle += dt * 0.02
        const r = this.introStart.distanceTo(this.center)
        this.camera.position.set(
          this.center.x + Math.cos(this.holdAngle + 2.4) * r,
          this.introStart.y,
          this.center.z + Math.sin(this.holdAngle + 2.4) * r
        )
        this.camera.up.copy(WORLD_UP)
        this.camera.lookAt(this.center)
        return
      }
      this.introT += dt / CAMERA.introSeconds
      const u = Math.min(1, this.introT)
      const e = u * u * (3 - 2 * u)

      this.rideEye(this.eye, this.frame)
      // Quadratic bezier from the wide establishing shot down to the cart
      const ctrl = this.tmp.set(150, 420, 320)
      const a = new THREE.Vector3().lerpVectors(this.introStart, ctrl, e)
      const b = new THREE.Vector3().lerpVectors(ctrl, this.eye, e)
      this.camera.position.lerpVectors(a, b, e)

      track.frameAt(ride.s + 20, this.ahead)
      const lookRide = new THREE.Vector3()
        .copy(this.ahead.pos)
        .addScaledVector(this.ahead.nor, 1.5)
      const lookBlend = THREE.MathUtils.smoothstep(u, 0.45, 1)
      this.look.lerpVectors(this.frame.pos, lookRide, lookBlend)

      this.smoothUp.lerpVectors(WORLD_UP, this.frame.nor, lookBlend).normalize()
      this.camera.up.copy(this.smoothUp)
      this.camera.lookAt(this.look)

      const fovTarget = 50 + (CAMERA.rideFovBase - 50) * e
      this.camera.fov = fovTarget
      this.camera.updateProjectionMatrix()

      if (u >= 1) {
        this.introActive = false
        this.setMode(MODES.RIDE)
      }
      return
    }

    if (this.mode === MODES.RIDE) {
      this.rideEye(this.camera.position, this.frame)
      track.frameAt(ride.s + 20, this.ahead)
      this.look.copy(this.ahead.pos).addScaledVector(this.ahead.nor, 1.5)

      this.smoothUp.lerp(this.frame.nor, damp(7, dt)).normalize()
      this.m4.lookAt(this.camera.position, this.look, this.smoothUp)
      this.targetQuat.setFromRotationMatrix(this.m4)
      this.camera.quaternion.slerp(this.targetQuat, damp(10, dt))
      this.camera.up.copy(this.smoothUp)

      const fovTarget = CAMERA.rideFovBase + CAMERA.rideFovKick * speedNorm * speedNorm
      this.fov += (fovTarget - this.fov) * damp(4, dt)
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
      return
    }

    if (this.mode === MODES.CHASE) {
      this.upMix.copy(this.frame.nor).multiplyScalar(0.5).addScaledVector(WORLD_UP, 0.5).normalize()
      this.eye
        .copy(this.frame.pos)
        .addScaledVector(this.frame.tan, -15)
        .addScaledVector(this.upMix, 5.5)
      this.chasePos.lerp(this.eye, damp(3.2, dt))
      this.camera.position.copy(this.chasePos)

      this.smoothUp
        .lerpVectors(WORLD_UP, this.frame.nor, 0.35)
        .normalize()
      this.camera.up.lerp(this.smoothUp, damp(4, dt)).normalize()
      this.look.copy(this.frame.pos).addScaledVector(this.frame.tan, 8)
      this.camera.lookAt(this.look)

      this.fov += (CAMERA.chaseFov - this.fov) * damp(4, dt)
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
      return
    }

    // Orbit
    this.controls.update()
  }
}
