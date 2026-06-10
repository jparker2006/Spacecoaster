import { Track } from '../src/track/spline.js'
import { CONTROL_POINTS } from '../src/track/controlPoints.js'
import { speedAtHeight } from '../src/ride/physics.js'
import * as THREE from 'three'

const track = new Track(CONTROL_POINTS)
let lap = 0, vMin = 1e9, vMax = 0
for (let i = 0; i < track.samples; i++) {
  const v = speedAtHeight(track.pos[i].y, track.maxY)
  lap += track.ds / v
  vMin = Math.min(vMin, v); vMax = Math.max(vMax, v)
}
let maxBank = 0
for (let i = 0; i < track.samples; i++) maxBank = Math.max(maxBank, Math.abs(track.bank[i]))
const planet = new THREE.Vector3(475, -165, -115)
let minClear = 1e9, minIdx = 0
for (let i = 0; i < track.samples; i++) {
  const c = track.pos[i].distanceTo(planet) - 150
  if (c < minClear) { minClear = c; minIdx = i }
}
// frame continuity check: angle between consecutive normals
let worstStep = 0
for (let i = 0; i < track.samples; i++) {
  const a = track.nor[i].angleTo(track.nor[(i + 1) % track.samples])
  worstStep = Math.max(worstStep, a)
}
console.log('length', track.length.toFixed(0))
console.log('lap time s', lap.toFixed(1))
console.log('speed u/s', vMin.toFixed(1), '..', vMax.toFixed(1))
console.log('max bank deg', (maxBank * 180 / Math.PI).toFixed(1))
console.log('planet clearance', minClear.toFixed(1), 'at frac', (minIdx / track.samples).toFixed(3))
console.log('worst normal step deg', (worstStep * 180 / Math.PI).toFixed(2))
console.log('y range', track.minY.toFixed(1), '..', track.maxY.toFixed(1))
