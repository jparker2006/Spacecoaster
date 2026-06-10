import * as THREE from 'three'
import { PALETTE } from '../config.js'

const TRAIL_CAPACITY = 200
const TRAIL_MIN_STEP = 0.45

function buildSled() {
  const group = new THREE.Group()

  const metal = new THREE.MeshStandardMaterial({
    color: PALETTE.hullDark,
    roughness: 0.32,
    metalness: 0.9
  })
  const trim = new THREE.MeshStandardMaterial({
    color: 0x041418,
    emissive: PALETTE.railCyan,
    emissiveIntensity: 1.8,
    roughness: 0.4,
    metalness: 0.2
  })
  const engineGlow = new THREE.MeshStandardMaterial({
    color: 0x190415,
    emissive: PALETTE.magenta,
    emissiveIntensity: 3.0,
    roughness: 0.4,
    metalness: 0.1
  })

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 4.6), metal)
  hull.position.y = 0.55
  group.add(hull)

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.5, 10), metal)
  nose.geometry.rotateX(Math.PI / 2)
  nose.scale.set(1, 0.44, 1)
  nose.position.set(0, 0.55, 3.0)
  group.add(nose)

  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x070b16, roughness: 0.12, metalness: 0.9 })
  )
  canopy.scale.set(1, 0.62, 1.7)
  canopy.position.set(0, 0.95, 0.7)
  group.add(canopy)

  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 4.2), trim)
    rim.position.set(side * 0.84, 0.62, 0)
    group.add(rim)

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 1.4), metal)
    shoe.position.set(side * 1.3, 0, 0)
    group.add(shoe)

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.5), metal)
    strut.position.set(side * 0.95, 0.25, 0)
    strut.rotation.z = side * 0.5
    group.add(strut)
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 10, 24), engineGlow)
  ring.position.set(0, 0.55, -2.35)
  group.add(ring)

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 12, 8),
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: PALETTE.white,
      emissiveIntensity: 2.2
    })
  )
  core.position.set(0, 0.55, -2.35)
  group.add(core)

  // Underglow that paints the rails and ties as the cart passes
  const light = new THREE.PointLight(PALETTE.railCyan, 24, 18, 2)
  light.position.set(0, 0.4, 0)
  group.add(light)

  return group
}

class Trail {
  constructor() {
    this.points = []
    this.head = new THREE.Vector3()
    const verts = TRAIL_CAPACITY * 2
    this.positions = new Float32Array(verts * 3)
    this.colors = new Float32Array(verts * 3)
    const indices = []
    for (let i = 0; i < TRAIL_CAPACITY - 1; i++) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    this.geometry = new THREE.BufferGeometry()
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage))
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage))
    this.geometry.setIndex(indices)
    this.geometry.setDrawRange(0, 0)

    this.mesh = new THREE.Mesh(
      this.geometry,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false
      })
    )
    this.mesh.frustumCulled = false
    this.headColor = new THREE.Color(PALETTE.railCyan)
    this.tailColor = new THREE.Color(PALETTE.magenta)
    this.tmp = new THREE.Color()
  }

  push(pos, side) {
    if (this.points.length > 0) {
      const last = this.points[this.points.length - 1]
      if (last.pos.distanceTo(pos) < TRAIL_MIN_STEP) return
    }
    this.points.push({ pos: pos.clone(), side: side.clone() })
    if (this.points.length > TRAIL_CAPACITY) this.points.shift()
  }

  update(speedNorm) {
    const active = Math.min(
      this.points.length,
      Math.max(16, Math.round(24 + speedNorm * speedNorm * (TRAIL_CAPACITY - 24)))
    )
    const start = this.points.length - active
    for (let i = 0; i < active; i++) {
      const p = this.points[start + i]
      // q runs 0 at tail to 1 at head
      const q = active < 2 ? 1 : i / (active - 1)
      const width = 0.06 + 0.55 * q
      const at = i * 6
      this.positions[at] = p.pos.x - p.side.x * width
      this.positions[at + 1] = p.pos.y - p.side.y * width
      this.positions[at + 2] = p.pos.z - p.side.z * width
      this.positions[at + 3] = p.pos.x + p.side.x * width
      this.positions[at + 4] = p.pos.y + p.side.y * width
      this.positions[at + 5] = p.pos.z + p.side.z * width
      this.tmp.lerpColors(this.tailColor, this.headColor, q)
      const fade = q * q * (0.1 + 0.9 * speedNorm)
      this.colors[at] = this.tmp.r * fade
      this.colors[at + 1] = this.tmp.g * fade
      this.colors[at + 2] = this.tmp.b * fade
      this.colors[at + 3] = this.tmp.r * fade
      this.colors[at + 4] = this.tmp.g * fade
      this.colors[at + 5] = this.tmp.b * fade
    }
    this.geometry.attributes.position.needsUpdate = true
    this.geometry.attributes.color.needsUpdate = true
    this.geometry.setDrawRange(0, Math.max(0, (active - 1) * 6))
  }
}

export class Cart {
  constructor(scene) {
    this.group = buildSled()
    this.trail = new Trail()
    scene.add(this.group)
    scene.add(this.trail.mesh)
    this.basisX = new THREE.Vector3()
    this.matrix = new THREE.Matrix4()
    this.emit = new THREE.Vector3()
  }

  place(frame, speedNorm) {
    this.group.position.copy(frame.pos)
    this.basisX.crossVectors(frame.nor, frame.tan)
    this.matrix.makeBasis(this.basisX, frame.nor, frame.tan)
    this.group.quaternion.setFromRotationMatrix(this.matrix)

    this.emit
      .copy(frame.pos)
      .addScaledVector(frame.tan, -2.4)
      .addScaledVector(frame.nor, 0.55)
    this.trail.push(this.emit, frame.bin)
    this.trail.update(speedNorm)
  }
}
