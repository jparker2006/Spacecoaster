import * as THREE from 'three'
import { mulberry32, rangeFrom } from '../rng.js'

function starLayer(rng, count, rMin, rMax, size, opacity) {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const color = new THREE.Color()
  for (let i = 0; i < count; i++) {
    // Uniform direction via normalized gaussian-ish rejection
    let x, y, z, l
    do {
      x = rng() * 2 - 1
      y = rng() * 2 - 1
      z = rng() * 2 - 1
      l = x * x + y * y + z * z
    } while (l > 1 || l < 0.001)
    const r = rangeFrom(rng, rMin, rMax) / Math.sqrt(l)
    positions[i * 3] = x * r
    positions[i * 3 + 1] = y * r
    positions[i * 3 + 2] = z * r

    const t = rng()
    if (t < 0.72) color.setHSL(0.6, 0.25, rangeFrom(rng, 0.65, 1.0))
    else if (t < 0.9) color.setHSL(0.52, 0.55, rangeFrom(rng, 0.6, 0.95))
    else color.setHSL(0.08, 0.5, rangeFrom(rng, 0.6, 0.9))
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const mat = new THREE.PointsMaterial({
    size,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  })
  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false
  return points
}

export function buildStarfield() {
  const rng = mulberry32(1337)
  const group = new THREE.Group()
  group.add(starLayer(rng, 5200, 1700, 2600, 1.5, 0.85))
  group.add(starLayer(rng, 900, 1500, 2200, 2.6, 1.0))
  return group
}
