import * as THREE from 'three'
import { TRACK } from '../config.js'

const WORLD_UP = new THREE.Vector3(0, 1, 0)

export function makeFrame() {
  return {
    pos: new THREE.Vector3(),
    tan: new THREE.Vector3(),
    nor: new THREE.Vector3(),
    bin: new THREE.Vector3()
  }
}

export class Track {
  constructor(controlPoints) {
    this.curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal')
    this.samples = TRACK.samples
    this.length = this.curve.getLength()
    this.ds = this.length / this.samples
    this.pos = []
    this.tan = []
    this.nor = []
    this.bin = []
    this.bank = null
    this.maxY = -Infinity
    this.minY = Infinity
    this.build()
  }

  build() {
    const n = this.samples
    for (let i = 0; i < n; i++) {
      const u = i / n
      const p = this.curve.getPointAt(u)
      this.pos.push(p)
      this.tan.push(this.curve.getTangentAt(u).normalize())
      if (p.y > this.maxY) this.maxY = p.y
      if (p.y < this.minY) this.minY = p.y
    }

    // Parallel transport frames: stable through the vertical loop where
    // Frenet frames would flip at curvature inflections
    const q = new THREE.Quaternion()
    const first = new THREE.Vector3()
      .copy(WORLD_UP)
      .addScaledVector(this.tan[0], -WORLD_UP.dot(this.tan[0]))
      .normalize()
    this.nor.push(first)
    for (let i = 1; i < n; i++) {
      q.setFromUnitVectors(this.tan[i - 1], this.tan[i])
      this.nor.push(this.nor[i - 1].clone().applyQuaternion(q).normalize())
    }

    // Distribute the closure error so the loop seam is invisible
    q.setFromUnitVectors(this.tan[n - 1], this.tan[0])
    const wrapped = this.nor[n - 1].clone().applyQuaternion(q)
    const cross = new THREE.Vector3().crossVectors(wrapped, this.nor[0])
    const err = Math.atan2(cross.dot(this.tan[0]), wrapped.dot(this.nor[0]))
    for (let i = 1; i < n; i++) {
      this.nor[i].applyAxisAngle(this.tan[i], err * (i / n)).normalize()
    }

    this.bank = this.computeBanking()
    for (let i = 0; i < n; i++) {
      if (this.bank[i] !== 0) {
        this.nor[i].applyAxisAngle(this.tan[i], this.bank[i]).normalize()
      }
      this.bin.push(new THREE.Vector3().crossVectors(this.tan[i], this.nor[i]).normalize())
    }
  }

  computeBanking() {
    const n = this.samples
    const g = TRACK.gravity
    const dT = new THREE.Vector3()
    const side = new THREE.Vector3()
    const raw = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const prev = this.tan[(i - 1 + n) % n]
      const next = this.tan[(i + 1) % n]
      dT.subVectors(next, prev).divideScalar(2 * this.ds)
      side.crossVectors(this.tan[i], this.nor[i])
      const kLat = dT.dot(side)
      const v2 =
        Math.max(
          TRACK.minSpeed * TRACK.minSpeed,
          2 * g * (this.maxY + TRACK.energyMargin - this.pos[i].y)
        ) * TRACK.bankSpeedScale
      raw[i] = THREE.MathUtils.clamp(Math.atan2(kLat * v2, g), -TRACK.maxBank, TRACK.maxBank)
    }

    // Circular box blur so banking eases in and out of turns
    const r = TRACK.bankSmooth
    let cur = raw
    for (let pass = 0; pass < 3; pass++) {
      const out = new Float32Array(n)
      let acc = 0
      for (let k = -r; k <= r; k++) acc += cur[(k + n) % n]
      for (let i = 0; i < n; i++) {
        out[i] = acc / (2 * r + 1)
        acc -= cur[(i - r + n) % n]
        acc += cur[(i + r + 1) % n]
      }
      cur = out
    }
    return cur
  }

  frameAt(s, out) {
    const n = this.samples
    let t = (s / this.length) % 1
    if (t < 0) t += 1
    const x = t * n
    const i0 = Math.floor(x) % n
    const i1 = (i0 + 1) % n
    const f = x - Math.floor(x)
    out.pos.lerpVectors(this.pos[i0], this.pos[i1], f)
    out.tan.lerpVectors(this.tan[i0], this.tan[i1], f).normalize()
    out.nor.lerpVectors(this.nor[i0], this.nor[i1], f)
    out.nor.addScaledVector(out.tan, -out.nor.dot(out.tan)).normalize()
    out.bin.crossVectors(out.tan, out.nor)
    return out
  }

  heightAt(s) {
    const n = this.samples
    let t = (s / this.length) % 1
    if (t < 0) t += 1
    const x = t * n
    const i0 = Math.floor(x) % n
    const i1 = (i0 + 1) % n
    const f = x - Math.floor(x)
    return this.pos[i0].y + (this.pos[i1].y - this.pos[i0].y) * f
  }

  // Closest sample fraction to a world point, used to anchor scene
  // objects (gates) to the layout without duplicating coordinates
  nearestFraction(point) {
    let best = 0
    let bestD = Infinity
    for (let i = 0; i < this.samples; i++) {
      const d = this.pos[i].distanceToSquared(point)
      if (d < bestD) {
        bestD = d
        best = i
      }
    }
    return best / this.samples
  }
}
