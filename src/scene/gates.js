import * as THREE from 'three'
import { PALETTE, WORLD } from '../config.js'
import { makeFrame } from '../track/spline.js'

// Neon rings the cart threads on the back straight, plus the
// gravity-well orb that anchors the slingshot turn
export function buildGates(track) {
  const group = new THREE.Group()

  const start = track.nearestFraction(new THREE.Vector3(...WORLD.gateStart))
  const end = track.nearestFraction(new THREE.Vector3(...WORLD.gateEnd))
  const count = WORLD.gateCount

  const geo = new THREE.TorusGeometry(WORLD.gateRadius, 0.32, 10, 40)
  const mat = new THREE.MeshStandardMaterial({
    color: 0x1a0418,
    emissive: PALETTE.magenta,
    emissiveIntensity: 2.2,
    roughness: 0.5,
    metalness: 0.2
  })
  const rings = new THREE.InstancedMesh(geo, mat, count)

  const frame = makeFrame()
  const m = new THREE.Matrix4()
  const x = new THREE.Vector3()
  const p = new THREE.Vector3()
  let span = end - start
  if (span < 0) span += 1
  for (let i = 0; i < count; i++) {
    const f = (start + (span * i) / (count - 1)) % 1
    track.frameAt(f * track.length, frame)
    x.crossVectors(frame.nor, frame.tan)
    p.copy(frame.pos).addScaledVector(frame.nor, 1.6)
    m.makeBasis(x, frame.nor, frame.tan)
    m.setPosition(p)
    rings.setMatrixAt(i, m)
  }
  rings.instanceMatrix.needsUpdate = true
  group.add(rings)

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(5, 24, 16),
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: PALETTE.teal,
      emissiveIntensity: 2.8,
      roughness: 0.3
    })
  )
  orb.position.set(...WORLD.orbCenter)
  group.add(orb)

  const orbLight = new THREE.PointLight(PALETTE.teal, 900, 260, 2)
  orbLight.position.copy(orb.position)
  group.add(orbLight)

  let t = 0
  function update(dt) {
    t += dt
    const pulse = 1 + Math.sin(t * 1.7) * 0.12
    orb.scale.setScalar(pulse)
    orbLight.intensity = 900 * (0.85 + 0.3 * (Math.sin(t * 1.7) * 0.5 + 0.5))
  }

  return { group, update }
}
