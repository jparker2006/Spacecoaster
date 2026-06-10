import * as THREE from 'three'
import { mulberry32, rangeFrom } from '../rng.js'

function lumpyRock(rng) {
  const geo = new THREE.IcosahedronGeometry(1, 1)
  const pos = geo.getAttribute('position')
  const v = new THREE.Vector3()
  // Weld-free displacement: same direction hashes to same offset so
  // shared positions stay shared and the surface keeps no cracks
  const cache = new Map()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`
    let scale = cache.get(key)
    if (scale === undefined) {
      scale = 1 + (rng() - 0.5) * 0.7
      cache.set(key, scale)
    }
    v.multiplyScalar(scale)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

export function buildAsteroids(track) {
  const rng = mulberry32(4242)
  const nearCount = 70
  const farCount = 40
  const total = nearCount + farCount

  const geo = lumpyRock(rng)
  const mat = new THREE.MeshStandardMaterial({
    color: 0x3a3e52,
    roughness: 0.95,
    metalness: 0.08
  })
  const mesh = new THREE.InstancedMesh(geo, mat, total)

  const items = []
  const candidate = new THREE.Vector3()

  function clearOfTrack(p, margin) {
    for (let i = 0; i < track.samples; i += 8) {
      if (track.pos[i].distanceToSquared(p) < margin * margin) return false
    }
    return true
  }

  // Near cluster wraps the corkscrew so the cart threads through rocks
  let placed = 0
  let guard = 0
  while (placed < nearCount && guard++ < 4000) {
    candidate.set(
      rangeFrom(rng, -90, 180),
      rangeFrom(rng, -30, 105),
      rangeFrom(rng, -380, -225)
    )
    if (!clearOfTrack(candidate, 22)) continue
    items.push({
      pos: candidate.clone(),
      scale: rangeFrom(rng, 1.2, 7),
      axis: new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(),
      speed: rangeFrom(rng, 0.05, 0.4),
      angle: rng() * Math.PI * 2
    })
    placed++
  }

  // Far scatter ring gives the wide shots depth
  for (let i = 0; i < farCount; i++) {
    const a = rng() * Math.PI * 2
    const r = rangeFrom(rng, 650, 1300)
    items.push({
      pos: new THREE.Vector3(
        Math.cos(a) * r + 60,
        rangeFrom(rng, -260, 200),
        Math.sin(a) * r - 60
      ),
      scale: rangeFrom(rng, 5, 18),
      axis: new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(),
      speed: rangeFrom(rng, 0.02, 0.12),
      angle: rng() * Math.PI * 2
    })
  }

  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const s = new THREE.Vector3()

  function update(dt) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      it.angle += it.speed * dt
      q.setFromAxisAngle(it.axis, it.angle)
      s.setScalar(it.scale)
      m.compose(it.pos, q, s)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  update(0)

  return { mesh, update }
}
