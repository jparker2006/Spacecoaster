import * as THREE from 'three'
import { PALETTE, TRACK } from '../config.js'
import { makeFrame } from './spline.js'

function buildRails(track) {
  const step = 2
  const rings = Math.floor(track.samples / step)
  const radial = 6
  const radius = TRACK.railRadius
  const half = TRACK.railGap / 2
  const vertCount = 2 * rings * radial
  const positions = new Float32Array(vertCount * 3)
  const normals = new Float32Array(vertCount * 3)
  const indices = []
  const center = new THREE.Vector3()
  const nrm = new THREE.Vector3()

  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const side = sIdx === 0 ? -1 : 1
    for (let i = 0; i < rings; i++) {
      const k = i * step
      center.copy(track.pos[k]).addScaledVector(track.bin[k], side * half)
      for (let j = 0; j < radial; j++) {
        const a = (j / radial) * Math.PI * 2
        nrm
          .copy(track.nor[k])
          .multiplyScalar(Math.cos(a))
          .addScaledVector(track.bin[k], Math.sin(a))
        const at = ((sIdx * rings + i) * radial + j) * 3
        positions[at] = center.x + nrm.x * radius
        positions[at + 1] = center.y + nrm.y * radius
        positions[at + 2] = center.z + nrm.z * radius
        normals[at] = nrm.x
        normals[at + 1] = nrm.y
        normals[at + 2] = nrm.z
      }
    }
    for (let i = 0; i < rings; i++) {
      const i2 = (i + 1) % rings
      for (let j = 0; j < radial; j++) {
        const j2 = (j + 1) % radial
        const a = (sIdx * rings + i) * radial + j
        const b = (sIdx * rings + i2) * radial + j
        const c = (sIdx * rings + i2) * radial + j2
        const d = (sIdx * rings + i) * radial + j2
        indices.push(a, b, d, b, c, d)
      }
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geo.setIndex(indices)

  const mat = new THREE.MeshStandardMaterial({
    color: PALETTE.railBody,
    emissive: PALETTE.railCyan,
    emissiveIntensity: 1.35,
    roughness: 0.4,
    metalness: 0.2
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  return mesh
}

function buildTies(track) {
  const count = Math.floor(track.length / TRACK.tieSpacing)
  const geo = new THREE.BoxGeometry(TRACK.railGap + 1.0, 0.2, 0.55)
  const mat = new THREE.MeshStandardMaterial({
    color: PALETTE.tieDark,
    roughness: 0.45,
    metalness: 0.85
  })
  const ties = new THREE.InstancedMesh(geo, mat, count)
  placeAlongTrack(track, ties, count, -0.45)
  return ties
}

// Magenta glow studs on every Nth tie give the lap a visual rhythm
function buildMarkers(track) {
  const count = Math.floor(track.length / (TRACK.tieSpacing * TRACK.markerEvery))
  const geo = new THREE.BoxGeometry(0.6, 0.22, 0.9)
  const mat = new THREE.MeshStandardMaterial({
    color: 0x1a0418,
    emissive: PALETTE.magenta,
    emissiveIntensity: 2.6,
    roughness: 0.5,
    metalness: 0.1
  })
  const markers = new THREE.InstancedMesh(geo, mat, count)
  placeAlongTrack(track, markers, count, -0.2)
  return markers
}

function placeAlongTrack(track, instanced, count, lift) {
  const frame = makeFrame()
  const m = new THREE.Matrix4()
  const x = new THREE.Vector3()
  const p = new THREE.Vector3()
  const spacing = track.length / count
  for (let i = 0; i < count; i++) {
    track.frameAt(i * spacing, frame)
    x.crossVectors(frame.nor, frame.tan)
    p.copy(frame.pos).addScaledVector(frame.nor, lift)
    m.makeBasis(x, frame.nor, frame.tan)
    m.setPosition(p)
    instanced.setMatrixAt(i, m)
  }
  instanced.instanceMatrix.needsUpdate = true
  instanced.frustumCulled = false
}

export function buildTrackMeshes(track) {
  const group = new THREE.Group()
  group.add(buildRails(track))
  group.add(buildTies(track))
  group.add(buildMarkers(track))
  return group
}
